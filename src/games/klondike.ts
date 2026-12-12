import { soundEngine } from '../audio/soundEngine';
import { CARD_H, CARD_W, drawCard, drawEmptySlot } from '../cards/cardRenderer';
import { Card, createStandardDeck, isRedSuit, shuffleDeck, SUITS } from '../cards/types';
import { EgaBuffer, pointInRect, Rect } from '../ega/framebuffer';
import { drawText } from '../ega/font';
import { EGA } from '../ega/palette';
import { drawBanterStrip, drawModalDialog, MENU_BAR_H } from '../ui/chrome';
import { CardGameEngine, GameContext } from './types';

type Selection =
  | { source: 'waste' }
  | { source: 'tableau'; col: number; cardIdx: number }
  | null;

export class KlondikeGame implements CardGameEngine {
  readonly title = 'KLONDIKE';
  private stock: Card[] = [];
  private waste: Card[] = [];
  private foundations: Card[][] = [[], [], [], []];
  private tableau: Card[][] = [[], [], [], [], [], [], []];
  private drawCount: 1 | 3 = 1;
  private selection: Selection = null;
  private moves = 0;
  private score = 0;
  private won = false;
  private statusMsg = 'Build 4 Queen Instrument Foundations from Ace to King!';
  private modalBtnRect: Rect | null = null;

  private readonly stockRect: Rect = { x: 14, y: 16, w: 32, h: 42 };
  private readonly wasteRect: Rect = { x: 52, y: 16, w: 32, h: 42 };
  private readonly drawModeRect: Rect = { x: 92, y: 18, w: 46, h: 14 };
  private readonly autoBtnRect: Rect = { x: 92, y: 36, w: 46, h: 14 };

  init(): void {
    this.startNewDeal();
  }

