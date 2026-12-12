import { soundEngine } from '../audio/soundEngine';
import { CARD_H, CARD_W, drawCard, drawEmptySlot, drawSuitIcon } from '../cards/cardRenderer';
import { Card, createStandardDeck, shuffleDeck, Suit, SUIT_INFO, SUITS } from '../cards/types';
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

interface PlayerSeat {
  isHuman: boolean;
  name: string;
  char?: CharacterProfile;
  hand: Card[];
  score: number;
}

export class CrazyEightsGame implements CardGameEngine {
  readonly title = 'CRAZY EIGHTS';
  private seats: PlayerSeat[] = [];
  private stock: Card[] = [];
  private discard: Card[] = [];
  private activeSuit: Suit = 'guitars';
  private turn = 0;
  private aiTimer = 0;
  private pickingSuit = false;
  private roundOver: { winnerName: string; pointsWon: number } | null = null;
  private banterSpeaker = '';
  private banterText = '';
  private modalBtnRect: Rect | null = null;

  private readonly stockRect: Rect = { x: 114, y: 74, w: CARD_W, h: CARD_H };
  private readonly discardRect: Rect = { x: 162, y: 74, w: CARD_W, h: CARD_H };

  init(ctx: GameContext): void {
    const ops = ctx.opponents.slice(0, 3);
    this.seats = [
      { isHuman: true, name: 'You', hand: [], score: 0 },
      ...ops.map((c) => ({ isHuman: false, name: c.shortName, char: c, hand: [], score: 0 })),
    ];
    this.startRound();
    if (ops[0]) {
      this.banterSpeaker = ops[0].shortName;
      this.banterText = pickBanter(ops[0], 'greet');
    }
  }

  private startRound(): void {
    const deck = shuffleDeck(createStandardDeck(false));
    const cardsEach = this.seats.length === 2 ? 7 : 5;
    for (const s of this.seats) {
      s.hand = [];
      for (let i = 0; i < cardsEach; i++) {
        const c = deck.pop()!;
        c.faceUp = s.isHuman;
        s.hand.push(c);
      }
      if (s.isHuman) s.hand = sortHandBySuitAndRank(s.hand);
    }
    // Flip first non-8 card to start discard
    let top = deck.pop()!;
    while (top.rank === 8 && deck.length > 0) {
      deck.unshift(top);
      top = deck.pop()!;
    }
    top.faceUp = true;
    this.discard = [top];
    this.activeSuit = top.suit;
    this.stock = deck;
    this.turn = 0;
    this.pickingSuit = false;
    this.roundOver = null;
    this.aiTimer = 0;
    soundEngine.playCardDeal();
  }

  private topDiscard(): Card {
    return this.discard[this.discard.length - 1];
  }

  private canPlay(card: Card): boolean {
    const top = this.topDiscard();
    return card.rank === 8 || card.suit === this.activeSuit || card.rank === top.rank;
  }

  private reshuffleIfNeeded(): void {
    if (this.stock.length > 0 || this.discard.length <= 1) return;
    const top = this.discard.pop()!;
    this.stock = shuffleDeck(
      this.discard.map((c) => ({
        ...c,
        faceUp: false,
      }))
    );
    this.discard = [top];
  }

  private drawCardForSeat(seatIdx: number): Card | null {
    this.reshuffleIfNeeded();
    const card = this.stock.pop();
    if (!card) return null;
    const seat = this.seats[seatIdx];
    card.faceUp = seat.isHuman;
    seat.hand.push(card);
    if (seat.isHuman) seat.hand = sortHandBySuitAndRank(seat.hand);
    soundEngine.playCardDeal();
    return card;
  }

  private finishPlay(seatIdx: number, card: Card, chosenSuit?: Suit): void {
    const seat = this.seats[seatIdx];
    card.faceUp = true;
    this.discard.push(card);
    this.activeSuit = card.rank === 8 && chosenSuit ? chosenSuit : card.suit;
    soundEngine.playCardFlip();

    if (seat.hand.length === 0) {
      // Score remaining cards in other hands
      let pts = 0;
      for (let i = 0; i < this.seats.length; i++) {
        if (i === seatIdx) continue;
        for (const c of this.seats[i].hand) {
          if (c.rank === 8) pts += 50;
          else if (c.rank >= 10) pts += 10;
          else pts += c.rank;
        }
      }
      seat.score += pts;
      this.roundOver = { winnerName: seat.name, pointsWon: pts };
      if (seat.isHuman) {
        soundEngine.playWinFanfare();
        const op = this.seats[1]?.char;
        if (op) {
          this.banterSpeaker = op.shortName;
          this.banterText = pickBanter(op, 'lose');
        }
      } else {
        soundEngine.playStompClap();
        if (seat.char) {
          this.banterSpeaker = seat.char.shortName;
          this.banterText = pickBanter(seat.char, 'win');
        }
      }
      return;
    }

    // Advance turn
    this.turn = (seatIdx + 1) % this.seats.length;
    this.aiTimer = 0;
  }

