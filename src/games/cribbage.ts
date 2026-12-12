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
  sortHandBySuitAndRank,
  speedToAiDelay,
} from './types';

function cribPipVal(card: Card): number {
  return Math.min(10, card.rank);
}

/**
 * Exact Cribbage hand/crib scorer: 15s, Pairs, Runs, Flush, His Nobs.
 */
function scoreCribbageHand(
  hand: Card[],
  starter: Card,
  isCrib: boolean
): { total: number; breakdown: string } {
  const all = [...hand, starter];
  let fifteens = 0;
  // All 31 non-empty subsets of 5 cards
  for (let mask = 1; mask < 32; mask++) {
    let sum = 0;
    for (let i = 0; i < 5; i++) {
      if (mask & (1 << i)) sum += cribPipVal(all[i]);
    }
    if (sum === 15) fifteens += 2;
  }

  // Pairs
  let pairs = 0;
  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) {
      if (all[i].rank === all[j].rank) pairs += 2;
    }
  }

  // Runs (longest runs of length 5, 4, or 3)
  let runs = 0;
  const counts = new Array(14).fill(0);
  for (const c of all) counts[c.rank]++;
  for (let len = 5; len >= 3; len--) {
    let found = 0;
    for (let start = 1; start <= 14 - len; start++) {
      let mult = 1;
      for (let k = 0; k < len; k++) mult *= counts[start + k];
      if (mult > 0) found += mult * len;
    }
    if (found > 0) {
      runs = found;
      break;
    }
  }

  // Flush
  let flush = 0;
  const same4 = hand.every((c) => c.suit === hand[0].suit);
  if (same4) {
    if (starter.suit === hand[0].suit) flush = 5;
    else if (!isCrib) flush = 4;
  }

  // His Nobs (Jack of starter's suit in hand)
  const nobs = hand.some((c) => c.rank === 11 && c.suit === starter.suit) ? 1 : 0;

  const total = fifteens + pairs + runs + flush + nobs;
  const parts: string[] = [];
  if (fifteens) parts.push(`15s:${fifteens}`);
  if (pairs) parts.push(`Pr:${pairs}`);
  if (runs) parts.push(`Run:${runs}`);
  if (flush) parts.push(`Fl:${flush}`);
  if (nobs) parts.push(`Nob:1`);
  return { total, breakdown: parts.length ? parts.join(' ') : 'Zero!' };
}

/**
 * Score the card just played during Cribbage pegging.
 */
function scorePeggingPlay(pile: Card[], newSum: number): { pts: number; reason: string } {
  let pts = 0;
  const reasons: string[] = [];
  if (newSum === 15) {
    pts += 2;
    reasons.push('15 for 2');
  }
  if (newSum === 31) {
    pts += 2;
    reasons.push('31 for 2');
  }

  // Pairs from tail
  const topRank = pile[pile.length - 1].rank;
  let same = 1;
  for (let i = pile.length - 2; i >= 0; i--) {
    if (pile[i].rank === topRank) same++;
    else break;
  }
  if (same === 2) {
    pts += 2;
    reasons.push('Pair 2');
  } else if (same === 3) {
    pts += 6;
    reasons.push('Trips 6');
  } else if (same === 4) {
    pts += 12;
    reasons.push('Quads 12');
  }

  // Runs from tail (check longest valid run of length >= 3)
  for (let len = Math.min(7, pile.length); len >= 3; len--) {
    const slice = pile.slice(pile.length - len).map((c) => c.rank);
    const sorted = [...slice].sort((a, b) => a - b);
    let isRun = true;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] !== sorted[i - 1] + 1) {
        isRun = false;
        break;
      }
    }
    if (isRun) {
      pts += len;
      reasons.push(`Run ${len}`);
      break;
    }
  }

  return { pts, reason: reasons.join(', ') };
}

interface PegAnim {
  who: 'human' | 'ai';
  stationaryBack: number;
  fromScore: number;
  toScore: number;
  elapsedMs: number;
  durationMs: number;
}

/**
 * Draw the bespoke Brian May "Red Special" Fretboard Cribbage Board!
 * - Red Special mahogany binding & ebony-stained oak fretboard
 * - 24 silver fret wires + iconic pearl dot inlays (double at 7 & 19, triple at 12 & 24)
 * - 6 subtle guitar strings & 121st Golden Crown Finish Hole
 * - Authentic TWO pegs per player (back peg + front peg) with leapfrog hop animation!
 */
