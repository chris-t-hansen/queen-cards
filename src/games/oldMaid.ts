import { soundEngine } from '../audio/soundEngine';
import { CARD_H, CARD_W, drawCard } from '../cards/cardRenderer';
import { Card, createStandardDeck, shuffleDeck } from '../cards/types';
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
  speedToAiDelay,
} from './types';

interface OldMaidSeat {
  isHuman: boolean;
  name: string;
  char?: CharacterProfile;
  hand: Card[];
}

export class OldMaidGame implements CardGameEngine {
  readonly title = 'OLD MAID';
  private seats: OldMaidSeat[] = [];
  private turn = 0;
  private aiTimer = 0;
  private lastEvent = 'Discard all pairs — avoid getting stuck with Robbie Williams!';
  private banterSpeaker = '';
  private banterText = '';
  private gameOverLoser: string | null = null;
  private modalBtnRect: Rect | null = null;

  init(ctx: GameContext): void {
    const ops = ctx.opponents.slice(0, 3);
    this.seats = [
      { isHuman: true, name: 'You', hand: [] },
      ...ops.map((c) => ({ isHuman: false, name: c.shortName, char: c, hand: [] })),
    ];
    this.startRound();
    if (ops[0]) {
      this.banterSpeaker = ops[0].shortName;
      this.banterText = pickBanter(ops[0], 'greet');
    }
  }

  private startRound(): void {
    // Standard 52 cards + 1 Robbie Williams Joker (53 cards total — all 52 pair up, Robbie is unpaired!)
    const deck = shuffleDeck(createStandardDeck(true));
    for (const s of this.seats) s.hand = [];
    let idx = 0;
    while (deck.length > 0) {
      const c = deck.pop()!;
      const seat = this.seats[idx % this.seats.length];
      c.faceUp = seat.isHuman;
      seat.hand.push(c);
      idx++;
    }
    // Discard all initial pairs
    for (const s of this.seats) {
      this.stripPairs(s);
    }
    this.turn = 0;
    this.aiTimer = 0;
    this.gameOverLoser = null;
    this.lastEvent = 'Initial pairs discarded! Pick a card from the highlighted opponent.';
    soundEngine.playCardDeal();
    this.checkWinner();
  }

  private stripPairs(seat: OldMaidSeat): number {
    const byRank = new Map<number, Card[]>();
    const kept: Card[] = [];
    let pairs = 0;
    for (const c of seat.hand) {
      if (c.isJoker || c.rank === 0) {
        kept.push(c);
        continue;
      }
      const list = byRank.get(c.rank) ?? [];
      list.push(c);
      byRank.set(c.rank, list);
    }
    for (const [, list] of byRank) {
      while (list.length >= 2) {
        list.pop();
        list.pop();
        pairs++;
      }
      kept.push(...list);
    }
    seat.hand = shuffleDeck(kept);
    return pairs;
  }

  private nextActiveIndex(from: number): number {
    for (let step = 1; step <= this.seats.length; step++) {
      const i = (from + step) % this.seats.length;
      if (this.seats[i].hand.length > 0) return i;
    }
    return from;
  }

  private targetIndexFor(actor: number): number {
    // Draw from the next active player clockwise
    return this.nextActiveIndex(actor);
  }

  private checkWinner(): boolean {
    const active = this.seats.filter((s) => s.hand.length > 0);
    if (active.length <= 1) {
      const loser = active[0];
      this.gameOverLoser = loser ? loser.name : 'Nobody';
      if (loser?.isHuman) {
        soundEngine.playRobbieSting();
        const op = this.seats[1]?.char;
        if (op) {
          this.banterSpeaker = op.shortName;
          this.banterText = pickBanter(op, 'win');
        }
      } else {
        soundEngine.playWinFanfare();
        if (loser?.char) {
          this.banterSpeaker = loser.char.shortName;
          this.banterText = pickBanter(loser.char, 'robbie');
        }
      }
      return true;
    }
    return false;
  }

  private executeDraw(actorIdx: number, targetIdx: number, cardIdx: number): void {
    const actor = this.seats[actorIdx];
    const target = this.seats[targetIdx];
    const [picked] = target.hand.splice(cardIdx, 1);
    if (!picked) return;
    picked.faceUp = actor.isHuman;
    actor.hand.push(picked);
    const pairs = this.stripPairs(actor);

    if (picked.isJoker) {
      soundEngine.playRobbieSting();
      this.lastEvent = `${actor.name} drew ROBBIE WILLIAMS!!`;
      const speaker = actor.char ?? target.char;
      if (speaker) {
        this.banterSpeaker = speaker.shortName;
        this.banterText = pickBanter(speaker, 'robbie');
      }
    } else if (pairs > 0) {
      soundEngine.playCardFlip();
      this.lastEvent = `${actor.name} made a pair and discarded it!`;
      if (actor.char && Math.random() < 0.45) {
        this.banterSpeaker = actor.char.shortName;
        this.banterText = pickBanter(actor.char, 'goodMove');
      }
    } else {
      soundEngine.playCardDeal();
      this.lastEvent = `${actor.name} took a card from ${target.name}.`;
    }

    if (!this.checkWinner()) {
      this.turn = this.nextActiveIndex(actorIdx);
      this.aiTimer = 0;
    }
  }

