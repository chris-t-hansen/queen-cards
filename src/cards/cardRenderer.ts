import { EgaBuffer } from '../ega/framebuffer';
import { drawText } from '../ega/font';
import { EGA, EgaColor } from '../ega/palette';
import { Card, CardBackId, isRedSuit, rankLabel, Suit } from './types';

export const CARD_W = 34;
export const CARD_H = 46;

/**
 * Pixel-grid blitter: draws character-coded art so every instrument suit
 * is hand-placed, bold, and readable at EGA resolution (no noise dithering).
 * Legend: K=black R=red r=bright red W=white G=light gray D=dark gray
 *          B=brown Y=bright yellow M=magenta
 */
const GRID_COLORS: Record<string, EgaColor> = {
  K: EGA.BLACK,
  R: EGA.RED,
  r: EGA.BRIGHT_RED,
  W: EGA.BRIGHT_WHITE,
  G: EGA.LIGHT_GRAY,
  D: EGA.DARK_GRAY,
  B: EGA.BROWN,
  Y: EGA.BRIGHT_YELLOW,
  M: EGA.MAGENTA,
};

function blitGrid(buf: EgaBuffer, grid: string[], x: number, y: number, scale = 1): void {
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    for (let col = 0; col < line.length; col++) {
      const color = GRID_COLORS[line[col]];
      if (color !== undefined) {
        if (scale === 1) {
          buf.setPixel(x + col, y + row, color);
        } else {
          buf.fillRect(x + col * scale, y + row * scale, scale, scale, color);
        }
      }
    }
  }
}

/**
 * Large 9x9 suit icons - each Queen instrument drawn with a strong
 * real-world silhouette (diagonal for the string instruments, X-sticks
 * for the drum, big ball for the mic), flat fills and hard-edge shading:
 * - guitars: Brian May's Red Special (red, diagonal)
 * - drums: Roger Taylor's Ludwig snare + crossed sticks
 * - microphones: Freddie Mercury's silver ball mic (cel-shaded)
 * - bass: John Deacon's Fender Precision (dark, white pickguard, long neck)
 */
const SUIT_ICON_GRIDS: Record<Suit, string[]> = {
  guitars: [
    '........K',
    '.......KK',
    '......BB.',
    '.....BB..',
    'RRRRBB...',
    'RRRRRR...',
    'RWRRRR...',
    'RRRRR....',
    '.RRR.....',
  ],
  drums: [
    '..B...B..',
    '...B.B...',
    '....B....',
    '.YYYYYYY.',
    '.WWWWWWW.',
    'RRRRRRRRR',
    'RYRYRYRYR',
    'RRRRRRRRR',
    '.YYYYYYY.',
  ],
  microphones: [
    '..GGGGG..',
    '.GWWGGGG.',
    '.GWGGGGG.',
    '.GGGGGGD.',
    '.GGGGGDD.',
    '...KKK...',
    '...KWK...',
    '...KKK...',
    '....K....',
  ],
  bass: [
    '.......KK',
    '......KWW',
    '.....BB..',
    '....BB...',
    '...BB....',
    'DDDBB....',
    'DWWDDD...',
    'DWDDDD...',
    '.DDD.....',
  ],
};

/**
 * Compact 7x7 pip variant used for traditional pip layouts (ranks 2-10
 * corners and 6-10 bodies) - same silhouettes, trimmed detail.
 */
const SUIT_PIP_GRIDS: Record<Suit, string[]> = {
  guitars: [
    '......K.',
    '.....BB.',
    '....BB..',
    'RRRBB...',
    'RRRRR...',
    'RWRRR...',
    '.RRR....',
  ],
  drums: [
    '.B...B.',
    '..B.B..',
    '...B...',
    '.YYYYY.',
    '.WWWWW.',
    'RYRYRYR',
    '.YYYYY.',
  ],
  microphones: [
    '.GGGGG.',
    '.GWWGG.',
    '.GGGGD.',
    '.GGGDD.',
    '..KKK..',
    '..KWK..',
    '...K...',
  ],
  bass: [
    '.....KK',
    '....KWW',
    '...BB..',
    'DDBB...',
    'DWWDD..',
    'DWDDD..',
    '.DD....',
  ],
};

export function drawSuitIcon(buf: EgaBuffer, suit: Suit, cx: number, cy: number): void {
  blitGrid(buf, SUIT_ICON_GRIDS[suit], (cx - 4) | 0, (cy - 4) | 0);
}

export function drawSuitPip(buf: EgaBuffer, suit: Suit, cx: number, cy: number): void {
  blitGrid(buf, SUIT_PIP_GRIDS[suit], (cx - 3) | 0, (cy - 3) | 0);
}

/**
 * Ace centerpiece artwork - detailed cel-shaded instruments with black
 * outlines and hard-edge highlights (classic late-80s Sierra quality).
 */