function drawQueenCribbageBoard(
  buf: EgaBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  humanBack: number,
  humanFront: number,
  aiBack: number,
  aiFront: number,
  opponentName: string,
  anim: PegAnim | null
): void {
  // Drop shadow
  buf.fillRect(x + 2, y + 2, w, h, EGA.BLACK);
  // Outer Red Special mahogany binding
  buf.ditherRect(x, y, w, h, EGA.RED, EGA.BROWN, 'hstripe');
  buf.strokeRect(x, y, w, h, EGA.BRIGHT_YELLOW);
  buf.strokeRect(x + 1, y + 1, w - 2, h - 2, EGA.BLACK);

  // Header strip on mahogany binding
  drawText(buf, 'RED SPECIAL CRIBBAGE', x + 5, y + 2, { color: EGA.BRIGHT_YELLOW });
  drawText(buf, `vs ${opponentName}`, x + w - 6, y + 2, {
    color: EGA.BRIGHT_CYAN,
    align: 'right',
  });

  // Ebony-stained Red Special fretboard area (y + 10 .. y + h - 3)
  const fbX = x + 10;
  const fbY = y + 10;
  const fbW = w - 28;
  const fbH = h - 13;

  // Brass zero-fret nut on left (start area for hole 0 pegs)
  buf.fillRect(x + 3, fbY, 7, fbH, EGA.BROWN);
  buf.vLine(fbX - 1, fbY, fbH, EGA.BRIGHT_YELLOW);
  buf.vLine(fbX - 2, fbY, fbH, EGA.BRIGHT_WHITE);

  // Dark oak fretboard base with subtle wood grain
  buf.fillRect(fbX, fbY, fbW, fbH, EGA.BLACK);
  buf.hLine(fbX, fbY, fbW, EGA.BRIGHT_WHITE); // cream/white fretboard binding top
  buf.hLine(fbX, fbY + fbH - 1, fbW, EGA.BRIGHT_WHITE); // cream/white fretboard binding bottom

  // 24 metallic silver fret wires (24 frets across the fretboard!)
  for (let fret = 1; fret <= 24; fret++) {
    const fx = Math.round(fbX + (fret / 24) * fbW);
    buf.vLine(fx, fbY + 1, fbH - 2, EGA.DARK_GRAY);
    if (fret % 3 === 0) {
      buf.setPixel(fx, fbY + 1, EGA.LIGHT_GRAY);
      buf.setPixel(fx, fbY + fbH - 2, EGA.LIGHT_GRAY);
    }
  }

  // Iconic Red Special mother-of-pearl fret dot inlays!
  // (Single dots at 3,5,9,15,17,21; Double dots at 7,19; Triple dots at 12,24!)
  const midY = fbY + (fbH >> 1);
  const drawInlayDot = (dx: number, dy: number) => {
    buf.fillRect(dx, dy, 2, 2, EGA.LIGHT_GRAY);
    buf.setPixel(dx, dy, EGA.BRIGHT_WHITE);
  };
  for (const fret of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const cx = Math.round(fbX + ((fret - 0.5) / 24) * fbW) - 1;
    if (fret === 12 || fret === 24) {
      drawInlayDot(cx, midY - 7);
      drawInlayDot(cx, midY - 1);
      drawInlayDot(cx, midY + 5);
    } else if (fret === 7 || fret === 19) {
      drawInlayDot(cx, midY - 5);
      drawInlayDot(cx, midY + 3);
    } else {
      drawInlayDot(cx, midY - 1);
    }
  }

  // 6 subtle guitar strings across the fretboard
  const rowYs = [fbY + 4, fbY + 14, fbY + 24];
  for (let lane = 0; lane < 3; lane++) {
    buf.hLine(fbX, rowYs[lane], fbW, EGA.DARK_GRAY);
    buf.hLine(fbX, rowYs[lane] + 4, fbW, EGA.DARK_GRAY);
  }

  // 120 peg holes (3 lanes x 40 holes)
  const trackLeft = fbX + 3;
  const trackW = fbW - 6;
  for (let lane = 0; lane < 3; lane++) {
    for (let p = 0; p < 40; p += 2) {
      const hx = Math.round(trackLeft + (p / 39) * trackW);
      buf.setPixel(hx, rowYs[lane], EGA.BLACK);
      buf.setPixel(hx, rowYs[lane] + 4, EGA.BLACK);
    }
  }

  // Right side: Red Special bridge & 121st Finish Crown Hole
  const finX = x + w - 10;
  const finY = fbY + (fbH >> 1);
  buf.fillRect(x + w - 17, fbY, 14, fbH, EGA.RED);
  buf.strokeRect(x + w - 17, fbY, 14, fbH, EGA.BRIGHT_YELLOW);
  buf.fillCircle(finX, finY, 4, EGA.BROWN);
  buf.setPixel(finX, finY, EGA.BLACK);
  // Tiny crown above 121 hole
  buf.hLine(finX - 3, finY - 7, 7, EGA.BRIGHT_YELLOW);
  buf.setPixel(finX - 3, finY - 8, EGA.BRIGHT_YELLOW);
  buf.setPixel(finX, finY - 9, EGA.BRIGHT_YELLOW);
  buf.setPixel(finX + 3, finY - 8, EGA.BRIGHT_YELLOW);

  const holeCoord = (
    score: number,
    isHuman: boolean,
    isBackAtZero = false
  ): { hx: number; hy: number } => {
    const s = Math.max(0, Math.min(121, score));
    if (s >= 121) {
      return { hx: finX, hy: finY };
    }
    if (s === 0) {
      return {
        hx: isBackAtZero ? x + 5 : x + 7,
        hy: rowYs[0] + (isHuman ? 0 : 4),
      };
    }
    const idx = s - 1; // 0..119
    const lane = Math.floor(idx / 40);
    const posInLane = idx % 40;
    const frac = lane === 1 ? (39 - posInLane) / 39 : posInLane / 39;
    return {
      hx: Math.round(trackLeft + frac * trackW),
      hy: rowYs[lane] + (isHuman ? 0 : 4),
    };
  };

  const drawPeg = (hx: number, hy: number, isHuman: boolean, isFront: boolean, hopOffset = 0) => {
    const body = isHuman
      ? isFront
        ? EGA.BRIGHT_YELLOW
        : EGA.BROWN
      : isFront
        ? EGA.BRIGHT_CYAN
        : EGA.CYAN;
    const cap = isFront ? EGA.BRIGHT_WHITE : isHuman ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_CYAN;
    if (hopOffset > 0) {
      // Shadow on fretboard underneath hopping peg
      buf.fillRect(hx - 1, hy, 3, 1, EGA.BLACK);
    }
    const py = Math.round(hy - hopOffset);
    buf.fillRect(hx - 1, py - (isFront ? 3 : 2), 3, isFront ? 4 : 3, body);
    buf.setPixel(hx, py - (isFront ? 4 : 3), cap);
  };

  // Draw Human pegs (back + front, animating back peg leapfrogging over stationary peg!)
  if (anim && anim.who === 'human') {
    const statPos = holeCoord(anim.stationaryBack, true, false);
    drawPeg(statPos.hx, statPos.hy, true, false);
    const t = Math.min(1, anim.elapsedMs / anim.durationMs);
    const fromP = holeCoord(anim.fromScore, true, true);
    const toP = holeCoord(anim.toScore, true, false);
    const curX = Math.round(fromP.hx + (toP.hx - fromP.hx) * t);
    const curY = Math.round(fromP.hy + (toP.hy - fromP.hy) * t);
    const hop = Math.sin(t * Math.PI) * 10;
    drawPeg(curX, curY, true, true, hop);
  } else {
    const hBackPos = holeCoord(humanBack, true, true);
    drawPeg(hBackPos.hx, hBackPos.hy, true, false);
    const hFrontPos = holeCoord(humanFront, true, false);
    drawPeg(hFrontPos.hx, hFrontPos.hy, true, true);
  }

  // Draw AI pegs (back + front, animating back peg leapfrogging over stationary peg!)
  if (anim && anim.who === 'ai') {
    const statPos = holeCoord(anim.stationaryBack, false, false);
    drawPeg(statPos.hx, statPos.hy, false, false);
    const t = Math.min(1, anim.elapsedMs / anim.durationMs);
    const fromP = holeCoord(anim.fromScore, false, true);
    const toP = holeCoord(anim.toScore, false, false);
    const curX = Math.round(fromP.hx + (toP.hx - fromP.hx) * t);
    const curY = Math.round(fromP.hy + (toP.hy - fromP.hy) * t);
    const hop = Math.sin(t * Math.PI) * 10;
    drawPeg(curX, curY, false, true, hop);
  } else {
    const aBackPos = holeCoord(aiBack, false, true);
    drawPeg(aBackPos.hx, aBackPos.hy, false, false);
    const aFrontPos = holeCoord(aiFront, false, false);
    drawPeg(aFrontPos.hx, aFrontPos.hy, false, true);
  }
}

