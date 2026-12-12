import { soundEngine } from '../audio/soundEngine';
import { CARD_H, CARD_W, drawCard, drawEmptySlot } from '../cards/cardRenderer';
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
  sortHandBySuitAndRank,
  speedToAiDelay,
} from './types';

function deadwoodVal(card: Card): number {
  return Math.min(10, card.rank);
}

/**
 * Computes optimal deadwood & melds (sets of 3-4 same rank, runs of 3+ same suit) via backtracking.
 */
function analyzeGinHand(hand: Card[]): { deadwood: number; meldedIds: Set<string> } {
  const n = hand.length;
  const melds: number[][] = [];

  // Sets (3 or 4 of a kind)
  const byRank = new Map<number, number[]>();
  hand.forEach((c, i) => {
    const arr = byRank.get(c.rank) ?? [];
    arr.push(i);
    byRank.set(c.rank, arr);
  });
  for (const [, idxs] of byRank) {
    if (idxs.length === 3) melds.push(idxs);
    if (idxs.length === 4) {
      melds.push(idxs);
      for (let omit = 0; omit < 4; omit++) {
        melds.push(idxs.filter((_, k) => k !== omit));
      }
    }
  }

  // Runs (3+ consecutive same suit)
  const bySuit = new Map<string, number[]>();
  hand.forEach((c, i) => {
    const arr = bySuit.get(c.suit) ?? [];
    arr.push(i);
    bySuit.set(c.suit, arr);
  });
  for (const [, idxs] of bySuit) {
    idxs.sort((a, b) => hand[a].rank - hand[b].rank);
    for (let start = 0; start < idxs.length; start++) {
      const run = [idxs[start]];
      for (let next = start + 1; next < idxs.length; next++) {
        if (hand[idxs[next]].rank === hand[run[run.length - 1]].rank + 1) {
          run.push(idxs[next]);
          if (run.length >= 3) melds.push([...run]);
        } else {
          break;
        }
      }
    }
  }

  const totalPts = hand.reduce((s, c) => s + deadwoodVal(c), 0);
  let bestSaved = 0;
  let bestMask = 0;

  const meldMasks = melds.map((m) => {
    let mask = 0;
    let pts = 0;
    for (const idx of m) {
      mask |= 1 << idx;
      pts += deadwoodVal(hand[idx]);
    }
    return { mask, pts };
  });

  function dfs(i: number, usedMask: number, savedPts: number): void {
    if (savedPts > bestSaved) {
      bestSaved = savedPts;
      bestMask = usedMask;
    }
    if (i >= meldMasks.length) return;
    for (let k = i; k < meldMasks.length; k++) {
      if ((usedMask & meldMasks[k].mask) === 0) {
        dfs(k + 1, usedMask | meldMasks[k].mask, savedPts + meldMasks[k].pts);
      }
    }
  }

  dfs(0, 0, 0);

  const meldedIds = new Set<string>();
  for (let i = 0; i < n; i++) {
    if (bestMask & (1 << i)) meldedIds.add(hand[i].id);
  }
  return { deadwood: totalPts - bestSaved, meldedIds };
}

export class GinRummyGame implements CardGameEngine {
  readonly title = 'GIN RUMMY';
  private opponent!: CharacterProfile;
  private humanHand: Card[] = [];
  private aiHand: Card[] = [];
  private stock: Card[] = [];
  private discard: Card[] = [];
  private humanScore = 0;
  private aiScore = 0;
  private phase: 'humanDraw' | 'humanDiscard' | 'aiTurn' | 'roundOver' = 'humanDraw';
  private aiTimer = 0;
  private roundSummary: string[] = [];
  private banterSpeaker = '';
  private banterText = '';
  private modalBtnRect: Rect | null = null;

  private readonly stockRect: Rect = { x: 108, y: 66, w: CARD_W, h: CARD_H };
  private readonly discardRect: Rect = { x: 158, y: 66, w: CARD_W, h: CARD_H };
  private readonly knockBtnRect: Rect = { x: 204, y: 76, w: 68, h: 18 };

  init(ctx: GameContext): void {
    this.opponent = ctx.opponents[0];
    this.humanScore = 0;
    this.aiScore = 0;
    this.startRound();
    this.banterSpeaker = this.opponent.shortName;
    this.banterText = pickBanter(this.opponent, 'greet');
  }