function drawAceArtwork(buf: EgaBuffer, suit: Suit, x: number, y: number, w: number, h: number): void {
  const cx = x + (w >> 1);
  const cy = y + (h >> 1) + 2;

  // Decorative gold-tipped frame inside the Ace
  const frameCol = isRedSuit(suit) ? EGA.RED : EGA.BLACK;
  buf.strokeRect(x + 5, y + 12, w - 10, h - 18, frameCol);
  buf.setPixel(x + 5, y + 12, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + w - 6, y + 12, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + 5, y + h - 7, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + w - 6, y + h - 7, EGA.BRIGHT_YELLOW);

  if (suit === 'guitars') {
    // Brian May's Red Special, standing tall
    buf.vLine(cx - 1, y + 14, cy + 4 - (y + 14), EGA.BROWN);
    buf.vLine(cx, y + 14, cy + 4 - (y + 14), EGA.BLACK);
    for (let fy = y + 16; fy < cy + 2; fy += 3) buf.setPixel(cx - 1, fy, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx - 3, y + 10, 5, 5, EGA.BLACK);
    buf.setPixel(cx - 2, y + 11, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 1, y + 13, EGA.BRIGHT_WHITE);
    buf.fillEllipse(cx, cy + 7, 8, 7, EGA.BLACK);
    buf.fillEllipse(cx - 1, cy + 7, 7, 6, EGA.BRIGHT_RED);
    buf.fillEllipse(cx + 1, cy + 7, 6, 5, EGA.RED);
    buf.fillEllipse(cx, cy + 8, 3, 4, EGA.BLACK);
    buf.hLine(cx - 2, cy + 5, 5, EGA.BRIGHT_WHITE);
    buf.hLine(cx - 2, cy + 7, 5, EGA.BRIGHT_WHITE);
    buf.hLine(cx - 2, cy + 9, 5, EGA.LIGHT_GRAY);
    buf.hLine(cx - 2, cy + 12, 5, EGA.BRIGHT_WHITE);
    // Silver sixpence coin pick (kept clear of the frame and neck)
    buf.fillCircle(cx - 8, cy - 6, 3, EGA.DARK_GRAY);
    buf.fillCircle(cx - 8, cy - 6, 2, EGA.LIGHT_GRAY);
    buf.setPixel(cx - 9, cy - 7, EGA.BRIGHT_WHITE);
  } else if (suit === 'drums') {
    // Roger Taylor's Ludwig kit
    buf.vLine(cx - 6, y + 19, 6, EGA.DARK_GRAY);
    buf.fillEllipse(cx - 6, y + 17, 4, 1, EGA.BRIGHT_YELLOW);
    buf.vLine(cx + 6, y + 19, 6, EGA.DARK_GRAY);
    buf.fillEllipse(cx + 6, y + 17, 4, 1, EGA.BRIGHT_YELLOW);
    buf.line(cx - 5, y + 12, cx + 5, y + 15, EGA.BROWN);
    buf.line(cx + 5, y + 12, cx - 5, y + 15, EGA.BROWN);
    buf.fillCircle(cx, cy + 7, 8, EGA.BLACK);
    buf.fillCircle(cx, cy + 7, 7, EGA.RED);
    buf.fillCircle(cx, cy + 7, 5, EGA.BRIGHT_WHITE);
    drawText(buf, 'Q', cx, cy + 4, { color: EGA.RED, align: 'center' });
    const lugs: Array<[number, number]> = [
      [-6, -2], [6, -2], [-6, 2], [6, 2], [-4, -5], [4, -5], [-4, 5], [4, 5],
    ];
    for (const [dx, dy] of lugs) buf.setPixel(cx + dx, cy + 7 + dy, EGA.BRIGHT_YELLOW);
  } else if (suit === 'microphones') {
    // Freddie's bottomless half-stand mic in a spotlight
    buf.fillRect(x + 6, y + 13, w - 12, h - 20, EGA.BLACK);
    buf.line(x + 7, y + 15, cx - 5, cy - 6, EGA.BRIGHT_YELLOW);
    buf.line(x + 27, y + 15, cx + 5, cy - 6, EGA.BRIGHT_YELLOW);
    buf.line(x + 7, y + 34, cx - 5, cy + 2, EGA.BRIGHT_YELLOW);
    buf.line(x + 27, y + 34, cx + 5, cy + 2, EGA.BRIGHT_YELLOW);
    // Little gold crown (king of Queen!)
    buf.fillRect(cx - 9, y + 15, 5, 2, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 9, y + 14, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 7, y + 13, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 5, y + 14, EGA.BRIGHT_YELLOW);
    // Cel-shaded silver ball
    buf.fillCircle(cx + 3, cy - 5, 5, EGA.LIGHT_GRAY);
    buf.fillCircle(cx + 1, cy - 7, 2, EGA.BRIGHT_WHITE);
    buf.fillCircle(cx + 5, cy - 3, 3, EGA.DARK_GRAY);
    buf.hLine(cx - 1, cy - 5, 7, EGA.BLACK);
    buf.fillRect(cx + 1, cy + 1, 5, 2, EGA.BLACK);
    // Half-stand pole slanting down-left (no base - it's bottomless!)
    buf.line(cx + 2, cy + 3, cx - 6, y + 36, EGA.LIGHT_GRAY);
    buf.line(cx + 3, cy + 3, cx - 5, y + 36, EGA.BRIGHT_WHITE);
    buf.line(cx + 1, cy + 3, cx - 7, y + 36, EGA.DARK_GRAY);
    buf.fillRect(cx - 7, y + 33, 4, 3, EGA.BRIGHT_RED);
  } else {
    // John Deacon's Fender Precision Bass: dark double-cutaway body
    buf.vLine(cx - 1, y + 12, cy + 4 - (y + 12), EGA.BROWN);
    buf.vLine(cx, y + 12, cy + 4 - (y + 12), EGA.BRIGHT_YELLOW);
    // 4-in-line headstock sits right on top of the neck
    buf.fillRect(cx - 3, y + 8, 5, 6, EGA.BLACK);
    buf.setPixel(cx - 2, y + 9, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 1, y + 9, EGA.BRIGHT_WHITE);
    buf.setPixel(cx - 2, y + 11, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 1, y + 11, EGA.BRIGHT_WHITE);
    // Body with horns
    buf.fillEllipse(cx - 1, cy + 7, 8, 7, EGA.BLACK);
    buf.fillEllipse(cx - 2, cy + 7, 7, 6, EGA.DARK_GRAY);
    buf.fillEllipse(cx, cy + 7, 6, 5, EGA.BLACK);
    buf.fillCircle(cx - 7, cy + 2, 2, EGA.BLACK);
    buf.fillCircle(cx + 5, cy + 2, 2, EGA.BLACK);
    // Small white pickguard + angled split-coil pickup + chrome knobs
    buf.fillEllipse(cx - 1, cy + 8, 3, 3, EGA.BRIGHT_WHITE);
    buf.fillRect(cx - 3, cy + 6, 2, 2, EGA.BLACK);
    buf.fillRect(cx + 1, cy + 9, 2, 2, EGA.BLACK);
    buf.setPixel(cx - 7, cy + 11, EGA.LIGHT_GRAY);
    buf.setPixel(cx - 6, cy + 13, EGA.LIGHT_GRAY);
  }
}