export class CribbageGame implements CardGameEngine {
  readonly title = 'CRIBBAGE';
  private opponent!: CharacterProfile;
  private humanBackScore = 0;
  private humanScore = 0;
  private aiBackScore = 0;
  private aiScore = 0;
  private pegAnim: PegAnim | null = null;
  private pegAnimQueue: PegAnim[] = [];
  private humanDealer = true;

  private humanHand: Card[] = [];
  private aiHand: Card[] = [];
  private humanOrigHand: Card[] = [];
  private aiOrigHand: Card[] = [];
  private crib: Card[] = [];
  private starter: Card | null = null;

  private phase: 'discard' | 'pegging' | 'show' | 'matchOver' = 'discard';
  private selectedDiscardIds = new Set<string>();
  private pegPile: Card[] = [];
  private pegSum = 0;
  private pegTurn: 'human' | 'ai' = 'ai';
  private lastPegger: 'human' | 'ai' | null = null;
  private humanPassed = false;
  private aiPassed = false;
  private aiTimer = 0;

  private showSummary: string[] = [];
  private banterSpeaker = '';
  private banterText = '';
  private discardBtnRect: Rect = { x: 214, y: 112, w: 88, h: 15 };
  private goBtnRect: Rect = { x: 224, y: 112, w: 68, h: 15 };
  private modalBtnRect: Rect | null = null;

