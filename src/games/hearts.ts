import { soundEngine } from '../audio/soundEngine';
import { CARD_H, CARD_W, drawCard } from '../cards/cardRenderer';
import { Card, createStandardDeck, shuffleDeck, Suit } from '../cards/types';
import { drawCharacterPortrait } from '../characters/portraitRenderer';
import { CharacterProfile, pickBanter } from '../characters/roster';
import { EgaBuffer, pointInRect, Rect } from '../ega/framebuffer';
import { drawText } from '../ega/font';
import { EGA } from '../ega/palette';
import { drawBanterStrip, drawModalDialog, MENU_BAR_H } from '../ui/chrome';
import {
  CardGameEngine,
  GameContext,
  hitTestHand,
  layoutHandRects,
  sortHandBySuitAndRank,
  speedToAiDelay,
} from './types';

interface HeartsSeat {
  isHuman: boolean;
  name: string;
  char?: CharacterProfile;
  hand: Card[];
  roundPoints: number;
  totalScore: number;
}

function heartsRankVal(rank: number): number {
  return rank === 1 ? 14 : rank;
}

function cardPenalty(card: Card): number {
  if (card.suit === 'guitars') return 1;
  if (card.suit === 'microphones' && card.rank === 12) return 13;
  return 0;
}

export class HeartsGame implements CardGameEngine {
  readonly title = 'HEARTS';
  private seats: HeartsSeat[] = [];
  private roundNum = 0;
  private phase: 'passing' | 'playing' | 'trickPause' | 'roundOver' = 'passing';
  private selectedPassIds = new Set<string>();
  private trick: Array<{ seatIdx: number; card: Card }> = [];
  private leadSuit: Suit | null = null;
  private turn = 0;
  private guitarsBroken = false;
  private tricksPlayed = 0;
  private timer = 0;
  private banterSpeaker = '';
  private banterText = '';
  private moonShooter: string | null = null;
  private passBtnRect: Rect = { x: 118, y: 102, w: 84, h: 15 };
  private modalBtnRect: Rect | null = null;

  init(ctx: GameContext): void {
    const ops = ctx.opponents.slice(0, 3);
    this.seats = [
      { isHuman: true, name: 'You', hand: [], roundPoints: 0, totalScore: 0 },
      ...ops.map((c) => ({
        isHuman: false,
        name: c.shortName,
        char: c,
        hand: [],
        roundPoints: 0,
        totalScore: 0,
      })),
    ];
    this.roundNum = 0;
    this.startRound();
    if (ops[0]) {
      this.banterSpeaker = ops[0].shortName;
      this.banterText = pickBanter(ops[0], 'greet');
    }
  }

  private passDirection(): 'left' | 'right' | 'across' | 'hold' {
    const dirs: Array<'left' | 'right' | 'across' | 'hold'> = ['left', 'right', 'across', 'hold'];
    return dirs[this.roundNum % 4];
  }

  private startRound(): void {
    const deck = shuffleDeck(createStandardDeck(false));
    for (const s of this.seats) {
      s.hand = [];
      s.roundPoints = 0;
    }
    for (let i = 0; i < 52; i++) {
      const c = deck[i];
      const seat = this.seats[i % 4];
      c.faceUp = seat.isHuman;
      seat.hand.push(c);
    }
    this.seats[0].hand = sortHandBySuitAndRank(this.seats[0].hand);
    this.trick = [];
    this.leadSuit = null;
    this.guitarsBroken = false;
    this.tricksPlayed = 0;
    this.moonShooter = null;
    this.selectedPassIds.clear();
    this.timer = 0;
    soundEngine.playCardDeal();

    if (this.passDirection() === 'hold') {
      this.beginPlayingPhase();
    } else {
      this.phase = 'passing';
    }
  }

  private beginPlayingPhase(): void {
    this.phase = 'playing';
    this.seats[0].hand = sortHandBySuitAndRank(this.seats[0].hand);
    // Find 2 of Bass (2 of Clubs equivalent) to lead first trick
    const starter = this.seats.findIndex((s) =>
      s.hand.some((c) => c.suit === 'bass' && c.rank === 2)
    );
    this.turn = starter >= 0 ? starter : 0;
    this.timer = 0;
  }