/**
 * Draw the Robbie Williams Joker card (also serves as the Old Maid!).
 * Flat festive colors, black outlines, zero noise dithering.
 */
function drawRobbieJoker(buf: EgaBuffer, x: number, y: number, w: number, h: number): void {
  // Flat magenta panel with crisp black frame + gold corner marks
  buf.fillRect(x + 4, y + 4, w - 8, h - 8, EGA.MAGENTA);
  buf.strokeRect(x + 3, y + 3, w - 6, h - 6, EGA.BLACK);
  buf.fillRect(x + 5, y + 5, 4, 1, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + 5, y + 5, 1, 4, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + w - 9, y + 5, 4, 1, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + w - 6, y + 5, 1, 4, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + 5, y + h - 6, 4, 1, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + 5, y + h - 9, 1, 4, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + w - 9, y + h - 6, 4, 1, EGA.BRIGHT_YELLOW);
  buf.fillRect(x + w - 6, y + h - 9, 1, 4, EGA.BRIGHT_YELLOW);

  const cx = x + (w >> 1);
  const cy = y + (h >> 1);

  // Jester/rockstar collar: flat red with white diamond harlequin pattern
  buf.fillRect(cx - 8, cy + 7, 16, 7, EGA.BRIGHT_RED);
  buf.strokeRect(cx - 8, cy + 7, 16, 7, EGA.BLACK);
  for (let i = -1; i <= 1; i++) {
    const dx = i * 5;
    buf.setPixel(cx + dx, cy + 9, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + dx - 1, cy + 10, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + dx + 1, cy + 10, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + dx, cy + 11, EGA.BRIGHT_WHITE);
  }
  buf.setPixel(cx - 7, cy + 8, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + 7, cy + 8, EGA.BRIGHT_YELLOW);

  // Robbie's head: flat skin, hard-edge shadow, black outline
  buf.fillEllipse(cx, cy - 1, 6, 7, EGA.BLACK);
  buf.fillEllipse(cx, cy - 1, 5, 6, EGA.BRIGHT_RED);
  buf.fillEllipse(cx + 2, cy, 3, 4, EGA.RED);
  // Cheeky spiky dark hair
  buf.fillRect(cx - 6, cy - 9, 12, 4, EGA.BLACK);
  buf.setPixel(cx - 4, cy - 10, EGA.BLACK);
  buf.setPixel(cx - 1, cy - 11, EGA.BLACK);
  buf.setPixel(cx + 2, cy - 10, EGA.BLACK);
  buf.setPixel(cx + 5, cy - 10, EGA.BLACK);
  // Mischievous raised eyebrows & eyes
  buf.hLine(cx - 4, cy - 4, 3, EGA.BLACK);
  buf.hLine(cx + 2, cy - 5, 3, EGA.BLACK);
  buf.setPixel(cx - 3, cy - 2, EGA.BLACK);
  buf.setPixel(cx + 3, cy - 2, EGA.BLACK);
  buf.setPixel(cx - 2, cy - 2, EGA.BRIGHT_WHITE);
  buf.setPixel(cx + 2, cy - 2, EGA.BRIGHT_WHITE);
  // Huge cheeky grin
  buf.hLine(cx - 3, cy + 2, 7, EGA.BRIGHT_WHITE);
  buf.hLine(cx - 2, cy + 3, 5, EGA.BRIGHT_WHITE);
  buf.setPixel(cx - 4, cy + 1, EGA.BLACK);
  buf.setPixel(cx + 4, cy + 1, EGA.BLACK);
  // Little handheld mic on right
  buf.fillCircle(cx + 8, cy + 3, 2, EGA.LIGHT_GRAY);
  buf.setPixel(cx + 7, cy + 2, EGA.BRIGHT_WHITE);
  buf.line(cx + 8, cy + 5, cx + 10, cy + 10, EGA.BLACK);

  drawText(buf, 'JOKER', cx, y + 5, { color: EGA.BRIGHT_YELLOW, align: 'center' });
  drawText(buf, 'ROBBIE', cx, y + h - 11, { color: EGA.BRIGHT_WHITE, align: 'center' });
}

/**
 * Court cards (J / Q / K) - big, bold royalty figures filling the frame,
 * with distinctly Queen-flavored monarchs:
 *   King = Freddie (crown, dark hair, mustache, ermine mantle)
 *   Queen = glam queen with magnificent big hair (hi Roger!)
 *   Jack = Brian (unmistakable wild curls, big smile)
 */