  init(ctx: GameContext): void {
    this.opponent = ctx.opponents[0];
    this.humanBackScore = 0;
    this.humanScore = 0;
    this.aiBackScore = 0;
    this.aiScore = 0;
    this.pegAnim = null;
    this.pegAnimQueue = [];
    this.humanDealer = true;
    this.startRound();
    this.banterSpeaker = this.opponent.shortName;
    this.banterText = pickBanter(this.opponent, 'greet');
  }

  private addPoints(who: 'human' | 'ai', pts: number, note?: string): boolean {
    if (pts <= 0) return false;
    if (who === 'human') {
      const fromBack = this.humanBackScore;
      const prevFront = this.humanScore;
      this.humanBackScore = prevFront;
      this.humanScore = Math.min(121, prevFront + pts);
      this.pegAnimQueue.push({
        who: 'human',
        stationaryBack: prevFront,
        fromScore: fromBack,
        toScore: this.humanScore,
        elapsedMs: 0,
        durationMs: 360,
      });
    } else {
      const fromBack = this.aiBackScore;
      const prevFront = this.aiScore;
      this.aiBackScore = prevFront;
      this.aiScore = Math.min(121, prevFront + pts);
      this.pegAnimQueue.push({
        who: 'ai',
        stationaryBack: prevFront,
        fromScore: fromBack,
        toScore: this.aiScore,
        elapsedMs: 0,
        durationMs: 360,
      });
    }
    if (!this.pegAnim && this.pegAnimQueue.length > 0) {
      this.pegAnim = this.pegAnimQueue.shift()!;
    }
    soundEngine.playPegClick();
    if (note) {
      this.banterSpeaker = who === 'human' ? 'Pegged!' : this.opponent.shortName;
      this.banterText = note;
    }
    if (this.humanScore >= 121 || this.aiScore >= 121) {
      this.phase = 'matchOver';
      if (this.humanScore >= 121) {
        soundEngine.playWinFanfare();
      } else {
        soundEngine.playStompClap();
      }
      return true;
    }
    return false;
  }

  private startRound(): void {
    const deck = shuffleDeck(createStandardDeck(false));
    this.humanHand = [];
    this.aiHand = [];
    for (let i = 0; i < 6; i++) {
      const hc = deck.pop()!;
      hc.faceUp = true;
      this.humanHand.push(hc);
      const ac = deck.pop()!;
      ac.faceUp = false;
      this.aiHand.push(ac);
    }
    this.humanHand = sortHandBySuitAndRank(this.humanHand);
    this.crib = [];
    this.starter = deck.pop()!;
    this.starter.faceUp = true;
    this.selectedDiscardIds.clear();
    this.pegPile = [];
    this.pegSum = 0;
    this.humanPassed = false;
    this.aiPassed = false;
    this.lastPegger = null;
    this.phase = 'discard';
    this.aiTimer = 0;
    soundEngine.playCardDeal();
  }