  private executePass(): void {
    const dir = this.passDirection();
    const offset = dir === 'left' ? 1 : dir === 'right' ? 3 : 2;
    const packets: Card[][] = [[], [], [], []];

    // Human selected 3
    packets[0] = this.seats[0].hand.filter((c) => this.selectedPassIds.has(c.id));
    this.seats[0].hand = this.seats[0].hand.filter((c) => !this.selectedPassIds.has(c.id));

    // AI picks 3 highest-risk cards
    for (let i = 1; i < 4; i++) {
      const sorted = [...this.seats[i].hand].sort((a, b) => {
        const ra = (a.suit === 'microphones' && a.rank === 12 ? 100 : 0) + heartsRankVal(a.rank);
        const rb = (b.suit === 'microphones' && b.rank === 12 ? 100 : 0) + heartsRankVal(b.rank);
        return rb - ra;
      });
      packets[i] = sorted.slice(0, 3);
      const ids = new Set(packets[i].map((c) => c.id));
      this.seats[i].hand = this.seats[i].hand.filter((c) => !ids.has(c.id));
    }

    for (let i = 0; i < 4; i++) {
      const target = (i + offset) % 4;
      for (const c of packets[i]) {
        c.faceUp = this.seats[target].isHuman;
        this.seats[target].hand.push(c);
      }
    }

    this.selectedPassIds.clear();
    soundEngine.playCardFlip();
    this.beginPlayingPhase();
  }

  private legalCards(seat: HeartsSeat): Card[] {
    if (this.trick.length === 0) {
      if (this.tricksPlayed === 0) {
        const twoBass = seat.hand.find((c) => c.suit === 'bass' && c.rank === 2);
        if (twoBass) return [twoBass];
      }
      if (!this.guitarsBroken) {
        const nonGuitars = seat.hand.filter((c) => c.suit !== 'guitars');
        if (nonGuitars.length > 0) return nonGuitars;
      }
      return seat.hand;
    }

    const follow = seat.hand.filter((c) => c.suit === this.leadSuit);
    if (follow.length > 0) return follow;

    // On first trick, avoid penalty cards if possible
    if (this.tricksPlayed === 0) {
      const safe = seat.hand.filter((c) => cardPenalty(c) === 0);
      if (safe.length > 0) return safe;
    }
    return seat.hand;
  }

  private playCard(seatIdx: number, card: Card): void {
    const seat = this.seats[seatIdx];
    seat.hand = seat.hand.filter((c) => c.id !== card.id);
    card.faceUp = true;
    if (this.trick.length === 0) {
      this.leadSuit = card.suit;
    }
    if (card.suit === 'guitars') {
      this.guitarsBroken = true;
    }
    this.trick.push({ seatIdx, card });
    soundEngine.playCardFlip();

    if (card.suit === 'microphones' && card.rank === 12) {
      soundEngine.playStompClap();
      const speaker = seat.char ?? this.seats[1].char;
      if (speaker) {
        this.banterSpeaker = speaker.shortName;
        this.banterText = 'WATCH OUT! The Queen of Microphones hits the felt!';
      }
    }

    if (this.trick.length === 4) {
      this.phase = 'trickPause';
      this.timer = 0;
    } else {
      this.turn = (seatIdx + 1) % 4;
      this.timer = 0;
    }
  }

  private resolveTrick(): void {
    let winner = this.trick[0];
    let pts = 0;
    for (const t of this.trick) {
      pts += cardPenalty(t.card);
      if (t.card.suit === this.leadSuit && heartsRankVal(t.card.rank) > heartsRankVal(winner.card.rank)) {
        winner = t;
      }
    }
    this.seats[winner.seatIdx].roundPoints += pts;
    this.trick = [];
    this.leadSuit = null;
    this.tricksPlayed++;
    this.turn = winner.seatIdx;

    if (pts >= 13 && this.seats[winner.seatIdx].char) {
      this.banterSpeaker = this.seats[winner.seatIdx].char!.shortName;
      this.banterText = pickBanter(this.seats[winner.seatIdx].char!, 'badMove');
    }

    if (this.tricksPlayed >= 13) {
      // Check Shooting the Moon!
      const shooter = this.seats.find((s) => s.roundPoints === 26);
      if (shooter) {
        this.moonShooter = shooter.name;
        for (const s of this.seats) {
          s.totalScore += s === shooter ? 0 : 26;
        }
        soundEngine.playWinFanfare();
      } else {
        for (const s of this.seats) {
          s.totalScore += s.roundPoints;
        }
        soundEngine.playStompClap();
      }
      this.phase = 'roundOver';
    } else {
      this.phase = 'playing';
      this.timer = 0;
    }
  }