function drawCourtArtwork(
  buf: EgaBuffer,
  card: Card,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const red = isRedSuit(card.suit);
  const cx = x + (w >> 1);
  const ink: EgaColor = red ? EGA.RED : EGA.BLACK;
  const mantle: EgaColor = red ? EGA.RED : EGA.BLUE;
  // Court figure area: top at fy, 28 rows tall
  const fy = y + 12;

  // Double frame: suit ink outside, subtle accent inside
  buf.strokeRect(x + 4, fy - 1, w - 8, h - 17, ink);
  buf.strokeRect(x + 6, fy + 1, w - 12, h - 21, red ? EGA.BRIGHT_RED : EGA.DARK_GRAY);

  // Royal mantle / shoulders (white ermine collar at top)
  buf.fillRect(cx - 9, fy + 15, 19, 12, mantle);
  buf.strokeRect(cx - 9, fy + 15, 19, 12, EGA.BLACK);
  buf.fillRect(cx - 7, fy + 15, 15, 2, EGA.BRIGHT_WHITE);
  buf.setPixel(cx - 5, fy + 16, EGA.BLACK);
  buf.setPixel(cx - 1, fy + 16, EGA.BLACK);
  buf.setPixel(cx + 3, fy + 16, EGA.BLACK);
  buf.setPixel(cx + 6, fy + 16, EGA.BLACK);
  // Ermine dots down the mantle
  buf.setPixel(cx - 7, fy + 20, EGA.BRIGHT_WHITE);
  buf.setPixel(cx + 6, fy + 20, EGA.BRIGHT_WHITE);
  buf.setPixel(cx - 7, fy + 24, EGA.BRIGHT_WHITE);
  buf.setPixel(cx + 6, fy + 24, EGA.BRIGHT_WHITE);

  if (card.rank === 13) {
    // === KING: Freddie Mercury ===
    buf.fillEllipse(cx, fy + 9, 5, 5, EGA.BLACK);
    buf.fillEllipse(cx, fy + 9, 4, 4, EGA.BRIGHT_WHITE);
    // Dark hair at the sides
    buf.fillRect(cx - 4, fy + 7, 1, 2, EGA.BLACK);
    buf.fillRect(cx + 4, fy + 7, 1, 2, EGA.BLACK);
    // Bold 2px eyes + the mustache
    buf.setPixel(cx - 2, fy + 8, EGA.BLACK);
    buf.setPixel(cx - 2, fy + 9, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 8, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 9, EGA.BLACK);
    buf.hLine(cx - 3, fy + 11, 7, EGA.BLACK);
    buf.setPixel(cx - 4, fy + 11, EGA.BLACK);
    buf.setPixel(cx + 4, fy + 11, EGA.BLACK);
    // Gold crown: band + 3 points + red jewels
    buf.fillRect(cx - 6, fy + 2, 13, 3, EGA.BRIGHT_YELLOW);
    buf.hLine(cx - 6, fy + 4, 13, EGA.BROWN);
    buf.fillRect(cx - 6, fy, 2, 2, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx - 1, fy - 1, 2, 3, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx + 4, fy, 2, 2, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 4, fy + 3, EGA.BRIGHT_RED);
    buf.setPixel(cx + 4, fy + 3, EGA.BRIGHT_RED);
  } else if (card.rank === 12) {
    // === QUEEN: glam royal with magnificent hair ===
    buf.fillEllipse(cx, fy + 9, 6, 6, EGA.BLACK);
    buf.fillCircle(cx - 6, fy + 11, 2, EGA.BLACK);
    buf.fillCircle(cx + 6, fy + 11, 2, EGA.BLACK);
    buf.setPixel(cx - 6, fy + 5, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 6, fy + 5, EGA.BRIGHT_WHITE);
    buf.fillEllipse(cx, fy + 9, 4, 4, EGA.BRIGHT_WHITE);
    // Lashed eyes + red lips + beauty mark
    buf.setPixel(cx - 2, fy + 8, EGA.BLACK);
    buf.setPixel(cx - 2, fy + 9, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 8, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 9, EGA.BLACK);
    buf.setPixel(cx - 3, fy + 7, EGA.BLACK);
    buf.setPixel(cx + 3, fy + 7, EGA.BLACK);
    buf.hLine(cx - 1, fy + 11, 3, EGA.BRIGHT_RED);
    buf.setPixel(cx + 3, fy + 10, EGA.BLACK);
    // Golden tiara with a white diamond
    buf.fillRect(cx - 3, fy + 2, 7, 2, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 3, fy + 1, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx, fy, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx + 3, fy + 1, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx, fy + 2, EGA.BRIGHT_WHITE);
    // Golden earrings
    buf.setPixel(cx - 5, fy + 12, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx + 5, fy + 12, EGA.BRIGHT_YELLOW);
  } else {
    // === JACK: Brian May and the wild curls ===
    // Face first, then the curls sit right on top of it
    buf.fillEllipse(cx, fy + 9, 4, 4, EGA.BRIGHT_WHITE);
    buf.setPixel(cx - 2, fy + 8, EGA.BLACK);
    buf.setPixel(cx - 2, fy + 9, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 8, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 9, EGA.BLACK);
    // Big friendly smile
    buf.hLine(cx - 2, fy + 11, 5, EGA.BLACK);
    buf.setPixel(cx - 2, fy + 10, EGA.BLACK);
    buf.setPixel(cx + 2, fy + 10, EGA.BLACK);
    // The unmistakable curls
    buf.fillCircle(cx - 5, fy + 5, 2, EGA.BLACK);
    buf.fillCircle(cx + 5, fy + 5, 2, EGA.BLACK);
    buf.fillCircle(cx - 3, fy + 3, 2, EGA.BLACK);
    buf.fillCircle(cx + 3, fy + 3, 2, EGA.BLACK);
    buf.fillCircle(cx, fy + 2, 2, EGA.BLACK);
    buf.fillRect(cx - 5, fy + 4, 11, 2, EGA.BLACK);
  }

  // Suit badge in a white chest medallion (sits on the mantle)
  buf.fillRect(cx - 4, fy + 18, 9, 9, EGA.BRIGHT_WHITE);
  buf.strokeRect(cx - 4, fy + 18, 9, 9, ink);
  drawSuitPip(buf, card.suit, cx, fy + 22);
}

/**
 * Render one of the 9 iconic Queen Card Backs inside (x, y, w, h).
 * Original-Hoyle design language: flat color fields, bold black-outlined
 * silhouettes, hard-edge cel shading, and only small deliberate dither
 * bands - never noise.
 */