  private finishDiscard(): void {
    const hDisc = this.humanHand.filter((c) => this.selectedDiscardIds.has(c.id));
    this.humanHand = this.humanHand.filter((c) => !this.selectedDiscardIds.has(c.id));

    // AI discards 2 cards scaled by Cribbage skill (skill 3-5 evaluates all 15 4-card subsets!)
    const skill = this.opponent.skills.cribbage;
    let aiDisc: Card[];
    if (skill <= 2) {
      aiDisc = this.aiHand.splice(0, 2);
    } else {
      let bestKeep: Card[] = this.aiHand.slice(0, 4);
      let bestDisc: Card[] = this.aiHand.slice(4);
      let bestScore = -999;
      for (let i = 0; i < this.aiHand.length; i++) {
        for (let j = i + 1; j < this.aiHand.length; j++) {
          const disc = [this.aiHand[i], this.aiHand[j]];
          const keep = this.aiHand.filter((_, idx) => idx !== i && idx !== j);
          // Evaluate 4-card hand intrinsic value (15s, pairs, runs)
          let val = 0;
          for (let mask = 1; mask < 16; mask++) {
            let sum = 0;
            for (let b = 0; b < 4; b++) {
              if (mask & (1 << b)) sum += cribPipVal(keep[b]);
            }
            if (sum === 15) val += 2;
          }
          for (let a = 0; a < 4; a++) {
            for (let b = a + 1; b < 4; b++) {
              if (keep[a].rank === keep[b].rank) val += 2;
            }
          }
          // Masters (4-5) also avoid tossing 5s or pairs into the player's crib!
          if (skill >= 4 && this.humanDealer) {
            if (disc[0].rank === 5) val -= 2;
            if (disc[1].rank === 5) val -= 2;
            if (disc[0].rank === disc[1].rank) val -= 2;
            if (cribPipVal(disc[0]) + cribPipVal(disc[1]) === 15) val -= 2;
          }
          if (val > bestScore) {
            bestScore = val;
            bestKeep = keep;
            bestDisc = disc;
          }
        }
      }
      this.aiHand = bestKeep;
      aiDisc = bestDisc;
    }
    this.crib = [...hDisc, ...aiDisc];
    this.humanOrigHand = [...this.humanHand];
    this.aiOrigHand = [...this.aiHand];
    this.selectedDiscardIds.clear();

    // His Heels (+2 to dealer if starter is a Jack)
    if (this.starter && this.starter.rank === 11) {
      const dealer = this.humanDealer ? 'human' : 'ai';
      if (this.addPoints(dealer, 2, 'His Heels! Jack cut for 2 pts!')) return;
    }

    this.phase = 'pegging';
    this.pegTurn = this.humanDealer ? 'ai' : 'human'; // Non-dealer leads!
    this.pegPile = [];
    this.pegSum = 0;
    this.humanPassed = false;
    this.aiPassed = false;
    this.aiTimer = 0;
    soundEngine.playCardFlip();
  }

  private canPegPlay(hand: Card[]): boolean {
    return hand.some((c) => this.pegSum + cribPipVal(c) <= 31);
  }

  private resetPegCount(awardLastCard: boolean): void {
    if (awardLastCard && this.lastPegger && this.pegSum < 31) {
      if (this.addPoints(this.lastPegger, 1, 'Go / Last Card for 1!')) return;
    }
    this.pegPile = [];
    this.pegSum = 0;
    this.humanPassed = false;
    this.aiPassed = false;
    if (this.humanHand.length === 0 && this.aiHand.length === 0) {
      this.enterShowPhase();
    } else if (this.humanHand.length === 0) {
      this.pegTurn = 'ai';
    } else if (this.aiHand.length === 0) {
      this.pegTurn = 'human';
    } else {
      this.pegTurn = this.lastPegger === 'human' ? 'ai' : 'human';
    }
  }