  private startRound(): void {
    const deck = shuffleDeck(createStandardDeck(false));
    this.humanHand = [];
    this.aiHand = [];
    for (let i = 0; i < 10; i++) {
      const hc = deck.pop()!;
      hc.faceUp = true;
      this.humanHand.push(hc);
      const ac = deck.pop()!;
      ac.faceUp = false;
      this.aiHand.push(ac);
    }
    this.humanHand = sortHandBySuitAndRank(this.humanHand);
    const firstDiscard = deck.pop()!;
    firstDiscard.faceUp = true;
    this.discard = [firstDiscard];
    this.stock = deck;
    this.phase = 'humanDraw';
    this.aiTimer = 0;
    soundEngine.playCardDeal();
  }

  private resolveKnock(knocker: 'human' | 'ai'): void {
    const hInfo = analyzeGinHand(this.humanHand);
    const aInfo = analyzeGinHand(this.aiHand);
    const lines: string[] = [
      `Your Deadwood: ${hInfo.deadwood}`,
      `${this.opponent.shortName}'s Deadwood: ${aInfo.deadwood}`,
      '',
    ];

    if (knocker === 'human') {
      if (hInfo.deadwood === 0) {
        const pts = aInfo.deadwood + 25;
        this.humanScore += pts;
        lines.push(`GIN!! You score +${pts} pts!`);
        soundEngine.playWinFanfare();
        this.banterSpeaker = this.opponent.shortName;
        this.banterText = pickBanter(this.opponent, 'lose');
      } else if (hInfo.deadwood < aInfo.deadwood) {
        const pts = aInfo.deadwood - hInfo.deadwood;
        this.humanScore += pts;
        lines.push(`Knock succeeds! You score +${pts} pts!`);
        soundEngine.playWinFanfare();
      } else {
        const pts = hInfo.deadwood - aInfo.deadwood + 25;
        this.aiScore += pts;
        lines.push(`UNDERCUT! ${this.opponent.shortName} scores +${pts}!`);
        soundEngine.playRobbieSting();
        this.banterSpeaker = this.opponent.shortName;
        this.banterText = pickBanter(this.opponent, 'win');
      }
    } else {
      if (aInfo.deadwood === 0) {
        const pts = hInfo.deadwood + 25;
        this.aiScore += pts;
        lines.push(`${this.opponent.shortName} calls GIN! +${pts} pts!`);
        soundEngine.playStompClap();
      } else if (aInfo.deadwood < hInfo.deadwood) {
        const pts = hInfo.deadwood - aInfo.deadwood;
        this.aiScore += pts;
        lines.push(`${this.opponent.shortName} knocks & wins +${pts} pts!`);
        soundEngine.playStompClap();
      } else {
        const pts = aInfo.deadwood - hInfo.deadwood + 25;
        this.humanScore += pts;
        lines.push(`YOU UNDERCUT! +${pts} pts to you!`);
        soundEngine.playWinFanfare();
      }
    }

    lines.push('', `Match: You ${this.humanScore} - ${this.opponent.shortName} ${this.aiScore}`);
    this.roundSummary = lines;
    this.phase = 'roundOver';
  }

  update(dtMs: number, ctx: GameContext): void {
    if (this.phase !== 'aiTurn') return;
    this.aiTimer += dtMs;
    if (this.aiTimer < speedToAiDelay(ctx.speed)) return;
    this.aiTimer = 0;

    const skill = this.opponent.skills['gin-rummy'];

    // 1. Draw decision scaled by Gin Rummy skill
    const curDw = analyzeGinHand(this.aiHand).deadwood;
    const topD = this.discard[this.discard.length - 1];
    let tookDiscard = false;
    if (topD) {
      if (skill <= 2) {
        // Novice/Casual occasionally grabs discard on a whim
        if (Math.random() < 0.25) {
          this.aiHand.push(this.discard.pop()!);
          tookDiscard = true;
        }
      } else {
        const test = [...this.aiHand, topD];
        let bestWithDiscard = 999;
        for (let i = 0; i < test.length; i++) {
          if (test[i].id === topD.id) continue;
          const dw = analyzeGinHand(test.filter((_, k) => k !== i)).deadwood;
          if (dw < bestWithDiscard) bestWithDiscard = dw;
        }
        const improvementNeeded = skill >= 4 ? 2 : 3;
        if (bestWithDiscard <= curDw - improvementNeeded) {
          this.aiHand.push(this.discard.pop()!);
          tookDiscard = true;
        }
      }
    }
    if (!tookDiscard) {
      if (this.stock.length === 0) {
        this.roundSummary = ['Stock exhausted — Draw Hand!', '', `Match: You ${this.humanScore} - ${this.aiScore}`];
        this.phase = 'roundOver';
        return;
      }
      this.aiHand.push(this.stock.pop()!);
    }

    // 2. Discard decision scaled by Gin Rummy skill
    let bestIdx = 0;
    let bestDw = 999;
    const blunderChance = skill === 1 ? 0.5 : skill === 2 ? 0.35 : skill === 3 ? 0.15 : 0;
    if (Math.random() < blunderChance) {
      bestIdx = Math.floor(Math.random() * this.aiHand.length);
      bestDw = analyzeGinHand(this.aiHand.filter((_, k) => k !== bestIdx)).deadwood;
    } else {
      for (let i = 0; i < this.aiHand.length; i++) {
        const dw = analyzeGinHand(this.aiHand.filter((_, k) => k !== i)).deadwood;
        if (dw < bestDw) {
          bestDw = dw;
          bestIdx = i;
        }
      }
    }
    const [disc] = this.aiHand.splice(bestIdx, 1);
    disc.faceUp = true;
    this.discard.push(disc);
    soundEngine.playCardFlip();

    // 3. Knock timing: Masters wait for low deadwood (<= 7) to avoid undercuts; lower skill knocks at <= 10
    const knockLimit = skill >= 4 ? 7 : 10;
    if (bestDw <= knockLimit) {
      this.resolveKnock('ai');
    } else {
      this.phase = 'humanDraw';
    }
  }