  update(dtMs: number, ctx: GameContext): void {
    if (this.roundOver || this.pickingSuit) return;
    const seat = this.seats[this.turn];
    if (!seat || seat.isHuman) return;

    this.aiTimer += dtMs;
    if (this.aiTimer < speedToAiDelay(ctx.speed)) return;
    this.aiTimer = 0;

    // AI picks a playable card; higher per-game skill avoids wasting 8s and picks optimal wild suit
    const skill = seat.char?.skills['crazy-eights'] ?? 3;
    const playable = seat.hand.filter((c) => this.canPlay(c));
    if (playable.length > 0) {
      const nonEights = playable.filter((c) => c.rank !== 8);
      const chosen =
        skill >= 3 && nonEights.length > 0
          ? nonEights[0]
          : playable[Math.floor(Math.random() * playable.length)];
      seat.hand = seat.hand.filter((c) => c.id !== chosen.id);

      let wildSuit: Suit = chosen.suit;
      if (chosen.rank === 8) {
        if (skill <= 2) {
          wildSuit = SUITS[Math.floor(Math.random() * SUITS.length)];
        } else {
          const counts: Record<Suit, number> = { guitars: 0, drums: 0, microphones: 0, bass: 0 };
          for (const c of seat.hand) counts[c.suit]++;
          wildSuit = SUITS.reduce((best, s) => (counts[s] > counts[best] ? s : best), SUITS[0]);
        }
        if (seat.char) {
          this.banterSpeaker = seat.char.shortName;
          this.banterText = `Crazy 8! Suit is now ${SUIT_INFO[wildSuit].name}!`;
        }
      } else if (seat.char && Math.random() < 0.28) {
        this.banterSpeaker = seat.char.shortName;
        this.banterText = pickBanter(seat.char, 'goodMove');
      }
      this.finishPlay(this.turn, chosen, wildSuit);
    } else {
      const drawn = this.drawCardForSeat(this.turn);
      if (!drawn) {
        this.turn = (this.turn + 1) % this.seats.length;
      } else if (seat.char && Math.random() < 0.35) {
        this.banterSpeaker = seat.char.shortName;
        this.banterText = pickBanter(seat.char, 'badMove');
      }
    }
  }

  onClick(x: number, y: number): void {
    if (this.roundOver) {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        this.startRound();
      }
      return;
    }

    if (this.pickingSuit) {
      const suitRects = this.getSuitPickerRects();
      for (const sr of suitRects) {
        if (pointInRect(x, y, sr.rect)) {
          this.pickingSuit = false;
          const top = this.topDiscard();
          this.activeSuit = sr.suit;
          soundEngine.playClick();
          this.banterSpeaker = 'You';
          this.banterText = `Called ${SUIT_INFO[sr.suit].name}!`;
          // Check win already handled if hand empty, else advance
          if (this.seats[0].hand.length === 0) {
            this.finishPlay(0, top, sr.suit);
          } else {
            this.turn = 1 % this.seats.length;
            this.aiTimer = 0;
          }
          return;
        }
      }
      return;
    }

    if (this.turn !== 0) return;

    // Click stock to draw
    if (pointInRect(x, y, this.stockRect)) {
      const drawn = this.drawCardForSeat(0);
      if (!drawn) {
        this.banterSpeaker = 'Dealer';
        this.banterText = 'No cards left to draw — turn passes!';
        this.turn = 1 % this.seats.length;
      }
      return;
    }