  private playPegCard(who: 'human' | 'ai', card: Card): void {
    if (who === 'human') {
      this.humanHand = this.humanHand.filter((c) => c.id !== card.id);
    } else {
      this.aiHand = this.aiHand.filter((c) => c.id !== card.id);
    }
    card.faceUp = true;
    this.pegPile.push(card);
    this.pegSum += cribPipVal(card);
    this.lastPegger = who;
    soundEngine.playCardFlip();

    const scored = scorePeggingPlay(this.pegPile, this.pegSum);
    if (scored.pts > 0) {
      if (this.addPoints(who, scored.pts, `${scored.reason} (+${scored.pts})`)) return;
    }

    if (this.pegSum === 31) {
      this.resetPegCount(false);
      return;
    }

    if (this.humanHand.length === 0 && this.aiHand.length === 0) {
      this.resetPegCount(true);
      return;
    }

    // Switch turn if other player has cards and hasn't passed
    const other: 'human' | 'ai' = who === 'human' ? 'ai' : 'human';
    const otherHand = other === 'human' ? this.humanHand : this.aiHand;
    const otherPassed = other === 'human' ? this.humanPassed : this.aiPassed;
    if (otherHand.length > 0 && !otherPassed) {
      this.pegTurn = other;
    } else {
      // Check if current player can keep playing
      const curHand = who === 'human' ? this.humanHand : this.aiHand;
      if (!this.canPegPlay(curHand)) {
        this.resetPegCount(true);
      }
    }
    this.aiTimer = 0;
  }

  private enterShowPhase(): void {
    if (!this.starter) return;
    const hRes = scoreCribbageHand(this.humanOrigHand, this.starter, false);
    const aRes = scoreCribbageHand(this.aiOrigHand, this.starter, false);
    const cRes = scoreCribbageHand(this.crib, this.starter, true);

    const lines: string[] = [];
    // Non-dealer counts first!
    if (this.humanDealer) {
      if (this.addPoints('ai', aRes.total)) return;
      lines.push(`${this.opponent.shortName} Hand: +${aRes.total} (${aRes.breakdown})`);
      if (this.addPoints('human', hRes.total)) return;
      lines.push(`Your Hand: +${hRes.total} (${hRes.breakdown})`);
      if (this.addPoints('human', cRes.total)) return;
      lines.push(`Your Crib: +${cRes.total} (${cRes.breakdown})`);
    } else {
      if (this.addPoints('human', hRes.total)) return;
      lines.push(`Your Hand: +${hRes.total} (${hRes.breakdown})`);
      if (this.addPoints('ai', aRes.total)) return;
      lines.push(`${this.opponent.shortName} Hand: +${aRes.total} (${aRes.breakdown})`);
      if (this.addPoints('ai', cRes.total)) return;
      lines.push(`${this.opponent.shortName} Crib: +${cRes.total} (${cRes.breakdown})`);
    }
    lines.push('', `Board: You ${this.humanScore} - ${this.opponent.shortName} ${this.aiScore}`);
    this.showSummary = lines;
    this.phase = 'show';
  }

  update(dtMs: number, ctx: GameContext): void {
    // Advance dual-peg leapfrog animation in every phase!
    if (this.pegAnim) {
      this.pegAnim.elapsedMs += dtMs;
      if (this.pegAnim.elapsedMs >= this.pegAnim.durationMs) {
        soundEngine.playPegClick();
        this.pegAnim = this.pegAnimQueue.shift() ?? null;
      }
    }

    if (this.phase !== 'pegging' || this.pegTurn !== 'ai') return;
    this.aiTimer += dtMs;
    if (this.aiTimer < speedToAiDelay(ctx.speed)) return;
    this.aiTimer = 0;

    const legal = this.aiHand.filter((c) => this.pegSum + cribPipVal(c) <= 31);
    if (legal.length === 0) {
      this.aiPassed = true;
      this.banterSpeaker = this.opponent.shortName;
      this.banterText = 'Go!';
      if (this.humanPassed || !this.canPegPlay(this.humanHand)) {
        this.resetPegCount(true);
      } else {
        this.pegTurn = 'human';
      }
      return;
    }

    // Pegging decision scaled by Cribbage skill
    const skill = this.opponent.skills.cribbage;
    let best = legal[0];
    if (skill <= 2 && Math.random() < 0.45) {
      best = legal[Math.floor(Math.random() * legal.length)];
    } else {
      let bestEval = -999;
      for (const c of legal) {
        const nextSum = this.pegSum + cribPipVal(c);
        let ev = scorePeggingPlay([...this.pegPile, c], nextSum).pts * 10;
        // Masters (4-5) avoid setting up easy 15s (count=5) or 31s (count=21)
        if (skill >= 4) {
          if (nextSum === 5 || nextSum === 21) ev -= 6;
        }
        if (ev > bestEval) {
          bestEval = ev;
          best = c;
        }
      }
    }
    this.playPegCard('ai', best);
  }

