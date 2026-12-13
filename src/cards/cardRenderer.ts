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
  // Roger's snare drum: a wide V of drumsticks over a white head, chrome
  // rim, solid red shell with yellow lug dots, and splayed legs — one
  // strong silhouette instead of the old hard-to-read stripe stack.
  drums: [
    'B.......B',
    '.B.....B.',
    '..B...B..',
    '..WWWWW..',
    '.WWWWWWW.',
    '.KKKKKKK.',
    '.RRYRYRR.',
    '.RRRRRRR.',
    '..K...K..',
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
    'B.....B',
    '.B...B.',
    '..WWW..',
    '.WWWWW.',
    '.RRRRR.',
    '.RYRYR.',
    '..K.K..',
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
 * Ace centerpiece artwork — each suit's instrument drawn BIG and dead-center
 * so the symbol is instantly readable at a glance (classic late-80s Sierra
 * quality): strong silhouettes, black keylines, hard-edge cel shading.
 */
function drawAceArtwork(buf: EgaBuffer, suit: Suit, x: number, y: number, w: number, h: number): void {
  const cx = x + (w >> 1);

  // Decorative gold-tipped frame inside the Ace
  const frameCol = isRedSuit(suit) ? EGA.RED : EGA.BLACK;
  buf.strokeRect(x + 5, y + 12, w - 10, h - 18, frameCol);
  buf.setPixel(x + 5, y + 12, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + w - 6, y + 12, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + 5, y + h - 7, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + w - 6, y + h - 7, EGA.BRIGHT_YELLOW);

  // Art window strictly inside the frame (25 usable rows)
  const fy = y + 13;

  if (suit === 'guitars') {
    // === ACE OF GUITARS: Brian's Red Special, slung diagonal like the pip ===
    // (a diagonal neck + small body is the instantly-recognizable guitar pose)
    const fx = x + 7;
    // Headstock up top-right: black with white tuner buttons
    buf.fillRect(fx + 15, fy, 4, 5, EGA.BLACK);
    buf.setPixel(fx + 16, fy + 1, EGA.BRIGHT_WHITE);
    buf.setPixel(fx + 17, fy + 3, EGA.BRIGHT_WHITE);
    // Neck: 3px brown diagonal with black bass edge, yellow fret dots
    buf.line(fx + 15, fy + 5, fx + 9, fy + 13, EGA.BROWN);
    buf.line(fx + 16, fy + 5, fx + 10, fy + 13, EGA.BROWN);
    buf.line(fx + 17, fy + 5, fx + 11, fy + 13, EGA.BLACK);
    buf.setPixel(fx + 13, fy + 7, EGA.BRIGHT_YELLOW);
    buf.setPixel(fx + 11, fy + 10, EGA.BRIGHT_YELLOW);
    // Silver string running down the neck
    buf.line(fx + 16, fy + 6, fx + 10, fy + 13, EGA.LIGHT_GRAY);
    // Double-cutaway horns flanking where the neck joins
    buf.fillCircle(fx + 1, fy + 14, 2, EGA.BLACK);
    buf.fillCircle(fx + 10, fy + 13, 2, EGA.BLACK);
    // Body: black keyline, bright-red face, red cel shadow
    buf.fillEllipse(fx + 6, fy + 18, 6, 5, EGA.BLACK);
    buf.fillEllipse(fx + 5, fy + 18, 5, 4, EGA.BRIGHT_RED);
    buf.fillEllipse(fx + 8, fy + 19, 3, 3, EGA.RED);
    // White Burns Tri-Sonic pickups along the neck line + bridge
    buf.fillRect(fx + 4, fy + 16, 2, 2, EGA.BRIGHT_WHITE);
    buf.fillRect(fx + 7, fy + 18, 2, 2, EGA.BRIGHT_WHITE);
    buf.fillRect(fx + 3, fy + 21, 2, 1, EGA.BRIGHT_WHITE);
  } else if (suit === 'drums') {
    // === ACE OF DRUMS: Roger's Ludwig snare, unmistakable ===
    // V drumsticks (brown, round tips) raised over the head
    buf.fillRect(x + 7, fy, 2, 2, EGA.BROWN);
    buf.fillRect(x + 24, fy, 2, 2, EGA.BROWN);
    buf.line(x + 8, fy + 2, cx - 2, fy + 6, EGA.BROWN);
    buf.line(x + 25, fy + 2, cx + 2, fy + 6, EGA.BROWN);
    // White head: black-rimmed ellipse seen from slightly above
    buf.fillEllipse(cx, fy + 9, 8, 3, EGA.BLACK);
    buf.fillEllipse(cx, fy + 9, 7, 2, EGA.BRIGHT_WHITE);
    // Solid red shell with black keyline + darker cel shadow right
    buf.fillRect(cx - 8, fy + 12, 17, 9, EGA.BLACK);
    buf.fillRect(cx - 7, fy + 12, 15, 8, EGA.BRIGHT_RED);
    buf.fillRect(cx + 3, fy + 12, 5, 8, EGA.RED);
    // Yellow tension lugs down both sides
    for (const ly of [13, 16, 19]) {
      buf.fillRect(cx - 6, fy + ly, 2, 1, EGA.BRIGHT_YELLOW);
      buf.fillRect(cx + 5, fy + ly, 2, 1, EGA.BRIGHT_YELLOW);
    }
    // Splayed legs with little feet
    buf.line(cx - 6, fy + 21, cx - 8, fy + 24, EGA.BLACK);
    buf.line(cx + 6, fy + 21, cx + 8, fy + 24, EGA.BLACK);
    buf.setPixel(cx - 9, fy + 24, EGA.BLACK);
    buf.setPixel(cx + 9, fy + 24, EGA.BLACK);
  } else if (suit === 'microphones') {
    // === ACE OF MICS: Freddie's silver ball mic under a gold crown ===
    // Little gold crown (king of Queen!) resting on top of the ball
    buf.fillRect(cx - 3, fy + 2, 7, 2, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx - 3, fy, 1, 2, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx, fy - 1 + 1, 1, 2, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx + 3, fy, 1, 2, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx, fy + 2, EGA.RED);
    // Cel-shaded silver ball with black grille crosshatch
    buf.fillCircle(cx, fy + 9, 6, EGA.BLACK);
    buf.fillCircle(cx, fy + 9, 5, EGA.LIGHT_GRAY);
    buf.fillCircle(cx - 2, fy + 7, 2, EGA.BRIGHT_WHITE);
    buf.fillCircle(cx + 2, fy + 11, 3, EGA.DARK_GRAY);
    buf.hLine(cx - 4, fy + 8, 9, EGA.BLACK);
    buf.hLine(cx - 4, fy + 11, 9, EGA.BLACK);
    buf.vLine(cx, fy + 5, 9, EGA.BLACK);
    // Connector + slim stand pole
    buf.fillRect(cx - 1, fy + 15, 3, 2, EGA.BLACK);
    buf.vLine(cx - 1, fy + 17, 6, EGA.LIGHT_GRAY);
    buf.vLine(cx, fy + 17, 6, EGA.DARK_GRAY);
    // Round base
    buf.fillRect(cx - 4, fy + 23, 9, 1, EGA.DARK_GRAY);
    buf.fillRect(cx - 4, fy + 24, 9, 1, EGA.BLACK);
  } else {
    // === ACE OF BASS: John Deacon's Fender Precision ===
    // 4-in-line headstock (black, four white tuners = four strings!)
    buf.fillRect(cx - 4, fy, 9, 5, EGA.BLACK);
    buf.setPixel(cx - 3, fy + 1, EGA.BRIGHT_WHITE);
    buf.setPixel(cx - 1, fy + 1, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 1, fy + 1, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 3, fy + 1, EGA.BRIGHT_WHITE);
    // Long scale neck (basses are looong): fretboard + fret dots
    buf.vLine(cx - 1, fy + 5, 9, EGA.BROWN);
    buf.vLine(cx, fy + 5, 9, EGA.BLACK);
    buf.setPixel(cx - 1, fy + 8, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 1, fy + 12, EGA.BRIGHT_YELLOW);
    // Body: black keyline, dark-gray sunburst face, black lower shadow
    buf.fillCircle(cx - 6, fy + 15, 2, EGA.BLACK); // horn
    buf.fillCircle(cx + 6, fy + 15, 2, EGA.BLACK);
    buf.fillEllipse(cx, fy + 19, 8, 6, EGA.BLACK);
    buf.fillEllipse(cx - 1, fy + 19, 7, 5, EGA.DARK_GRAY);
    buf.fillEllipse(cx + 3, fy + 20, 4, 3, EGA.BLACK);
    // The P-bass signature: big WHITE pickguard
    buf.fillEllipse(cx - 1, fy + 19, 4, 4, EGA.BRIGHT_WHITE);
    // Split-coil pickup (two offset black blocks) + chrome knobs
    buf.fillRect(cx - 3, fy + 17, 2, 2, EGA.BLACK);
    buf.fillRect(cx + 1, fy + 19, 2, 2, EGA.BLACK);
    buf.setPixel(cx - 6, fy + 22, EGA.LIGHT_GRAY);
    buf.setPixel(cx - 5, fy + 23, EGA.LIGHT_GRAY);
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
      // 5. Wembley '86: THE pose - arched back mid-song, head thrown to
      // the sky, half-mic raised in the fist, wide power stance. Yellow
      // military jacket, white trousers with red side stripes, framed by
      // concentric spotlight rings above the white stage lip and a black
      // sea of 72,000 fans.
      buf.fillRect(ix, iy, iw, ih, EGA.BLUE);
      buf.fillCircle(cx, cy - 3, 12, EGA.BRIGHT_BLUE);
      buf.fillCircle(cx, cy - 3, 9, EGA.CYAN);
      buf.fillCircle(cx, cy - 3, 6, EGA.BRIGHT_CYAN);
      // White stage lip + the crowd sea below it: bobbing heads, flashes
      buf.hLine(ix, iy + 32, iw, EGA.BRIGHT_WHITE);
      buf.fillRect(ix, iy + 35, iw, 5, EGA.BLACK);
      for (let px = ix + 1; px < ix + iw - 1; px += 3) {
        buf.setPixel(px, iy + 34, EGA.BRIGHT_WHITE); // heads
        if ((px - ix) % 6 === 1) buf.setPixel(px, iy + 33, EGA.BRIGHT_WHITE); // hands
      }
      buf.setPixel(ix + 4, iy + 37, EGA.BRIGHT_WHITE); // camera flash
      buf.setPixel(ix + iw - 6, iy + 36, EGA.BRIGHT_WHITE);

      const fy = iy + 2;
      // --- Head thrown back at the top-right: chin thrust skyward as the
      // topmost white pixels, the mustache under it, the eye lower still,
      // and dark hair hanging down the back of the head ---
      buf.setPixel(cx + 3, fy, EGA.BLACK);
      buf.hLine(cx + 4, fy, 3, EGA.BRIGHT_WHITE); // chin - topmost
      buf.hLine(cx + 7, fy, 2, EGA.BLACK); // hair
      buf.setPixel(cx + 3, fy + 1, EGA.BLACK);
      buf.hLine(cx + 4, fy + 1, 3, EGA.BRIGHT_WHITE); // mouth / face
      buf.hLine(cx + 7, fy + 1, 2, EGA.BLACK);
      buf.setPixel(cx + 3, fy + 2, EGA.BLACK);
      buf.hLine(cx + 4, fy + 2, 2, EGA.BLACK); // the mustache
      buf.setPixel(cx + 6, fy + 2, EGA.BRIGHT_WHITE);
      buf.hLine(cx + 7, fy + 2, 2, EGA.BLACK);
      // Jaw underside jutting up-left, hair hanging down the back
      buf.setPixel(cx + 2, fy + 3, EGA.BLACK);
      buf.hLine(cx + 3, fy + 3, 2, EGA.BRIGHT_WHITE);
      buf.hLine(cx + 5, fy + 3, 4, EGA.BLACK);
      // Standing military collar (brown-piped)
      buf.setPixel(cx + 3, fy + 4, EGA.BROWN);
      buf.hLine(cx + 4, fy + 4, 3, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 7, fy + 4, EGA.BROWN);
      // --- The mic arm: elbow tucked at the ribs, outlined forearm
      // rising diagonally to the fist just below face height, mic ball
      // standing on the knuckles, cable swinging down ---
      buf.fillRect(cx - 12, fy + 3, 2, 2, EGA.BLACK); // mic ball
      buf.fillRect(cx - 13, fy + 5, 5, 3, EGA.BLACK); // fist outline
      buf.fillRect(cx - 12, fy + 5, 3, 2, EGA.BRIGHT_WHITE); // fist
      buf.line(cx - 6, fy + 8, cx - 10, fy + 5, EGA.BLACK); // forearm top
      buf.line(cx - 6, fy + 9, cx - 10, fy + 6, EGA.BRIGHT_YELLOW); // fill
      buf.line(cx - 6, fy + 10, cx - 10, fy + 7, EGA.BRIGHT_YELLOW); // fill
      buf.line(cx - 6, fy + 11, cx - 10, fy + 8, EGA.BLACK); // forearm under
      // Mic cable swinging down across the spotlight
      buf.setPixel(cx - 11, fy + 9, EGA.DARK_GRAY);
      buf.setPixel(cx - 12, fy + 10, EGA.DARK_GRAY);
      buf.setPixel(cx - 13, fy + 11, EGA.DARK_GRAY);
      buf.setPixel(cx - 13, fy + 12, EGA.DARK_GRAY);
      // Far arm trailing behind the back
      buf.setPixel(cx + 4, fy + 6, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 5, fy + 7, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 4, fy + 8, EGA.BRIGHT_YELLOW);
      // --- The backbend torso as a leaning WEDGE BAR: narrow at the
      // shoulders (top-right), bowing out to the chest apex (far left,
      // where the fist lives), then tapering back right to the hips ---
      const jacketRows: Array<[number, number, number, number, number]> = [
        [fy + 5, cx - 2, cx - 1, cx + 2, cx + 3], // shoulders (back-right)
        [fy + 6, cx - 4, cx - 3, cx + 2, cx + 3], // chest bowing out
        [fy + 7, cx - 6, cx - 5, cx + 2, cx + 3],
        [fy + 8, cx - 7, cx - 6, cx + 2, cx + 3], // chest apex (max lean)
        [fy + 9, cx - 7, cx - 6, cx + 2, cx + 3], // chest apex
        [fy + 10, cx - 7, cx - 6, cx + 2, cx + 3], // apex holds - deep bow
        [fy + 11, cx - 5, cx - 4, cx + 2, cx + 3], // waist swings right
        [fy + 12, cx - 2, cx - 1, cx + 2, cx + 3], // hem over the hip
      ];
      for (const [ry, lk, ya, yb, rk] of jacketRows) {
        buf.setPixel(lk, ry, EGA.BLACK);
        buf.hLine(ya, ry, yb - ya + 1, EGA.BRIGHT_YELLOW);
        buf.setPixel(rk, ry, EGA.BLACK);
      }
      // Military strap rows across the crescent
      buf.hLine(cx - 5, fy + 8, 8, EGA.BROWN); // chest strap
      buf.hLine(cx - 5, fy + 10, 8, EGA.BROWN); // waist strap
      // White trousers at the hips, under the cropped hem
      buf.setPixel(cx - 2, fy + 13, EGA.BLACK);
      buf.hLine(cx - 1, fy + 13, 4, EGA.BRIGHT_WHITE);
      buf.setPixel(cx + 3, fy + 13, EGA.BLACK);
      // --- Wide power stance: the front (left) leg lunges out to its
      // plant while the back leg stays under the hips - red side stripe
      // down each white trouser leg ---
      const legRun = (x: number, y: number, dir: 1 | -1) => {
        if (dir === 1) {
          buf.setPixel(x, y, EGA.BRIGHT_RED);
          buf.setPixel(x + 1, y, EGA.BRIGHT_WHITE);
          buf.setPixel(x + 2, y, EGA.BRIGHT_WHITE);
          buf.setPixel(x + 3, y, EGA.BRIGHT_WHITE);
        } else {
          buf.setPixel(x, y, EGA.BRIGHT_WHITE);
          buf.setPixel(x + 1, y, EGA.BRIGHT_WHITE);
          buf.setPixel(x + 2, y, EGA.BRIGHT_WHITE);
          buf.setPixel(x + 3, y, EGA.BRIGHT_RED);
        }
      };
      const frontLeg: Array<[number, number]> = [
        [fy + 14, cx - 7],
        [fy + 15, cx - 7],
        [fy + 16, cx - 8],
        [fy + 17, cx - 8],
        [fy + 18, cx - 8],
        [fy + 19, cx - 8],
        [fy + 20, cx - 9],
        [fy + 21, cx - 9],
        [fy + 22, cx - 9],
        [fy + 23, cx - 9],
        [fy + 24, cx - 10],
        [fy + 25, cx - 10],
        [fy + 26, cx - 10],
        [fy + 27, cx - 10],
      ];
      for (const [ry, ox] of frontLeg) legRun(ox, ry, 1);
      const backLeg: Array<[number, number]> = [
        [fy + 14, cx - 1],
        [fy + 15, cx - 1],
        [fy + 16, cx - 1],
        [fy + 17, cx - 1],
        [fy + 18, cx - 1],
        [fy + 19, cx - 1],
        [fy + 20, cx],
        [fy + 21, cx],
        [fy + 22, cx],
        [fy + 23, cx],
        [fy + 24, cx],
        [fy + 25, cx],
        [fy + 26, cx],
      ];
      for (const [ry, bx] of backLeg) legRun(bx, ry, -1);
      // White sneakers with black soles; the back heel is lifted on the toe
      buf.setPixel(cx - 12, fy + 28, EGA.BLACK);
      buf.hLine(cx - 11, fy + 28, 4, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 7, fy + 28, EGA.BLACK);
      buf.hLine(cx - 12, fy + 29, 6, EGA.BLACK); // flat sole
      buf.setPixel(cx - 1, fy + 27, EGA.BLACK);
      buf.hLine(cx, fy + 27, 4, EGA.BRIGHT_WHITE);
      buf.setPixel(cx + 4, fy + 27, EGA.BLACK);
      buf.hLine(cx, fy + 28, 3, EGA.BLACK); // toe sole only - heel up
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
      // 8. Fat Bottom Girls: the single-cover cyclist seen from behind -
      // bare lower back at the top, pink bikini briefs sitting over her
      // hips and upper thighs, black bicycle saddle tucked underneath,
      // narrow edge-on rear wheel/frame between her legs, and offset
      // striped white socks, dark shoes, and pedals showing her pedaling.
      buf.fillRect(ix, iy, iw, ih, EGA.BRIGHT_WHITE);
      // Subtle floor band along the bottom edge
      buf.fillRect(ix, iy + ih - 2, iw, 2, EGA.LIGHT_GRAY);
      // --- Narrow bicycle frame & edge-on rear wheel (behind legs/saddle) ---
      // Chrome seat stays hugging the wheel (total width 5px: cx-2 .. cx+2)
      buf.vLine(cx - 2, iy + 19, 16, EGA.LIGHT_GRAY);
      buf.vLine(cx + 2, iy + 19, 16, EGA.LIGHT_GRAY);
      // Narrow vertical black rear tire running down to the bottom edge
      buf.vLine(cx - 1, iy + 21, ih - 21, EGA.DARK_GRAY);
      buf.vLine(cx, iy + 21, ih - 21, EGA.BLACK);
      buf.vLine(cx + 1, iy + 21, ih - 21, EGA.BLACK);
      // Rear axle / bottom-bracket hub detail
      buf.fillRect(cx - 2, iy + 34, 5, 2, EGA.DARK_GRAY);
      buf.setPixel(cx, iy + 34, EGA.LIGHT_GRAY);
      // Offset crank arms angling from hub to each pedal (left lower, right higher)
      buf.line(cx - 2, iy + 35, cx - 5, iy + 37, EGA.BLACK);
      buf.line(cx + 2, iy + 35, cx + 5, iy + 33, EGA.BLACK);
      // --- Bare lower back above the bikini (iy + 0 .. iy + 7) ---
      const backHalfWidths = [5, 6, 7, 8, 8, 9, 9, 9];
      for (let row = 0; row < backHalfWidths.length; row++) {
        const by = iy + row;
        const hw = backHalfWidths[row];
        buf.hLine(cx - hw - 1, by, hw * 2 + 3, EGA.BLACK);
        buf.hLine(cx - hw, by, hw * 2 + 1, EGA.BRIGHT_RED);
        buf.hLine(cx - hw, by, 2, EGA.RED); // left cel shade
        buf.setPixel(cx + hw, by, EGA.RED); // right edge shade
        if (row >= 4) {
          // Subtle lower-back spine / upper cleft dimple
          buf.setPixel(cx, by, row === 7 ? EGA.BLACK : EGA.RED);
        }
      }
      // --- Legs (drawn from iy + 9 underneath the bikini so there is no gap) ---
      // Left leg extends lower (downstroke); right leg is raised 4px (upstroke)
      const leftSockTop = iy + 29;
      const rightSockTop = iy + 25;

      const drawLegRow = (ly: number, o: number, i: number) => {
        buf.hLine(cx + o - 1, ly, i - o + 3, EGA.BLACK);
        buf.hLine(cx + o, ly, i - o + 1, EGA.BRIGHT_RED);
        buf.setPixel(cx + o, ly, EGA.RED); // cel shade
        if (i - o + 1 >= 4) buf.setPixel(cx + i, ly, EGA.BRIGHT_WHITE); // highlight
      };
      // Left leg (iy + 9 .. leftSockTop - 1)
      for (let ly = iy + 9; ly < leftSockTop; ly++) {
        const dy = ly - iy;
        let lo = -9, hi = -4; // upper thigh tucked seamlessly under bikini
        if (dy >= 15) { lo = -8; hi = -4; } // mid thigh
        if (dy >= 19) { lo = -8; hi = -5; } // knee
        if (dy >= 22) { lo = -8; hi = -5; } // upper calf
        if (dy >= 26) { lo = -9; hi = -6; } // lower calf / ankle into sock
        drawLegRow(ly, lo, hi);
      }
      // Right leg (iy + 9 .. rightSockTop - 1, raised 4px higher)
      for (let ly = iy + 9; ly < rightSockTop; ly++) {
        const dy = ly - iy;
        let lo = 4, hi = 9; // upper thigh tucked seamlessly under bikini
        if (dy >= 15) { lo = 4; hi = 8; } // mid thigh
        if (dy >= 19) { lo = 5; hi = 8; } // knee
        if (dy >= 22) { lo = 6; hi = 9; } // calf into raised right sock
        drawLegRow(ly, lo, hi);
      }
      // --- Pink bikini bottom (lowered to iy + 8 .. iy + 15, drawn over thighs) ---
      const briefRows: Array<[number, number]> = [
        [9, 9],  // waistband / fullest hip width
        [10, 9],
        [11, 8], // leg opening starts curving inward over the thighs
        [12, 7],
        [13, 6],
        [14, 4], // lower briefs meeting the saddle
      ];
      buf.hLine(cx - 10, iy + 8, 21, EGA.BLACK); // top waistband keyline
      for (const [by, hw] of briefRows) {
        buf.hLine(cx - hw - 1, iy + by, hw * 2 + 3, EGA.BLACK);
        buf.hLine(cx - hw, iy + by, hw * 2 + 1, EGA.BRIGHT_MAGENTA);
        buf.hLine(cx - hw, iy + by, Math.min(3, hw), EGA.MAGENTA); // left shade
      }
      buf.hLine(cx - 4, iy + 14, 9, EGA.MAGENTA); // underside shadow
      buf.hLine(cx - 4, iy + 15, 9, EGA.BLACK); // bottom hem keyline
      buf.vLine(cx, iy + 10, 4, EGA.MAGENTA); // subtle center seam
      // --- Black bicycle saddle tucked directly under the pink bikini ---
      buf.hLine(cx - 2, iy + 14, 5, EGA.BLACK); // rounded top edge under briefs
      buf.fillRect(cx - 3, iy + 15, 7, 2, EGA.BLACK); // main saddle cushion
      buf.hLine(cx - 1, iy + 16, 3, EGA.DARK_GRAY); // saddle contour highlight
      buf.hLine(cx - 2, iy + 17, 5, EGA.BLACK); // saddle base
      buf.setPixel(cx, iy + 17, EGA.LIGHT_GRAY); // chrome saddle clamp
      // Chrome seat post connecting saddle to the frame
      buf.vLine(cx - 1, iy + 18, 3, EGA.DARK_GRAY);
      buf.vLine(cx, iy + 18, 3, EGA.LIGHT_GRAY);
      buf.vLine(cx + 1, iy + 18, 3, EGA.DARK_GRAY);
      // --- Offset white socks with two black stripes ---
      // Left sock (lower: iy + 29 .. iy + 33)
      buf.strokeRect(cx - 10, leftSockTop - 1, 6, 6, EGA.BLACK);
      buf.fillRect(cx - 9, leftSockTop, 4, 4, EGA.BRIGHT_WHITE);
      buf.hLine(cx - 9, leftSockTop + 1, 4, EGA.BLACK);
      buf.hLine(cx - 9, leftSockTop + 3, 4, EGA.BLACK);
      // Right sock (higher by 4px: iy + 25 .. iy + 29)
      buf.strokeRect(cx + 5, rightSockTop - 1, 6, 6, EGA.BLACK);
      buf.fillRect(cx + 6, rightSockTop, 4, 4, EGA.BRIGHT_WHITE);
      buf.hLine(cx + 6, rightSockTop + 1, 4, EGA.BLACK);
      buf.hLine(cx + 6, rightSockTop + 3, 4, EGA.BLACK);
      // --- Dark shoes on the pedals (right shoe 4px higher than left) ---
      const leftShoeY = leftSockTop + 5;   // iy + 34
      const rightShoeY = rightSockTop + 5; // iy + 30
      // Left shoe
      buf.fillRect(cx - 11, leftShoeY, 6, 3, EGA.BLACK);
      buf.hLine(cx - 10, leftShoeY, 4, EGA.DARK_GRAY);
      buf.setPixel(cx - 9, leftShoeY + 1, EGA.BRIGHT_WHITE); // sneaker lace glint
      // Right shoe
      buf.fillRect(cx + 5, rightShoeY, 6, 3, EGA.BLACK);
      buf.hLine(cx + 6, rightShoeY, 4, EGA.DARK_GRAY);
      buf.setPixel(cx + 8, rightShoeY + 1, EGA.BRIGHT_WHITE); // sneaker lace glint
      // --- Clear metal pedals directly beneath each shoe ---
      const leftPedalY = leftShoeY + 3;   // iy + 37
      const rightPedalY = rightShoeY + 3; // iy + 33
      // Left pedal (under left shoe, extending past toe)
      buf.hLine(cx - 12, leftPedalY, 8, EGA.LIGHT_GRAY);
      buf.hLine(cx - 12, leftPedalY + 1, 8, EGA.BLACK);
      buf.setPixel(cx - 12, leftPedalY, EGA.DARK_GRAY);
      buf.setPixel(cx - 5, leftPedalY, EGA.DARK_GRAY);
      // Right pedal (under raised right shoe, extending past toe)
      buf.hLine(cx + 5, rightPedalY, 8, EGA.LIGHT_GRAY);
      buf.hLine(cx + 5, rightPedalY + 1, 8, EGA.BLACK);
      buf.setPixel(cx + 5, rightPedalY, EGA.DARK_GRAY);
      buf.setPixel(cx + 12, rightPedalY, EGA.DARK_GRAY);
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