    // Click card in human hand
    const human = this.seats[0];
    const rects = layoutHandRects(human.hand.length, 160, 132, 290);
    const idx = hitTestHand(x, y, rects);
    if (idx >= 0) {
      const card = human.hand[idx];
      if (!this.canPlay(card)) {
        soundEngine.playError();
        this.banterSpeaker = 'Dealer';
        this.banterText = `Play a ${SUIT_INFO[this.activeSuit].singular}, a ${this.topDiscard().rank}, or an 8!`;
        return;
      }
      human.hand.splice(idx, 1);
      if (card.rank === 8 && human.hand.length > 0) {
        card.faceUp = true;
        this.discard.push(card);
        soundEngine.playCardFlip();
        this.pickingSuit = true;
      } else {
        this.finishPlay(0, card, card.suit);
      }
    }
  }

  private getSuitPickerRects(): Array<{ suit: Suit; rect: Rect }> {
    return SUITS.map((suit, idx) => ({
      suit,
      rect: { x: 64 + idx * 48, y: 92, w: 44, h: 32 },
    }));
  }

  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void {
    buf.drawHoyleTable(MENU_BAR_H);

    // Draw AI opponents across top / sides
    const aiSeats = this.seats.slice(1);
    const positions =
      aiSeats.length === 1
        ? [{ x: 144, y: 16 }]
        : aiSeats.length === 2
          ? [
              { x: 32, y: 16 },
              { x: 256, y: 16 },
            ]
          : [
              { x: 24, y: 16 },
              { x: 144, y: 16 },
              { x: 264, y: 16 },
            ];

    aiSeats.forEach((seat, idx) => {
      const pos = positions[idx];
      const isTurn = this.turn === idx + 1;
      if (seat.char) {
        drawCharacterPortrait(buf, seat.char.id, pos.x, pos.y, {
          compact: true,
          selected: isTurn,
        });
      }
      drawText(buf, seat.name, pos.x + 16, pos.y + 36, {
        color: isTurn ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_WHITE,
        align: 'center',
      });
      drawText(buf, `${seat.hand.length}c  ${seat.score}p`, pos.x + 16, pos.y + 45, {
        color: EGA.BRIGHT_CYAN,
        align: 'center',
      });
    });

    // Center Stock & Discard
    if (this.stock.length > 0) {
      drawCard(buf, this.stock[this.stock.length - 1], this.stockRect.x, this.stockRect.y, ctx.backId, {
        faceUpOverride: false,
        highlight: this.turn === 0 && pointInRect(hoverX, hoverY, this.stockRect),
      });
      drawText(buf, String(this.stock.length), this.stockRect.x + 17, this.stockRect.y + 48, {
        color: EGA.BRIGHT_WHITE,
        align: 'center',
      });
    } else {
      drawEmptySlot(buf, this.stockRect.x, this.stockRect.y, 'PASS');
    }

    const top = this.topDiscard();
    if (top) {
      drawCard(buf, top, this.discardRect.x, this.discardRect.y, ctx.backId, { faceUpOverride: true });
    }

    // Active Suit badge next to discard
    buf.fillRect(204, 82, 54, 28, EGA.BLACK);
    buf.strokeRect(204, 82, 54, 28, EGA.BRIGHT_YELLOW);
    drawText(buf, 'SUIT', 231, 85, { color: EGA.BRIGHT_YELLOW, align: 'center' });
    drawSuitIcon(buf, this.activeSuit, 214, 100);
    drawText(buf, SUIT_INFO[this.activeSuit].name, 221, 97, { color: EGA.BRIGHT_WHITE });

    // Human Hand
    const human = this.seats[0];
    const handRects = layoutHandRects(human.hand.length, 160, 132, 290);
    const hoveredIdx = this.turn === 0 ? hitTestHand(hoverX, hoverY, handRects) : -1;
    human.hand.forEach((c, idx) => {
      const r = handRects[idx];
      const playable = this.turn === 0 && this.canPlay(c);
      const lift = idx === hoveredIdx && playable ? -5 : 0;
      drawCard(buf, c, r.x, r.y + lift, ctx.backId, {
        faceUpOverride: true,
        highlight: idx === hoveredIdx && playable,
      });
    });

    // Turn prompt
    drawText(
      buf,
      this.turn === 0 ? `YOUR TURN (Score: ${human.score})` : `${this.seats[this.turn].name} thinking...`,
      160,
      123,
      { color: this.turn === 0 ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_WHITE, align: 'center' }
    );

    drawBanterStrip(buf, this.banterSpeaker, this.banterText);

    // Suit Picker Modal
    if (this.pickingSuit) {
      buf.drawSciBox(56, 70, 208, 64, EGA.BRIGHT_WHITE, EGA.BLACK, EGA.RED);
      drawText(buf, 'CRAZY 8! CHOOSE A QUEEN SUIT:', 160, 77, {
        color: EGA.BLACK,
        bold: true,
        align: 'center',
      });
      for (const sr of this.getSuitPickerRects()) {
        const hov = pointInRect(hoverX, hoverY, sr.rect);
        buf.fillRect(sr.rect.x, sr.rect.y, sr.rect.w, sr.rect.h, hov ? EGA.BRIGHT_YELLOW : EGA.LIGHT_GRAY);
        buf.strokeRect(sr.rect.x, sr.rect.y, sr.rect.w, sr.rect.h, EGA.BLACK);
        drawSuitIcon(buf, sr.suit, sr.rect.x + 22, sr.rect.y + 11);
        drawText(buf, SUIT_INFO[sr.suit].name, sr.rect.x + 22, sr.rect.y + 21, {
          color: EGA.BLACK,
          align: 'center',
        });
      }
    }

    if (this.roundOver) {
      this.modalBtnRect = drawModalDialog(
        buf,
        'ROUND OVER!',
        [
          `${this.roundOver.winnerName} wins the round!`,
          `Points scored: +${this.roundOver.pointsWon}`,
          '',
          ...this.seats.map((s) => `${s.name}: ${s.score} pts`),
        ],
        'DEAL AGAIN'
      );
    }
  }

  getRules(): string[] {
    return [
      'Match the top discard by Suit or Rank.',
      'Any 8 is WILD — play it anytime and pick a new Queen suit!',
      'Click the draw pile if you cannot play.',
      'First player to empty their hand scores points for opponents left holding cards.',
    ];
  }

  getStatusText(): string {
    return `Crazy Eights | Score: ${this.seats[0]?.score ?? 0}`;
  }
}
