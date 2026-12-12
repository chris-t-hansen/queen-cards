import { Card, CardBackId } from '../cards/types';
import { CharacterProfile } from '../characters/roster';
import { EgaBuffer, Rect } from '../ega/framebuffer';
import { SpeedSetting } from '../ui/chrome';

export interface GameContext {
  backId: CardBackId;
  opponents: CharacterProfile[];
  speed: SpeedSetting;
}

export interface CardGameEngine {
  readonly title: string;
  init(ctx: GameContext): void;
  update(dtMs: number, ctx: GameContext): void;
  render(buf: EgaBuffer, ctx: GameContext, hoverX: number, hoverY: number): void;
  onClick(x: number, y: number, ctx: GameContext): void;
  getRules(): string[];
  getStatusText(): string;
}

export function speedToAiDelay(speed: SpeedSetting): number {
  switch (speed) {
    case 'slow':
      return 1250;
    case 'normal':
      return 700;
    case 'fast':
      return 260;
  }
}

/**
 * Compute horizontal fanned card rects for the player's hand at the bottom of the 320x200 table.
 */
export function layoutHandRects(
  count: number,
  centerX: number,
  y: number,
  maxWidth: number,
  cardW = 34,
  cardH = 46
): Rect[] {
  if (count <= 0) return [];
  const step = count === 1 ? 0 : Math.min(cardW + 2, Math.floor((maxWidth - cardW) / (count - 1)));
  const totalW = cardW + step * (count - 1);
  const startX = Math.round(centerX - totalW / 2);
  const rects: Rect[] = [];
  for (let i = 0; i < count; i++) {
    rects.push({ x: startX + i * step, y, w: cardW, h: cardH });
  }
  return rects;
}

/**
 * Hit-test fanned cards from right-to-left (topmost card wins).
 */
export function hitTestHand(mx: number, my: number, rects: Rect[]): number {
  for (let i = rects.length - 1; i >= 0; i--) {
    const r = rects[i];
    if (mx >= r.x && mx < r.x + r.w && my >= r.y && my < r.y + r.h) {
      return i;
    }
  }
  return -1;
}

export function sortHandBySuitAndRank(hand: Card[]): Card[] {
  const suitOrder = { guitars: 0, microphones: 1, drums: 2, bass: 3 };
  return [...hand].sort((a, b) => {
    if (a.isJoker) return 1;
    if (b.isJoker) return -1;
    if (suitOrder[a.suit] !== suitOrder[b.suit]) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return a.rank - b.rank;
  });
}