  onClick(x: number, y: number): void {
    if (this.phase === 'roundOver') {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        if (this.humanScore >= 100 || this.aiScore >= 100) {
          this.humanScore = 0;
          this.aiScore = 0;
        }
        this.startRound();
      }
      return;
    }

    if (this.phase === 'humanDraw') {
      const info = analyzeGinHand(this.humanHand);
      if (info.deadwood <= 10 && pointInRect(x, y, this.knockBtnRect)) {
        this.resolveKnock('human');
        return;
      }
      if (pointInRect(x, y, this.stockRect)) {
        const c = this.stock.pop();
        if (!c) {
          this.roundSummary = ['Stock exhausted — Draw Hand!'];
          this.phase = 'roundOver';
          return;
        }
        c.faceUp = true;
        this.humanHand = sortHandBySuitAndRank([...this.humanHand, c]);
        this.phase = 'humanDiscard';
        soundEngine.playCardDeal();
        return;
      }
      if (this.discard.length > 0 && pointInRect(x, y, this.discardRect)) {
        const c = this.discard.pop()!;
        c.faceUp = true;
        this.humanHand = sortHandBySuitAndRank([...this.humanHand, c]);
        this.phase = 'humanDiscard';
        soundEngine.playCardFlip();
        return;
      }
      return;
    }