export function drawCardBack(
  buf: EgaBuffer,
  backId: CardBackId,
  x: number,
  y: number,
  w = CARD_W,
  h = CARD_H
): void {
  // White rounded-corner card border
  buf.fillRect(x + 1, y, w - 2, h, EGA.BRIGHT_WHITE);
  buf.fillRect(x, y + 1, w, h - 2, EGA.BRIGHT_WHITE);
  buf.hLine(x + 1, y, w - 2, EGA.BLACK);
  buf.hLine(x + 1, y + h - 1, w - 2, EGA.BLACK);
  buf.vLine(x, y + 1, h - 2, EGA.BLACK);
  buf.vLine(x + w - 1, y + 1, h - 2, EGA.BLACK);

  const ix = x + 3;
  const iy = y + 3;
  const iw = w - 6;
  const ih = h - 6;
  const cx = ix + (iw >> 1);
  const cy = iy + (ih >> 1);

  switch (backId) {
    case 0: {
      // 1. Queen Crest: gold crown + Q monogram + red roses on royal black
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.BRIGHT_YELLOW);
      buf.strokeRect(ix + 2, iy + 2, iw - 4, ih - 4, EGA.BROWN);
      const crowY = iy + Math.max(4, Math.floor(ih * 0.12));
      // Crown: 3 points, band, red jewels
      buf.fillRect(cx - 6, crowY + 4, 13, 3, EGA.BRIGHT_YELLOW);
      buf.hLine(cx - 6, crowY + 6, 13, EGA.BROWN);
      buf.fillRect(cx - 6, crowY + 1, 2, 3, EGA.BRIGHT_YELLOW);
      buf.fillRect(cx - 1, crowY, 2, 4, EGA.BRIGHT_YELLOW);
      buf.fillRect(cx + 4, crowY + 1, 2, 3, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx - 4, crowY + 5, EGA.BRIGHT_RED);
      buf.setPixel(cx, crowY + 5, EGA.BRIGHT_RED);
      buf.setPixel(cx + 4, crowY + 5, EGA.BRIGHT_RED);
      // Grand Q monogram
      drawText(buf, 'Q', cx, crowY + 10, {
        color: EGA.BRIGHT_WHITE,
        align: 'center',
        scale: 2,
        bold: true,
      });
      // Red roses flanking (from the real crest)
      const roseY = crowY + 17;
      for (const rx of [ix + 5, ix + iw - 6]) {
        buf.fillCircle(rx, roseY, 2, EGA.BRIGHT_RED);
        buf.setPixel(rx, roseY, EGA.RED);
        buf.setPixel(rx + 2, roseY + 1, EGA.GREEN);
        buf.setPixel(rx - 2, roseY + 1, EGA.GREEN);
      }
      // Gold sparkle studs at the bottom
      buf.setPixel(cx - 5, iy + ih - 5, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 5, iy + ih - 5, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx, iy + ih - 6, EGA.BRIGHT_YELLOW);
      break;
    }
    case 1: {
      // 2. Live Aid '85: Wembley twin towers, sun, and a clapping sea
      const horizon = iy + ih - 11;
      buf.fillRect(ix, iy, iw, horizon - iy, EGA.BLUE);
      // Small ordered-dither glow band at the horizon (deliberate, Sierra-style)
      buf.ditherRect(ix, horizon - 3, iw, 3, EGA.BLUE, EGA.BRIGHT_BLUE, 'hstripe');
      // Sun centered above the towers, with clean rays
      buf.fillCircle(cx, iy + 6, 3, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx - 6, iy + 3, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 6, iy + 3, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx - 5, iy + 9, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 5, iy + 9, EGA.BRIGHT_YELLOW);
      // Wembley twin towers flanking the sun
      const twY = iy + 12;
      for (const dx of [-8, 4]) {
        const tx = cx + dx;
        buf.fillRect(tx, twY, 4, horizon - twY, EGA.BRIGHT_WHITE);
        buf.strokeRect(tx, twY, 4, horizon - twY, EGA.BLACK);
        buf.fillRect(tx + 1, twY - 4, 1, 4, EGA.BLACK);
        buf.fillRect(tx + 2, twY - 4, 2, 2, EGA.BRIGHT_RED);
      }
      // Green field
      buf.fillRect(ix, horizon, iw, ih - (horizon - iy), EGA.GREEN);
      // Solid black crowd silhouette: bobbing heads + clapping hands
      buf.fillRect(ix, iy + ih - 7, iw, 7, EGA.BLACK);
      let alternate = false;
      for (let px = ix + 1; px < ix + iw - 1; px += 3) {
        buf.vLine(px, iy + ih - 9, 2, EGA.BLACK);
        if (alternate) buf.setPixel(px, iy + ih - 10, EGA.BLACK);
        buf.setPixel(px + 1, iy + ih - 10, EGA.BRIGHT_WHITE);
        alternate = !alternate;
      }
      break;
    }
    case 2: {
      // 3. Bohemian Rhapsody: the iconic four heads in a diamond
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.DARK_GRAY);
      const topY = iy + 10;
      const botY = iy + ih - 11;
      const lx = ix + 7;
      const rx = ix + iw - 8;
      // Diamond connectors
      buf.line(cx, topY, lx, cy, EGA.DARK_GRAY);
      buf.line(cx, topY, rx, cy, EGA.DARK_GRAY);
      buf.line(lx, cy, cx, botY, EGA.DARK_GRAY);
      buf.line(rx, cy, cx, botY, EGA.DARK_GRAY);
      // Four big heads with distinct hair: Brian (dark curls), Roger
      // (blond), John (brown), Freddie (dark + mustache)
      const heads: Array<[number, number, EgaColor, boolean]> = [
        [cx, topY, EGA.BLACK, false],
        [lx, cy, EGA.BRIGHT_YELLOW, false],
        [rx, cy, EGA.BROWN, false],
        [cx, botY, EGA.BLACK, true],
      ];
      for (const [hx, hy, hair, freddie] of heads) {
        // Dark-gray rim backing so even the black-haired heads pop off the
        // black background (like the dramatically lit BoRap video heads)
        buf.fillCircle(hx, hy, 5, EGA.DARK_GRAY);
        buf.fillCircle(hx, hy, 4, EGA.BRIGHT_WHITE);
        buf.hLine(hx - 3, hy - 3, 7, hair);
        buf.hLine(hx - 4, hy - 2, 9, hair);
        buf.hLine(hx - 4, hy - 1, 9, hair);
        buf.setPixel(hx - 4, hy, hair);
        buf.setPixel(hx + 4, hy, hair);
        buf.setPixel(hx - 2, hy + 1, EGA.BLACK);
        buf.setPixel(hx + 2, hy + 1, EGA.BLACK);
        buf.hLine(hx - 1, hy + 3, 3, EGA.BRIGHT_RED);
        if (freddie) {
          buf.hLine(hx - 1, hy + 2, 3, EGA.BLACK);
        }
      }
      // Brian's extra curls on top
      buf.setPixel(cx - 2, topY - 5, EGA.BLACK);
      buf.setPixel(cx + 2, topY - 5, EGA.BLACK);
      buf.setPixel(cx, topY - 6, EGA.BLACK);
      break;
    }
    case 3: {
      // 4. News of the World: Frank the giant robot grips the card edge
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      // Head: flat light gray, symmetric shading kept subtle + black outline
      buf.fillEllipse(cx, cy - 4, 10, 11, EGA.BLACK);
      buf.fillEllipse(cx, cy - 4, 9, 10, EGA.LIGHT_GRAY);
      buf.fillEllipse(cx, cy + 1, 9, 4, EGA.DARK_GRAY);
      // Side bolts (ears)
      buf.setPixel(cx - 10, cy - 4, EGA.DARK_GRAY);
      buf.setPixel(cx + 10, cy - 4, EGA.DARK_GRAY);
      // Heavy brow
      buf.hLine(cx - 8, cy - 9, 17, EGA.BLACK);
      // Glowing red eyes with yellow cores
      buf.fillRect(cx - 7, cy - 7, 4, 3, EGA.BRIGHT_RED);
      buf.fillRect(cx + 3, cy - 7, 4, 3, EGA.BRIGHT_RED);
      buf.setPixel(cx - 6, cy - 6, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 4, cy - 6, EGA.BRIGHT_YELLOW);
      // Nose + grim mouth
      buf.vLine(cx, cy - 4, 4, EGA.BLACK);
      buf.hLine(cx - 5, cy + 2, 11, EGA.BLACK);
      // Giant fingers curling over the bottom edge (Frank gripping the card!)
      const fh = 8;
      const fw = Math.max(4, Math.floor((iw - 8) / 4));
      buf.fillRect(ix + 1, iy + ih - 3, iw - 2, 3, EGA.BLACK);
      for (let i = 0; i < 4; i++) {
        const fx = ix + 2 + i * (fw + 2);
        buf.fillRect(fx, iy + ih - fh, fw, fh, EGA.LIGHT_GRAY);
        buf.fillRect(fx, iy + ih - fh, fw, 2, EGA.DARK_GRAY);
        buf.vLine(fx, iy + ih - fh + 2, fh - 2, EGA.BLACK);
        buf.vLine(fx + fw - 1, iy + ih - fh + 2, fh - 2, EGA.BLACK);
      }
      break;
    }
    case 4: {
      // 5. Wembley '86: Freddie in the yellow jacket, fist raised
      buf.fillRect(ix, iy, iw, ih, EGA.BLUE);
      // Flat concentric spotlight rings
      buf.fillCircle(cx, cy, 12, EGA.BRIGHT_BLUE);
      buf.fillCircle(cx, cy, 9, EGA.CYAN);
      buf.fillCircle(cx, cy, 6, EGA.BRIGHT_CYAN);
      // Raised arm (2px sleeve + cuff) + red-gloved fist
      buf.line(cx + 3, cy - 3, cx + 7, iy + 5, EGA.BRIGHT_YELLOW);
      buf.line(cx + 4, cy - 3, cx + 8, iy + 5, EGA.BROWN);
      buf.fillRect(cx + 6, iy + 2, 4, 4, EGA.BRIGHT_RED);
      buf.strokeRect(cx + 6, iy + 2, 4, 4, EGA.BLACK);
      // Head: black hair, white face, mustache
      buf.fillRect(cx - 3, cy - 12, 7, 3, EGA.BLACK);
      buf.fillRect(cx - 2, cy - 10, 5, 5, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 1, cy - 8, EGA.BLACK);
      buf.setPixel(cx + 1, cy - 8, EGA.BLACK);
      buf.hLine(cx - 1, cy - 6, 3, EGA.BLACK);
      // Yellow military jacket with brown stripes
      buf.fillRect(cx - 6, cy - 4, 13, 11, EGA.BRIGHT_YELLOW);
      buf.strokeRect(cx - 6, cy - 4, 13, 11, EGA.BLACK);
      buf.hLine(cx - 5, cy - 1, 11, EGA.BROWN);
      buf.hLine(cx - 5, cy + 3, 11, EGA.BROWN);
      // White trousers with red stripe
      const pTop = cy + 7;
      buf.fillRect(cx - 4, pTop, 9, ih - (pTop - iy), EGA.BRIGHT_WHITE);
      buf.vLine(cx - 4, pTop, ih - (pTop - iy), EGA.BRIGHT_RED);
      break;
    }
    case 5: {
      // 6. The Red Special: Brian's guitar with high-contrast maple neck,
      // fret dots, strings over the body, and white Burns Tri-Sonic pickups
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.BRIGHT_YELLOW);
      buf.strokeRect(ix + 2, iy + 2, iw - 4, ih - 4, EGA.BROWN);
      const redSpecial = [
        '.....DDDD......',
        '.....DWWD......',
        '.....DDDD......',
        '......BY.......',
        '......B........',
        '......BY.......',
        '......B........',
        '......BY.......',
        '..RR..B..RR....',
        '.RRRR.B.RRRR...',
        'RRRRR.B.RRRRR..',
        'RRRRRRBRRRRRR..',
        'RRRRBBBBBRRRR..',
        'RRRWBBWBBWRRR..',
        'RRRRBBBBBRRRR..',
        'RRRWBBWBBWRRR..',
        'RRRRBBBBBRRRR..',
        '.RRRWWWRRRRR...',
        '.RRRRRRRRRRR...',
        '..RRRRRRRRRR...',
        '....RRRRRR.....',
      ];
      blitGrid(buf, redSpecial, cx - 7, iy + ((ih - 21) >> 1));
      // Silver sixpence coin (bottom-left, clear of the guitar) + gold sparkle
      buf.fillCircle(ix + 5, iy + ih - 6, 3, EGA.DARK_GRAY);
      buf.fillCircle(ix + 5, iy + ih - 6, 2, EGA.LIGHT_GRAY);
      buf.setPixel(ix + 4, iy + ih - 7, EGA.BRIGHT_WHITE);
      buf.setPixel(ix + iw - 5, iy + ih - 7, EGA.BRIGHT_YELLOW);
      buf.setPixel(ix + iw - 6, iy + ih - 8, EGA.BRIGHT_YELLOW);
      buf.setPixel(ix + iw - 4, iy + ih - 8, EGA.BRIGHT_YELLOW);
      buf.setPixel(ix + iw - 5, iy + ih - 9, EGA.BRIGHT_YELLOW);
      break;
    }
    case 6: {
      // 7. I Want to Break Free: flat pink wall, checkerboard floor, vacuum
      const horizon = iy + Math.floor(ih * 0.55);
      buf.fillRect(ix, iy, iw, horizon - iy, EGA.MAGENTA);
      buf.hLine(ix, horizon - 1, iw, EGA.BRIGHT_MAGENTA);
      // Black & white checkered kitchen floor (big calm checks)
      const cell = 5;
      for (let py = horizon; py < iy + ih; py++) {
        for (let px = ix; px < ix + iw; px++) {
          const cu = Math.floor((px - ix) / cell);
          const cv = Math.floor((py - horizon) / cell);
          buf.setPixel(px, py, (cu + cv) % 2 === 0 ? EGA.BLACK : EGA.BRIGHT_WHITE);
        }
      }
      // Baseboard transition between wall and floor
      buf.hLine(ix, horizon, iw, EGA.BLACK);
      // The vacuum cleaner: upright, bold, black-outlined
      buf.line(cx + 4, iy + 3, cx + 1, horizon - 14, EGA.LIGHT_GRAY);
      buf.line(cx + 5, iy + 4, cx + 2, horizon - 13, EGA.DARK_GRAY);
      buf.setPixel(cx + 4, iy + 2, EGA.BRIGHT_YELLOW);
      buf.fillRect(cx - 2, horizon - 15, 8, 13, EGA.BRIGHT_RED);
      buf.strokeRect(cx - 2, horizon - 15, 8, 13, EGA.BLACK);
      buf.fillRect(cx, horizon - 11, 4, 2, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 1, horizon - 15, EGA.BRIGHT_WHITE);
      // Hose curving down to the floor head
      buf.line(cx - 2, horizon - 6, cx - 4, horizon - 2, EGA.LIGHT_GRAY);
      // Floor head + wheels
      buf.fillRect(cx - 5, horizon - 2, 14, 3, EGA.LIGHT_GRAY);
      buf.strokeRect(cx - 5, horizon - 2, 14, 3, EGA.BLACK);
      buf.fillRect(cx - 4, horizon + 1, 2, 2, EGA.BLACK);
      buf.fillRect(cx + 5, horizon + 1, 2, 2, EGA.BLACK);
      break;
    }
    case 7: {
      // 8. The Miracle: one surreal merged face with four eyes
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.BRIGHT_YELLOW);
      const fy = iy + (ih >> 1);
      // Big white face
      buf.fillEllipse(cx, fy + 2, 9, 11, EGA.BRIGHT_WHITE);
      // Solid black hair canopy with a wavy scalloped edge
      buf.fillEllipse(cx, fy - 7, 10, 6, EGA.BLACK);
      for (let dx = -9; dx <= 9; dx += 3) {
        buf.setPixel(cx + dx, fy - 1, EGA.BLACK);
        buf.setPixel(cx + dx - 1, fy - 2, EGA.BLACK);
      }
      // FOUR eyes in a row (one between each pair of bandmates!)
      const eyeY = fy + 1;
      for (const dx of [-6, -2, 2, 6]) {
        buf.setPixel(cx + dx, eyeY, EGA.BLACK);
        buf.setPixel(cx + dx, eyeY - 1, EGA.BLACK);
      }
      // Nose, mustache, big red smile with upturned corners
      buf.setPixel(cx, fy + 4, EGA.BLACK);
      buf.setPixel(cx, fy + 5, EGA.BLACK);
      buf.hLine(cx - 2, fy + 7, 5, EGA.BLACK);
      buf.setPixel(cx - 3, fy + 7, EGA.BLACK);
      buf.setPixel(cx + 3, fy + 7, EGA.BLACK);
      buf.hLine(cx - 3, fy + 9, 7, EGA.BRIGHT_RED);
      buf.setPixel(cx - 3, fy + 8, EGA.BRIGHT_RED);
      buf.setPixel(cx + 3, fy + 8, EGA.BRIGHT_RED);
      break;
    }
    case 8: {
      // 9. Freddie's harlequin bodysuit: crisp true-diamond checkerboard
      const cell = 8;
      for (let py = 0; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          const u = Math.floor((px + py) / cell);
          const v = Math.floor((px - py + 200) / cell);
          buf.setPixel(ix + px, iy + py, (u + v) % 2 === 0 ? EGA.BLACK : EGA.BRIGHT_WHITE);
        }
      }
      buf.strokeRect(ix, iy, iw, ih, EGA.BRIGHT_YELLOW);
      // Single red diamond focal point, gold-trimmed
      const r = 5;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const d = Math.abs(dx) + Math.abs(dy);
          if (d <= r) buf.setPixel(cx + dx, cy + dy, d === r ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_RED);
        }
      }
      break;
    }
  }
}