  update(dtMs: number, ctx: GameContext): void {
    const delay = speedToAiDelay(ctx.speed);
    if (this.phase === 'trickPause') {
      this.timer += dtMs;
      if (this.timer >= Math.max(500, delay * 1.15)) {
        this.resolveTrick();
      }
      return;
    }

    if (this.phase !== 'playing') return;
    const seat = this.seats[this.turn];
    if (!seat || seat.isHuman) return;

    this.timer += dtMs;
    if (this.timer < delay) return;
    this.timer = 0;

    const legal = this.legalCards(seat);
    const skill = seat.char?.skills.hearts ?? 3;
    // Per-game skill: lower-skill silly characters occasionally play impulsively!
    let chosen: Card;
    if (skill <= 2 && Math.random() < 0.4) {
      chosen = legal[Math.floor(Math.random() * legal.length)];
    } else if (this.trick.length > 0 && legal[0].suit !== this.leadSuit) {
      const qm = legal.find((c) => c.suit === 'microphones' && c.rank === 12);
      if (qm) {
        chosen = qm;
      } else {
        const sorted = [...legal].sort(
          (a, b) => cardPenalty(b) * 20 + heartsRankVal(b.rank) - (cardPenalty(a) * 20 + heartsRankVal(a.rank))
        );
        chosen = sorted[0];
      }
    } else {
      const sorted = [...legal].sort((a, b) => heartsRankVal(a.rank) - heartsRankVal(b.rank));
      chosen = sorted[0];
    }
    this.playCard(this.turn, chosen);
  }

  onClick(x: number, y: number): void {
    if (this.phase === 'roundOver') {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        // Reset totals if someone hit 100
        if (this.seats.some((s) => s.totalScore >= 100)) {
          for (const s of this.seats) s.totalScore = 0;
        }
        this.roundNum++;
        this.startRound();
      }
      return;
    }

    const human = this.seats[0];
    const handRects = layoutHandRects(human.hand.length, 160, 134, 294);

    if (this.phase === 'passing') {
      if (this.selectedPassIds.size === 3 && pointInRect(x, y, this.passBtnRect)) {
        this.executePass();
        return;
      }
      const idx = hitTestHand(x, y, handRects);
      if (idx >= 0) {
        const card = human.hand[idx];
        if (this.selectedPassIds.has(card.id)) {
          this.selectedPassIds.delete(card.id);
          soundEngine.playClick();
        } else if (this.selectedPassIds.size < 3) {
          this.selectedPassIds.add(card.id);
          soundEngine.playClick();
        }
      }
      return;
    }