    if (this.phase === 'humanDiscard') {
      const rects = layoutHandRects(this.humanHand.length, 160, 134, 294);
      const idx = hitTestHand(x, y, rects);
      if (idx >= 0) {
        const [disc] = this.humanHand.splice(idx, 1);
        disc.faceUp = true;
        this.discard.push(disc);
        soundEngine.playCardFlip();

        const info = analyzeGinHand(this.humanHand);
        if (info.deadwood === 0) {
          this.resolveKnock('human');
        } else {
          this.phase = 'aiTurn';
          this.aiTimer = 0;
        }
      }
    }
  }

  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void {
    buf.drawHoyleTable(MENU_BAR_H);

    // Opponent seat at top-left
    drawCharacterPortrait(buf, this.opponent.id, 18, 16, {
      compact: true,
      selected: this.phase === 'aiTurn',
    });
    drawText(buf, this.opponent.shortName, 58, 20, { color: EGA.BRIGHT_YELLOW });
    drawText(buf, `Score: ${this.aiScore}`, 58, 30, { color: EGA.BRIGHT_WHITE });
    drawText(buf, `Your Score: ${this.humanScore}`, 58, 40, { color: EGA.BRIGHT_CYAN });

    // Opponent face-down fan at top-right
    const aiRects = layoutHandRects(this.aiHand.length, 232, 16, 130, 22, 30);
    this.aiHand.forEach((c, idx) => {
      drawCard(buf, c, aiRects[idx].x, aiRects[idx].y, ctx.backId, {
        faceUpOverride: this.phase === 'roundOver',
        w: 22,
        h: 30,
      });
    });

    // Stock & Discard
    if (this.stock.length > 0) {
      drawCard(buf, this.stock[this.stock.length - 1], this.stockRect.x, this.stockRect.y, ctx.backId, {
        faceUpOverride: false,
        highlight: this.phase === 'humanDraw' && pointInRect(hoverX, hoverY, this.stockRect),
      });
      drawText(buf, `STK:${this.stock.length}`, this.stockRect.x + 17, this.stockRect.y + 48, {
        color: EGA.BRIGHT_WHITE,
        align: 'center',
      });
    } else {
      drawEmptySlot(buf, this.stockRect.x, this.stockRect.y, 'EMPTY');
    }

    if (this.discard.length > 0) {
      drawCard(
        buf,
        this.discard[this.discard.length - 1],
        this.discardRect.x,
        this.discardRect.y,
        ctx.backId,
        {
          faceUpOverride: true,
          highlight: this.phase === 'humanDraw' && pointInRect(hoverX, hoverY, this.discardRect),
        }
      );
      drawText(buf, 'DISCARD', this.discardRect.x + 17, this.discardRect.y + 48, {
        color: EGA.BRIGHT_YELLOW,
        align: 'center',
      });
    } else {
      drawEmptySlot(buf, this.discardRect.x, this.discardRect.y, 'DISC');
    }

    // Deadwood meter + Knock/Gin button
    const info = analyzeGinHand(this.humanHand);
    buf.fillRect(204, 58, 92, 14, EGA.BLACK);
    buf.strokeRect(204, 58, 92, 14, EGA.BRIGHT_CYAN);
    drawText(buf, `DEADWOOD: ${info.deadwood}`, 250, 62, {
      color: info.deadwood <= 10 ? EGA.BRIGHT_GREEN : EGA.BRIGHT_WHITE,
      align: 'center',
    });

    if (this.phase === 'humanDraw' && info.deadwood <= 10) {
      const hov = pointInRect(hoverX, hoverY, this.knockBtnRect);
      buf.drawRedBannerButton(
        this.knockBtnRect.x,
        this.knockBtnRect.y,
        this.knockBtnRect.w,
        this.knockBtnRect.h,
        hov
      );
      drawText(
        buf,
        info.deadwood === 0 ? 'CALL GIN!' : 'KNOCK!',
        this.knockBtnRect.x + 34,
        this.knockBtnRect.y + 5,
        { color: EGA.BRIGHT_YELLOW, bold: true, align: 'center' }
      );
    }

    // Prompt
    const prompt =
      this.phase === 'humanDraw'
        ? 'DRAW FROM STOCK OR DISCARD'
        : this.phase === 'humanDiscard'
          ? 'CLICK A CARD IN YOUR HAND TO DISCARD'
          : `${this.opponent.shortName} is thinking...`;
    drawText(buf, prompt, 160, 123, { color: EGA.BRIGHT_YELLOW, align: 'center' });

    // Human Hand (melded cards lifted slightly with gold border!)
    const handRects = layoutHandRects(this.humanHand.length, 160, 134, 294, CARD_W, CARD_H);
    const hovIdx = this.phase === 'humanDiscard' ? hitTestHand(hoverX, hoverY, handRects) : -1;
    this.humanHand.forEach((c, idx) => {
      const isMelded = info.meldedIds.has(c.id);
      const lift = idx === hovIdx ? -6 : isMelded ? -3 : 0;
      drawCard(buf, c, handRects[idx].x, handRects[idx].y + lift, ctx.backId, {
        faceUpOverride: true,
        selected: isMelded,
        highlight: idx === hovIdx,
      });
    });

    drawBanterStrip(buf, this.banterSpeaker, this.banterText);

    if (this.phase === 'roundOver') {
      const matchOver = this.humanScore >= 100 || this.aiScore >= 100;
      this.modalBtnRect = drawModalDialog(
        buf,
        matchOver ? 'GIN RUMMY MATCH OVER!' : 'HAND SCORED',
        this.roundSummary,
        matchOver ? 'NEW MATCH' : 'NEXT HAND'
      );
    }
  }

  getRules(): string[] {
    return [
      'Form melds: Sets (3-4 of a kind) or Runs (3+ consecutive same suit).',
      'Melded cards glow gold automatically!',
      'Each turn: draw from Stock or Discard, then discard 1 card.',
      'Knock when Deadwood <= 10, or hit 0 for GIN (+25 bonus)! First to 100 wins.',
    ];
  }

  getStatusText(): string {
    return `Gin Rummy | You ${this.humanScore} - ${this.aiScore}`;
  }
}