  private startNewDeal(): void {
    const deck = shuffleDeck(createStandardDeck(false));
    this.foundations = [[], [], [], []];
    this.tableau = [[], [], [], [], [], [], []];
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const c = deck.pop()!;
        c.faceUp = row === col;
        this.tableau[col].push(c);
      }
    }
    this.stock = deck.map((c) => ({ ...c, faceUp: false }));
    this.waste = [];
    this.selection = null;
    this.moves = 0;
    this.score = 0;
    this.won = false;
    this.statusMsg = 'Solo Queen Solitaire — Click cards to select & move!';
    soundEngine.playCardDeal();
  }

  private foundationRect(idx: number): Rect {
    return { x: 150 + idx * 39, y: 16, w: 32, h: 42 };
  }

  private tableauCardRect(col: number, row: number): Rect {
    const pile = this.tableau[col];
    const step = pile.length > 10 ? 7 : 10;
    return {
      x: 14 + col * 42,
      y: 66 + row * step,
      w: 32,
      h: 42,
    };
  }

  private canMoveToFoundation(card: Card, fIdx: number): boolean {
    if (card.suit !== SUITS[fIdx]) return false;
    const pile = this.foundations[fIdx];
    const expectedRank = pile.length + 1;
    return card.rank === expectedRank;
  }

  private canMoveToTableau(card: Card, col: number): boolean {
    const pile = this.tableau[col];
    if (pile.length === 0) return card.rank === 13;
    const top = pile[pile.length - 1];
    if (!top.faceUp) return false;
    return isRedSuit(card.suit) !== isRedSuit(top.suit) && card.rank === top.rank - 1;
  }

  private checkWin(): void {
    if (this.foundations.every((f) => f.length === 13)) {
      this.won = true;
      soundEngine.playWinFanfare();
      this.statusMsg = 'WE ARE THE CHAMPIONS!! Klondike cleared!';
    }
  }

  private tryAutoMoveOne(): boolean {
    // Waste top -> foundation
    if (this.waste.length > 0) {
      const top = this.waste[this.waste.length - 1];
      const fIdx = SUITS.indexOf(top.suit);
      if (this.canMoveToFoundation(top, fIdx)) {
        this.foundations[fIdx].push(this.waste.pop()!);
        this.moves++;
        this.score += 10;
        soundEngine.playCardFlip();
        this.checkWin();
        return true;
      }
    }
    // Tableau tops -> foundation
    for (let col = 0; col < 7; col++) {
      const pile = this.tableau[col];
      if (pile.length === 0) continue;
      const top = pile[pile.length - 1];
      if (!top.faceUp) continue;
      const fIdx = SUITS.indexOf(top.suit);
      if (this.canMoveToFoundation(top, fIdx)) {
        this.foundations[fIdx].push(pile.pop()!);
        if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
          pile[pile.length - 1].faceUp = true;
          this.score += 5;
        }
        this.moves++;
        this.score += 10;
        soundEngine.playCardFlip();
        this.checkWin();
        return true;
      }
    }
    return false;
  }

  private moveSelectionToFoundation(fIdx: number): boolean {
    if (!this.selection) return false;
    if (this.selection.source === 'waste') {
      const top = this.waste[this.waste.length - 1];
      if (top && this.canMoveToFoundation(top, fIdx)) {
        this.foundations[fIdx].push(this.waste.pop()!);
        this.moves++;
        this.score += 10;
        this.selection = null;
        soundEngine.playCardFlip();
        this.checkWin();
        return true;
      }
    } else {
      const pile = this.tableau[this.selection.col];
      if (this.selection.cardIdx === pile.length - 1) {
        const top = pile[pile.length - 1];
        if (top && this.canMoveToFoundation(top, fIdx)) {
          this.foundations[fIdx].push(pile.pop()!);
          if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
            pile[pile.length - 1].faceUp = true;
            this.score += 5;
          }
          this.moves++;
          this.score += 10;
          this.selection = null;
          soundEngine.playCardFlip();
          this.checkWin();
          return true;
        }
      }
    }
    return false;
  }

  private moveSelectionToTableau(destCol: number): boolean {
    if (!this.selection) return false;
    if (this.selection.source === 'waste') {
      const top = this.waste[this.waste.length - 1];
      if (top && this.canMoveToTableau(top, destCol)) {
        this.tableau[destCol].push(this.waste.pop()!);
        this.moves++;
        this.score += 5;
        this.selection = null;
        soundEngine.playCardFlip();
        return true;
      }
    } else {
      if (this.selection.col === destCol) return false;
      const srcPile = this.tableau[this.selection.col];
      const moving = srcPile.slice(this.selection.cardIdx);
      if (moving.length > 0 && this.canMoveToTableau(moving[0], destCol)) {
        srcPile.splice(this.selection.cardIdx);
        this.tableau[destCol].push(...moving);
        if (srcPile.length > 0 && !srcPile[srcPile.length - 1].faceUp) {
          srcPile[srcPile.length - 1].faceUp = true;
          this.score += 5;
        }
        this.moves++;
        this.selection = null;
        soundEngine.playCardFlip();
        return true;
      }
    }
    return false;
  }

  update(): void {
    // Solo turn-based game — no AI timers needed
  }

  onClick(x: number, y: number): void {
    if (this.won) {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        this.startNewDeal();
      }
      return;
    }

    // Toggle Draw 1 / Draw 3
    if (pointInRect(x, y, this.drawModeRect)) {
      this.drawCount = this.drawCount === 1 ? 3 : 1;
      soundEngine.playClick();
      this.statusMsg = `Switched to Draw-${this.drawCount} mode!`;
      return;
    }

    // Auto-Foundation button
    if (pointInRect(x, y, this.autoBtnRect)) {
      let moved = false;
      while (this.tryAutoMoveOne()) moved = true;
      if (!moved) soundEngine.playError();
      return;
    }

    // Stock click
    if (pointInRect(x, y, this.stockRect)) {
      this.selection = null;
      if (this.stock.length > 0) {
        const count = Math.min(this.drawCount, this.stock.length);
        for (let i = 0; i < count; i++) {
          const c = this.stock.pop()!;
          c.faceUp = true;
          this.waste.push(c);
        }
        this.moves++;
        soundEngine.playCardDeal();
      } else if (this.waste.length > 0) {
        this.stock = this.waste.reverse().map((c) => ({ ...c, faceUp: false }));
        this.waste = [];
        soundEngine.playCardDeal();
      }
      return;
    }

    // Waste click
    if (pointInRect(x, y, this.wasteRect) && this.waste.length > 0) {
      // Clicking already-selected waste card tries foundation auto-move!
      if (this.selection?.source === 'waste') {
        const top = this.waste[this.waste.length - 1];
        const fIdx = SUITS.indexOf(top.suit);
        if (!this.moveSelectionToFoundation(fIdx)) {
          this.selection = null;
        }
      } else {
        this.selection = { source: 'waste' };
        soundEngine.playClick();
      }
      return;
    }

    // Foundation clicks
    for (let f = 0; f < 4; f++) {
      if (pointInRect(x, y, this.foundationRect(f))) {
        if (this.selection && !this.moveSelectionToFoundation(f)) {
          soundEngine.playError();
          this.selection = null;
        }
        return;
      }
    }

    // Tableau clicks (topmost card down)
    for (let col = 0; col < 7; col++) {
      const pile = this.tableau[col];
      if (pile.length === 0) {
        const emptyR: Rect = { x: 14 + col * 42, y: 66, w: 32, h: 42 };
        if (pointInRect(x, y, emptyR) && this.selection) {
          if (!this.moveSelectionToTableau(col)) {
            soundEngine.playError();
            this.selection = null;
          }
          return;
        }
        continue;
      }
      for (let row = pile.length - 1; row >= 0; row--) {
        const r = this.tableauCardRect(col, row);
        if (pointInRect(x, y, r)) {
          const card = pile[row];
          if (!card.faceUp) {
            if (row === pile.length - 1) {
              card.faceUp = true;
              soundEngine.playCardFlip();
            }
            return;
          }
          // Clicking already selected top card -> try foundation!
          if (
            this.selection?.source === 'tableau' &&
            this.selection.col === col &&
            this.selection.cardIdx === row
          ) {
            const fIdx = SUITS.indexOf(card.suit);
            if (!this.moveSelectionToFoundation(fIdx)) {
              this.selection = null;
            }
            return;
          }
          // If something else is selected, try moving onto this column
          if (this.selection) {
            if (this.moveSelectionToTableau(col)) return;
          }
          this.selection = { source: 'tableau', col, cardIdx: row };
          soundEngine.playClick();
          return;
        }
      }
    }

    this.selection = null;
  }

  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void {
    buf.drawHoyleTable(MENU_BAR_H);

    // Stock
    if (this.stock.length > 0) {
      drawCard(buf, this.stock[this.stock.length - 1], this.stockRect.x, this.stockRect.y, ctx.backId, {
        faceUpOverride: false,
        w: 32,
        h: 42,
        highlight: pointInRect(hoverX, hoverY, this.stockRect),
      });
    } else {
      drawEmptySlot(buf, this.stockRect.x, this.stockRect.y, 'REDEAL', undefined, 32, 42);
    }

    // Waste
    if (this.waste.length > 0) {
      drawCard(buf, this.waste[this.waste.length - 1], this.wasteRect.x, this.wasteRect.y, ctx.backId, {
        faceUpOverride: true,
        w: 32,
        h: 42,
        selected: this.selection?.source === 'waste',
      });
    } else {
      drawEmptySlot(buf, this.wasteRect.x, this.wasteRect.y, '', undefined, 32, 42);
    }

    // Draw Mode & Auto Buttons
    const dHov = pointInRect(hoverX, hoverY, this.drawModeRect);
    buf.fillRect(
      this.drawModeRect.x,
      this.drawModeRect.y,
      this.drawModeRect.w,
      this.drawModeRect.h,
      dHov ? EGA.BRIGHT_RED : EGA.RED
    );
    buf.strokeRect(
      this.drawModeRect.x,
      this.drawModeRect.y,
      this.drawModeRect.w,
      this.drawModeRect.h,
      EGA.BRIGHT_YELLOW
    );
    drawText(buf, `DRAW ${this.drawCount}`, this.drawModeRect.x + 23, this.drawModeRect.y + 4, {
      color: EGA.BRIGHT_WHITE,
      align: 'center',
    });

    const aHov = pointInRect(hoverX, hoverY, this.autoBtnRect);
    buf.fillRect(
      this.autoBtnRect.x,
      this.autoBtnRect.y,
      this.autoBtnRect.w,
      this.autoBtnRect.h,
      aHov ? EGA.BRIGHT_BLUE : EGA.BLUE
    );
    buf.strokeRect(
      this.autoBtnRect.x,
      this.autoBtnRect.y,
      this.autoBtnRect.w,
      this.autoBtnRect.h,
      EGA.BRIGHT_CYAN
    );
    drawText(buf, 'AUTO ^', this.autoBtnRect.x + 23, this.autoBtnRect.y + 4, {
      color: EGA.BRIGHT_WHITE,
      align: 'center',
    });

    // 4 Foundations
    for (let f = 0; f < 4; f++) {
      const r = this.foundationRect(f);
      const pile = this.foundations[f];
      if (pile.length > 0) {
        drawCard(buf, pile[pile.length - 1], r.x, r.y, ctx.backId, {
          faceUpOverride: true,
          w: r.w,
          h: r.h,
        });
      } else {
        drawEmptySlot(buf, r.x, r.y, undefined, SUITS[f], r.w, r.h);
      }
    }

    // 7 Tableau columns
    for (let col = 0; col < 7; col++) {
      const pile = this.tableau[col];
      if (pile.length === 0) {
        drawEmptySlot(buf, 14 + col * 42, 66, 'K', undefined, 32, 42);
        continue;
      }
      pile.forEach((c, row) => {
        const r = this.tableauCardRect(col, row);
        const isSel =
          this.selection?.source === 'tableau' &&
          this.selection.col === col &&
          row >= this.selection.cardIdx;
        drawCard(buf, c, r.x, r.y, ctx.backId, {
          faceUpOverride: c.faceUp,
          w: r.w,
          h: r.h,
          selected: isSel,
        });
      });
    }

    drawBanterStrip(buf, `Score ${this.score} | Moves ${this.moves}`, this.statusMsg);

    if (this.won) {
      this.modalBtnRect = drawModalDialog(
        buf,
        'WE ARE THE CHAMPIONS!',
        [
          'You cleared Queen Klondike Solitaire!',
          '',
          `Final Score: ${this.score}`,
          `Total Moves: ${this.moves}`,
        ],
        'DEAL AGAIN'
      );
    }
  }

  getRules(): string[] {
    return [
      'Build the 4 Queen Instrument foundations from Ace up to King by suit.',
      'Stack tableau cards in descending order, alternating Red (Guitars/Drums) and Black (Mics/Bass).',
      'Click a card to select, then click destination. Click a selected top card again (or AUTO ^) to send to foundation!',
    ];
  }

  getStatusText(): string {
    return `Klondike | Score: ${this.score}`;
  }
}