    if (this.phase === 'playing' && this.turn === 0) {
      const idx = hitTestHand(x, y, handRects);
      if (idx >= 0) {
        const card = human.hand[idx];
        const legal = this.legalCards(human);
        if (!legal.some((c) => c.id === card.id)) {
          soundEngine.playError();
          this.banterSpeaker = 'Dealer';
          this.banterText = this.leadSuit
            ? `You must follow suit (${this.leadSuit})!`
            : 'Cannot lead Guitars until broken (or 2 of Bass must lead)!';
          return;
        }
        this.playCard(0, card);
      }
    }
  }

  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void {
    buf.drawHoyleTable(MENU_BAR_H);

    // 3 AI Opponent positions: Left (1), Top (2), Right (3)
    const seatCoords = [
      { x: 14, y: 58 }, // Left
      { x: 144, y: 14 }, // Top
      { x: 274, y: 58 }, // Right
    ];

    for (let i = 1; i < 4; i++) {
      const s = this.seats[i];
      const pos = seatCoords[i - 1];
      const isTurn = this.phase === 'playing' && this.turn === i;
      if (s.char) {
        drawCharacterPortrait(buf, s.char.id, pos.x, pos.y, {
          compact: true,
          selected: isTurn,
        });
      }
      const nameAlign = i === 1 ? 'left' : i === 3 ? 'right' : 'center';
      const nameX = i === 1 ? 8 : i === 3 ? 312 : pos.x + 16;
      drawText(buf, s.name, nameX, pos.y + 35, {
        color: isTurn ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_WHITE,
        align: nameAlign,
      });
      drawText(buf, `${s.roundPoints}/${s.totalScore}`, pos.x + 16, pos.y + 44, {
        color: EGA.BRIGHT_CYAN,
        align: 'center',
      });
    }

    // Center Trick Area
    const trickPos: Record<number, { x: number; y: number }> = {
      0: { x: 143, y: 84 },
      1: { x: 102, y: 68 },
      2: { x: 143, y: 54 },
      3: { x: 184, y: 68 },
    };
    for (const t of this.trick) {
      const p = trickPos[t.seatIdx];
      drawCard(buf, t.card, p.x, p.y, ctx.backId, {
        faceUpOverride: true,
        w: 30,
        h: 40,
      });
    }

    // Passing prompt
    if (this.phase === 'passing') {
      const dir = this.passDirection().toUpperCase();
      drawText(buf, `SELECT 3 CARDS TO PASS ${dir} (${this.selectedPassIds.size}/3)`, 160, 88, {
        color: EGA.BRIGHT_YELLOW,
        shadow: EGA.BLACK,
        align: 'center',
      });
      if (this.selectedPassIds.size === 3) {
        const hov = pointInRect(hoverX, hoverY, this.passBtnRect);
        buf.drawRedBannerButton(
          this.passBtnRect.x,
          this.passBtnRect.y,
          this.passBtnRect.w,
          this.passBtnRect.h,
          hov
        );
        drawText(buf, 'PASS 3 CARDS', 160, this.passBtnRect.y + 4, {
          color: EGA.BRIGHT_WHITE,
          align: 'center',
        });
      }
    }

    // Human Hand
    const human = this.seats[0];
    const handRects = layoutHandRects(human.hand.length, 160, 134, 294, CARD_W, CARD_H);
    const hoveredIdx = hitTestHand(hoverX, hoverY, handRects);
    const legalIds =
      this.phase === 'playing' && this.turn === 0
        ? new Set(this.legalCards(human).map((c) => c.id))
        : null;

    human.hand.forEach((c, idx) => {
      const r = handRects[idx];
      const isSel = this.selectedPassIds.has(c.id);
      const isLegal = legalIds ? legalIds.has(c.id) : this.phase === 'passing';
      const lift = isSel ? -7 : idx === hoveredIdx && isLegal ? -4 : 0;
      drawCard(buf, c, r.x, r.y + lift, ctx.backId, {
        faceUpOverride: true,
        selected: isSel,
        highlight: idx === hoveredIdx && isLegal,
      });
    });

    drawText(
      buf,
      `YOU: +${human.roundPoints} (Total ${human.totalScore})`,
      160,
      124,
      { color: EGA.BRIGHT_WHITE, align: 'center' }
    );

    drawBanterStrip(buf, this.banterSpeaker, this.banterText);

    if (this.phase === 'roundOver') {
      const matchOver = this.seats.some((s) => s.totalScore >= 100);
      const sorted = [...this.seats].sort((a, b) => a.totalScore - b.totalScore);
      const lines = [
        this.moonShooter ? `${this.moonShooter} SHOT THE MOON! CHAMPIONS!` : 'Hand complete!',
        '',
        ...sorted.map((s) => `${s.name}: +${s.roundPoints}  (Total: ${s.totalScore})`),
      ];
      if (matchOver) {
        lines.push('', `MATCH WINNER: ${sorted[0].name}!`);
      }
      this.modalBtnRect = drawModalDialog(
        buf,
        matchOver ? 'HEARTS MATCH OVER!' : 'HAND COMPLETE',
        lines,
        matchOver ? 'NEW MATCH' : 'NEXT HAND'
      );
    }
  }

  getRules(): string[] {
    return [
      'Avoid taking Guitar cards (1 pt each) and the Queen of Microphones (13 pts)!',
      'Pass 3 cards before each hand (Left, Right, Across, Hold).',
      '2 of Bass leads the first trick. Follow suit if able.',
      'Take ALL 26 points to Shoot the Moon (+26 to all opponents)! Lowest score wins.',
    ];
  }

  getStatusText(): string {
    return `Hearts | Score: ${this.seats[0]?.totalScore ?? 0}`;
  }
}