  update(dtMs: number, ctx: GameContext): void {
    if (this.gameOverLoser) return;
    const actor = this.seats[this.turn];
    if (!actor) return;
    if (actor.hand.length === 0) {
      this.turn = this.nextActiveIndex(this.turn);
      return;
    }
    if (actor.isHuman) return;

    this.aiTimer += dtMs;
    if (this.aiTimer < speedToAiDelay(ctx.speed)) return;
    this.aiTimer = 0;

    const targetIdx = this.targetIndexFor(this.turn);
    const target = this.seats[targetIdx];
    if (!target || target.hand.length === 0) {
      this.checkWinner();
      return;
    }
    const pickIdx = Math.floor(Math.random() * target.hand.length);
    this.executeDraw(this.turn, targetIdx, pickIdx);
  }

  private getTargetFanRects(): Rect[] {
    if (this.turn !== 0) return [];
    const targetIdx = this.targetIndexFor(0);
    const target = this.seats[targetIdx];
    if (!target || target.isHuman) return [];
    return layoutHandRects(target.hand.length, 160, 74, 240, 28, 38);
  }

  onClick(x: number, y: number): void {
    if (this.gameOverLoser) {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        this.startRound();
      }
      return;
    }
    if (this.turn !== 0) return;
    const fanRects = this.getTargetFanRects();
    const idx = hitTestHand(x, y, fanRects);
    if (idx >= 0) {
      this.executeDraw(0, this.targetIndexFor(0), idx);
    }
  }

  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void {
    buf.drawHoyleTable(MENU_BAR_H);

    // Draw AI opponents across top
    const aiSeats = this.seats.slice(1);
    const positions =
      aiSeats.length === 1
        ? [{ x: 144, y: 15 }]
        : aiSeats.length === 2
          ? [
              { x: 40, y: 15 },
              { x: 248, y: 15 },
            ]
          : [
              { x: 24, y: 15 },
              { x: 144, y: 15 },
              { x: 264, y: 15 },
            ];

    const humanTargetIdx = this.turn === 0 ? this.targetIndexFor(0) : -1;

    aiSeats.forEach((seat, idx) => {
      const seatIdx = idx + 1;
      const pos = positions[idx];
      const isTurn = this.turn === seatIdx;
      const isTarget = humanTargetIdx === seatIdx;
      if (seat.char) {
        drawCharacterPortrait(buf, seat.char.id, pos.x, pos.y, {
          compact: true,
          selected: isTurn || isTarget,
        });
      }
      drawText(buf, seat.name, pos.x + 16, pos.y + 35, {
        color: isTurn ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_WHITE,
        align: 'center',
      });
      drawText(
        buf,
        seat.hand.length === 0 ? 'SAFE!' : `${seat.hand.length} cards`,
        pos.x + 16,
        pos.y + 44,
        { color: seat.hand.length === 0 ? EGA.BRIGHT_GREEN : EGA.BRIGHT_CYAN, align: 'center' }
      );
    });

    // Center area: when it's human's turn, fan target opponent's face-down cards to pick!
    if (this.turn === 0 && !this.gameOverLoser) {
      const target = this.seats[humanTargetIdx];
      drawText(buf, `PICK A CARD FROM ${target.name.toUpperCase()}:`, 160, 64, {
        color: EGA.BRIGHT_YELLOW,
        align: 'center',
      });
      const fanRects = this.getTargetFanRects();
      const hov = hitTestHand(hoverX, hoverY, fanRects);
      fanRects.forEach((r, idx) => {
        const lift = idx === hov ? -4 : 0;
        drawCard(buf, target.hand[idx], r.x, r.y + lift, ctx.backId, {
          faceUpOverride: false,
          w: 28,
          h: 38,
          highlight: idx === hov,
        });
      });
    } else {
      buf.fillRect(36, 80, 248, 22, EGA.BLACK);
      buf.strokeRect(36, 80, 248, 22, EGA.BRIGHT_YELLOW);
      drawText(buf, this.lastEvent.slice(0, 40), 160, 88, {
        color: EGA.BRIGHT_WHITE,
        align: 'center',
      });
    }

    // Human Hand
    const human = this.seats[0];
    const handRects = layoutHandRects(human.hand.length, 160, 132, 290, CARD_W, CARD_H);
    human.hand.forEach((c, idx) => {
      drawCard(buf, c, handRects[idx].x, handRects[idx].y, ctx.backId, { faceUpOverride: true });
    });

    drawText(
      buf,
      human.hand.length === 0 ? 'YOU ARE SAFE!' : `YOUR HAND (${human.hand.length} cards)`,
      160,
      123,
      { color: EGA.BRIGHT_WHITE, align: 'center' }
    );

    drawBanterStrip(buf, this.banterSpeaker, this.banterText);

    if (this.gameOverLoser) {
      const youLost = this.gameOverLoser === 'You';
      this.modalBtnRect = drawModalDialog(
        buf,
        youLost ? 'OH NO! ROBBIE WILLIAMS!' : 'YOU ESCAPED ROBBIE!',
        [
          `${this.gameOverLoser} got stuck holding the`,
          'Robbie Williams Joker!',
          '',
          youLost
            ? 'Freddie is shaking his head from Wembley!'
            : 'We Are The Champions! Deal another round?',
        ],
        'PLAY AGAIN'
      );
    }
  }

  getRules(): string[] {
    return [
      'All matching pairs are discarded automatically.',
      'Take turns picking one hidden card from the next player.',
      'The lone unpaired card is the ROBBIE WILLIAMS JOKER!',
      'Last player stuck holding Robbie Williams loses!',
    ];
  }

  getStatusText(): string {
    return `Old Maid | Your Cards: ${this.seats[0]?.hand.length ?? 0}`;
  }
}