  onClick(x: number, y: number): void {
    if (this.phase === 'show') {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        this.humanDealer = !this.humanDealer;
        this.startRound();
      }
      return;
    }

    if (this.phase === 'matchOver') {
      if (!this.modalBtnRect || pointInRect(x, y, this.modalBtnRect)) {
        this.humanBackScore = 0;
        this.humanScore = 0;
        this.aiBackScore = 0;
        this.aiScore = 0;
        this.pegAnim = null;
        this.pegAnimQueue = [];
        this.humanDealer = true;
        this.startRound();
      }
      return;
    }

    const handRects = layoutHandRects(this.humanHand.length, 128, 134, 210);

    if (this.phase === 'discard') {
      if (this.selectedDiscardIds.size === 2 && pointInRect(x, y, this.discardBtnRect)) {
        this.finishDiscard();
        return;
      }
      const idx = hitTestHand(x, y, handRects);
      if (idx >= 0) {
        const card = this.humanHand[idx];
        if (this.selectedDiscardIds.has(card.id)) {
          this.selectedDiscardIds.delete(card.id);
          soundEngine.playClick();
        } else if (this.selectedDiscardIds.size < 2) {
          this.selectedDiscardIds.add(card.id);
          soundEngine.playClick();
        }
      }
      return;
    }