/**
 * Draw a full playing card (face-up or face-down) at (x, y).
 */
export function drawCard(
  buf: EgaBuffer,
  card: Card,
  x: number,
  y: number,
  backId: CardBackId,
  opts: {
    selected?: boolean;
    highlight?: boolean;
    w?: number;
    h?: number;
    faceUpOverride?: boolean;
  } = {}
): void {
  const w = opts.w ?? CARD_W;
  const h = opts.h ?? CARD_H;
  const faceUp = opts.faceUpOverride ?? card.faceUp ?? true;

  // Drop shadow on green felt
  buf.fillRect(x + 2, y + 2, w - 1, h - 1, EGA.BLACK);

  if (!faceUp) {
    drawCardBack(buf, backId, x, y, w, h);
    if (opts.highlight) {
      buf.strokeRect(x - 1, y - 1, w + 2, h + 2, EGA.BRIGHT_YELLOW);
    }
    return;
  }

  // White card face with crisp black rounded outline
  buf.fillRect(x + 1, y, w - 2, h, EGA.BRIGHT_WHITE);
  buf.fillRect(x, y + 1, w, h - 2, EGA.BRIGHT_WHITE);
  const borderCol = opts.selected
    ? EGA.BRIGHT_YELLOW
    : opts.highlight
      ? EGA.BRIGHT_CYAN
      : EGA.BLACK;
  buf.hLine(x + 1, y, w - 2, borderCol);
  buf.hLine(x + 1, y + h - 1, w - 2, borderCol);
  buf.vLine(x, y + 1, h - 2, borderCol);
  buf.vLine(x + w - 1, y + 1, h - 2, borderCol);
  if (opts.selected) {
    buf.strokeRect(x + 1, y + 1, w - 2, h - 2, EGA.BRIGHT_YELLOW);
  }

  if (card.isJoker || card.rank === 0) {
    drawRobbieJoker(buf, x, y, w, h);
    return;
  }

  const label = rankLabel(card.rank);
  const ink: EgaColor = isRedSuit(card.suit) ? EGA.RED : EGA.BLACK;

  // Top-left rank + top-right suit pip
  drawText(buf, label, x + 3, y + 3, { color: ink });
  drawSuitPip(buf, card.suit, x + w - 7, y + 7);

  // Centerpiece
  if (card.rank === 1) {
    drawAceArtwork(buf, card.suit, x, y, w, h);
  } else if (card.rank >= 11) {
    drawCourtArtwork(buf, card, x, y, w, h);
  } else {
    // Traditional pip layouts, 2 through 10
    const cx = x + (w >> 1);
    const cy = y + (h >> 1) + 2;
    const pip = (suit: Suit, px: number, py: number) => drawSuitPip(buf, suit, px, py);
    // Large detailed icons for the roomy low cards
    if (card.rank === 2) {
      drawSuitIcon(buf, card.suit, cx, cy - 9);
      drawSuitIcon(buf, card.suit, cx, cy + 9);
    } else if (card.rank === 3) {
      drawSuitIcon(buf, card.suit, cx, cy - 10);
      drawSuitIcon(buf, card.suit, cx, cy);
      drawSuitIcon(buf, card.suit, cx, cy + 10);
    } else if (card.rank === 4) {
      drawSuitIcon(buf, card.suit, cx - 7, cy - 8);
      drawSuitIcon(buf, card.suit, cx + 7, cy - 8);
      drawSuitIcon(buf, card.suit, cx - 7, cy + 8);
      drawSuitIcon(buf, card.suit, cx + 7, cy + 8);
    } else if (card.rank === 5) {
      drawSuitIcon(buf, card.suit, cx - 7, cy - 8);
      drawSuitIcon(buf, card.suit, cx + 7, cy - 8);
      drawSuitIcon(buf, card.suit, cx, cy);
      drawSuitIcon(buf, card.suit, cx - 7, cy + 8);
      drawSuitIcon(buf, card.suit, cx + 7, cy + 8);
    } else {
      // Compact pips in classic two-column arrangements for 6..10
      const L = cx - 8;
      const R = cx + 8;
      const rows3 = [cy - 11, cy, cy + 11];
      const rows4 = [cy - 11, cy - 4, cy + 4, cy + 11];
      if (card.rank === 6) {
        for (const ry of rows3) {
          pip(card.suit, L, ry);
          pip(card.suit, R, ry);
        }
      } else if (card.rank === 7) {
        for (const ry of rows3) {
          pip(card.suit, L, ry);
          pip(card.suit, R, ry);
        }
        pip(card.suit, cx, cy - 6);
      } else if (card.rank === 8) {
        for (const ry of rows3) {
          pip(card.suit, L, ry);
          pip(card.suit, R, ry);
        }
        pip(card.suit, cx, cy - 6);
        pip(card.suit, cx, cy + 6);
      } else if (card.rank === 9) {
        for (const ry of rows4) {
          pip(card.suit, L, ry);
          pip(card.suit, R, ry);
        }
        pip(card.suit, cx, cy);
      } else {
        for (const ry of rows4) {
          pip(card.suit, L, ry);
          pip(card.suit, R, ry);
        }
        pip(card.suit, cx, cy - 8);
        pip(card.suit, cx, cy + 8);
      }
    }
  }
}

/**
 * Draw an empty card slot outline (e.g. Klondike foundations or draw pile).
 */
export function drawEmptySlot(
  buf: EgaBuffer,
  x: number,
  y: number,
  label?: string,
  suit?: Suit,
  w = CARD_W,
  h = CARD_H
): void {
  buf.fillRect(x + 1, y + 1, w - 2, h - 2, EGA.GREEN);
  buf.strokeRect(x, y, w, h, EGA.BRIGHT_GREEN);
  buf.strokeRect(x + 1, y + 1, w - 2, h - 2, EGA.BLACK);
  if (suit) {
    drawSuitPip(buf, suit, x + (w >> 1), y + (h >> 1));
  } else if (label) {
    drawText(buf, label, x + (w >> 1), y + (h >> 1) - 3, {
      color: EGA.BRIGHT_GREEN,
      align: 'center',
    });
  }
}