    if (this.phase === 'pegging' && this.pegTurn === 'human') {
      if (!this.canPegPlay(this.humanHand)) {
        if (pointInRect(x, y, this.goBtnRect)) {
          this.humanPassed = true;
          soundEngine.playClick();
          if (this.aiPassed || !this.canPegPlay(this.aiHand)) {
            this.resetPegCount(true);
          } else {
            this.pegTurn = 'ai';
            this.aiTimer = 0;
          }
        }
        return;
      }
      const idx = hitTestHand(x, y, handRects);
      if (idx >= 0) {
        const card = this.humanHand[idx];
        if (this.pegSum + cribPipVal(card) > 31) {
          soundEngine.playError();
          this.banterSpeaker = 'Dealer';
          this.banterText = 'That card would go over 31!';
          return;
        }
        this.playPegCard('human', card);
      }
    }
  }

  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void {
    buf.drawHoyleTable(MENU_BAR_H);

    // Top-left: Opponent Portrait & Compact Scores (full name shown cleanly on the board header!)
    drawCharacterPortrait(buf, this.opponent.id, 12, 15, {
      compact: true,
      selected: this.phase === 'pegging' && this.pegTurn === 'ai',
    });
    drawText(buf, `AI:${this.aiScore}`, 28, 52, { color: EGA.BRIGHT_CYAN, align: 'center' });
    drawText(buf, `YOU:${this.humanScore}`, 28, 61, { color: EGA.BRIGHT_YELLOW, align: 'center' });

    // Top-right: Brian May Red Special Fretboard Cribbage Board (2 pegs per player + hop animation!)
    drawQueenCribbageBoard(
      buf,
      54,
      15,
      254,
      46,
      this.humanBackScore,
      this.humanScore,
      this.aiBackScore,
      this.aiScore,
      this.opponent.shortName,
      this.pegAnim
    );

    // Middle strip: Starter cut card + Pegging pile + Count
    if (this.starter && this.phase !== 'discard') {
      drawCard(buf, this.starter, 58, 68, ctx.backId, {
        faceUpOverride: true,
        w: 30,
        h: 40,
      });
      drawText(buf, 'CUT', 73, 110, { color: EGA.BRIGHT_YELLOW, align: 'center' });
    }

    // Pegging pile cards
    if (this.phase === 'pegging') {
      const pegRects = layoutHandRects(this.pegPile.length, 178, 68, 150, 28, 38);
      this.pegPile.forEach((c, i) => {
        drawCard(buf, c, pegRects[i].x, pegRects[i].y, ctx.backId, {
          faceUpOverride: true,
          w: 28,
          h: 38,
        });
      });

      // Running Count Box
      buf.fillRect(258, 68, 48, 30, EGA.BLACK);
      buf.strokeRect(258, 68, 48, 30, EGA.BRIGHT_YELLOW);
      drawText(buf, 'COUNT', 282, 72, { color: EGA.BRIGHT_CYAN, align: 'center' });
      drawText(buf, String(this.pegSum), 282, 83, {
        color: EGA.BRIGHT_YELLOW,
        bold: true,
        align: 'center',
      });
    } else if (this.phase === 'discard') {
      drawText(
        buf,
        `SELECT 2 CARDS FOR ${this.humanDealer ? 'YOUR' : this.opponent.shortName.toUpperCase() + "'S"} CRIB (${this.selectedDiscardIds.size}/2)`,
        182,
        82,
        { color: EGA.BRIGHT_YELLOW, shadow: EGA.BLACK, align: 'center' }
      );
      if (this.selectedDiscardIds.size === 2) {
        const hov = pointInRect(hoverX, hoverY, this.discardBtnRect);
        buf.drawRedBannerButton(
          this.discardBtnRect.x,
          this.discardBtnRect.y,
          this.discardBtnRect.w,
          this.discardBtnRect.h,
          hov
        );
        drawText(buf, 'TO CRIB', this.discardBtnRect.x + 44, this.discardBtnRect.y + 4, {
          color: EGA.BRIGHT_WHITE,
          align: 'center',
        });
      }
    }

    // GO button if human cannot play during pegging
    if (this.phase === 'pegging' && this.pegTurn === 'human' && !this.canPegPlay(this.humanHand)) {
      const hov = pointInRect(hoverX, hoverY, this.goBtnRect);
      buf.drawRedBannerButton(
        this.goBtnRect.x,
        this.goBtnRect.y,
        this.goBtnRect.w,
        this.goBtnRect.h,
        hov
      );
      drawText(buf, 'SAY GO', this.goBtnRect.x + 34, this.goBtnRect.y + 4, {
        color: EGA.BRIGHT_YELLOW,
        bold: true,
        align: 'center',
      });
    }

    // Human Hand
    const handRects = layoutHandRects(this.humanHand.length, 128, 134, 210, CARD_W, CARD_H);
    const hovIdx = hitTestHand(hoverX, hoverY, handRects);
    this.humanHand.forEach((c, idx) => {
      const isSel = this.selectedDiscardIds.has(c.id);
      const lift = isSel ? -7 : idx === hovIdx ? -4 : 0;
      drawCard(buf, c, handRects[idx].x, handRects[idx].y + lift, ctx.backId, {
        faceUpOverride: true,
        selected: isSel,
        highlight: idx === hovIdx,
      });
    });

    // Crib indicator box bottom-right
    buf.fillRect(244, 138, 62, 36, EGA.BLACK);
    buf.strokeRect(244, 138, 62, 36, EGA.BROWN);
    drawText(buf, this.humanDealer ? 'YOUR CRIB' : 'AI CRIB', 275, 143, {
      color: EGA.BRIGHT_YELLOW,
      align: 'center',
    });
    drawText(buf, `${this.crib.length} cards`, 275, 157, {
      color: EGA.BRIGHT_WHITE,
      align: 'center',
    });

    drawBanterStrip(buf, this.banterSpeaker, this.banterText);

    if (this.phase === 'show') {
      this.modalBtnRect = drawModalDialog(buf, 'CRIBBAGE SHOW', this.showSummary, 'NEXT DEAL');
    } else if (this.phase === 'matchOver') {
      const youWon = this.humanScore >= 121;
      this.modalBtnRect = drawModalDialog(
        buf,
        youWon ? 'ROYAL CRIBBAGE VICTORY!' : 'OUT-PEGGED!',
        [
          youWon
            ? 'We Are The Champions! You reached 121!'
            : `${this.opponent.name} reached 121 first!`,
          '',
          `Final Score: You ${this.humanScore} - ${this.opponent.shortName} ${this.aiScore}`,
        ],
        'PLAY AGAIN'
      );
    }
  }

  getRules(): string[] {
    return [
      'Race to 121 holes on the Royal Queen Cribbage Board!',
      '1. Discard 2 of your 6 cards to the Crib.',
      '2. Peg to 31: score 15s (2), 31 (2), Pairs (2/6/12), Runs (3+), and Go (1).',
      '3. Count hands & Crib for 15s, Pairs, Runs, Flushes, and His Nobs!',
    ];
  }

  getStatusText(): string {
    return `Cribbage | You ${this.humanScore} - ${this.aiScore}`;
  }
}
