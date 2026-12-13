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
  // Brian May's Red Special: diagonal (/), 1px neck, double-cutaway horns, black pickguard
  guitars: [
    '.......RR',
    '......RRR',
    '.....B...',
    '....B....',
    '.RR.B....',
    'RrrKRR...',
    'RrrKrR...',
    '.RRRR....',
    '..RR.....',
  ],
  // Roger Taylor's Ludwig snare: visible light-gray head, chrome hoop, rich red shell
  drums: [
    'B.......B',
    '.B.....B.',
    '..BGGGB..',
    '.DGBWBGD.',
    '.DDDDDDD.',
    '.RrYrYrR.',
    '.RrrRRRR.',
    '.RRRRRRR.',
    '..RRRRR..',
  ],
  // Classic U-yoke stage microphone on a stand: ribbed silver capsule,
  // U-shaped cradle with 1px air gap, slim stem, and flat weighted base
  microphones: [
    '...KKK...',
    '..KWGDK..',
    '..KDKDK..',
    'K.KGGDK.K',
    'K..KKK..K',
    '.KKKKKKK.',
    '....K....',
    '....K....',
    '..KKKKK..',
  ],
  // John Deacon's Fender P-Bass: upright (|), asymmetric headstock, black body + white pickguard
  bass: [
    'KK.......',
    'KKK......',
    '..K......',
    '...K.....',
    '....K.K..',
    '...KKKKK.',
    '...KKWKKK',
    '....KWWKK',
    '.....KKK.',
  ],
};

/**
 * Compact 7x7 pip variant used for traditional pip layouts (ranks 2-10
 * corners and 6-10 bodies) - same distinct silhouettes, trimmed detail.
 */
const SUIT_PIP_GRIDS: Record<Suit, string[]> = {
  guitars: [
    '.....RR',
    '.....R.',
    '....B..',
    '.R.B...',
    'RrrKR..',
    'RrrR...',
    '.RR....',
  ],
  drums: [
    'B.....B',
    '.BGGGB.',
    'DGBWBGD',
    'DDDDDDD',
    'RrYrYrR',
    'RrrRRRR',
    '.RRRRR.',
  ],
  microphones: [
    '..KKK..',
    '..KWK..',
    'K.KGK.K',
    'K.KKK.K',
    '.KKKKK.',
    '...K...',
    '.KKKKK.',
  ],
  bass: [
    'KK.....',
    'KK.....',
    '..K....',
    '...K.K.',
    '..KKKK.',
    '..KKWKK',
    '...KKK.',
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
 * Hand-placed 26x38 EGA sprite inside the magenta frame so both JOKER
 * and ROBBIE fit cleanly without overflowing the card border.
 */
function drawRobbieJoker(buf: EgaBuffer, x: number, y: number, w: number, h: number): void {
  const ix = x + 4;
  const iy = y + 4;
  const iw = w - 8;
  const ih = h - 8;

  // Flat magenta panel with crisp inner black frame
  buf.fillRect(ix, iy, iw, ih, EGA.MAGENTA);
  buf.strokeRect(x + 3, y + 3, w - 6, h - 6, EGA.BLACK);

  const JOKER_COLORS: Record<string, EgaColor> = {
    K: EGA.BLACK,
    W: EGA.BRIGHT_WHITE,
    G: EGA.LIGHT_GRAY,
    Y: EGA.BRIGHT_YELLOW,
    r: EGA.BRIGHT_RED,
    R: EGA.RED,
  };

  const robbieArt = [
    '..........................', // 00 top margin
    '..YYY..YY..Y..Y.YYYY.YYY..', // 01 JOKER (24px wide, centered)
    '....Y.Y..Y.Y.Y..Y....Y..Y.', // 02
    '....Y.Y..Y.YY...YYY..YYY..', // 03
    '.Y..Y.Y..Y.Y.Y..Y....Y.Y..', // 04
    '..YY...YY..Y..Y.YYYY.Y..Y.', // 05
    '..........................', // 06
    '............K.............', // 07 tapered spiked hair tip
    '..........KKKKK...........', // 08
    '.........KKKKKKK..........', // 09
    '........KKKKKKKKK.........', // 10
    '........KrrrrrrrK.........', // 11 forehead
    '.......KrrrrrrrrRK........', // 12 forehead + right cel shadow
    '.......KrKKrrrKKRK........', // 13 thick expressive eyebrows
    '.......KrKWrrrKWRK........', // 14 eyes with white glints
    '......KrrrrrRrrrrRK.......', // 15 ears + nose bridge
    '.......KrrrrRRrrrK........', // 16 nose tip + cheeks
    '.......KrrRrrrrRrK........', // 17 dimples
    '.......KrrrRRRRrRK........', // 18 cheeky closed-lip smirk
    '........KrrrrrrRK....G....', // 19 jaw + mic top
    '.........KrrrrRK....GWG...', // 20 chin + silver mic ball
    '..........KKKKK.....GGG...', // 21 chin outline + mic base
    '...........KrK.......K....', // 22 neck + mic handle
    '.....KKKKKKKKKKKKKKK.K....', // 23 harlequin collar top + mic
    '.....KYrrrrrrrrrrrYK.K....', // 24 gold corner studs
    '.....KrrWrrrWrrrWrrK..K...', // 25 white harlequin diamonds
    '.....KrWWWrWWWrWWWrK..K...', // 26
    '.....KrrWrrrWrrrWrrK...K..', // 27
    '.....KrrrrrrrrrrrrrK...K..', // 28
    '.....KKKKKKKKKKKKKKK......', // 29 collar bottom outline
    '..........................', // 30
    '.WWW..WWW.WWW..WWW..W.WWW.', // 31 ROBBIE (24px wide, centered)
    '.W..W.W.W.W..W.W..W.W.W...', // 32
    '.WWW..W.W.WWW..WWW..W.WW..', // 33
    '.W.W..W.W.W..W.W..W.W.W...', // 34
    '.W..W.WWW.WWW..WWW..W.WWW.', // 35
    '..........................', // 36 bottom margin
    '..........................', // 37
  ];

  const ox = ix + ((iw - 26) >> 1);
  const oy = iy + ((ih - robbieArt.length) >> 1);
  for (let row = 0; row < robbieArt.length; row++) {
    const py = oy + row;
    if (py < iy || py >= iy + ih) continue;
    const line = robbieArt[row];
    for (let col = 0; col < line.length; col++) {
      const px = ox + col;
      if (px < ix || px >= ix + iw) continue;
      const c = JOKER_COLORS[line[col]];
      if (c !== undefined) {
        buf.setPixel(px, py, c);
      }
    }
  }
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
      // 1. Queen Crest: EGA-distilled heraldry inspired by Freddie's logo —
      // fiery phoenix spreading its wings above the crab, crimson Q oval
      // enclosing the royal crown, flanking rampant golden lions, tiny
      // fairy glints over green stems, and the QUEEN wordmark on royal black.
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);

      // Subtle royal hairline frame with gold corner studs
      buf.strokeRect(ix, iy, iw, ih, EGA.BROWN);
      buf.setPixel(ix, iy, EGA.BRIGHT_YELLOW);
      buf.setPixel(ix + iw - 1, iy, EGA.BRIGHT_YELLOW);
      buf.setPixel(ix, iy + ih - 1, EGA.BRIGHT_YELLOW);
      buf.setPixel(ix + iw - 1, iy + ih - 1, EGA.BRIGHT_YELLOW);

      const CREST_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        W: EGA.BRIGHT_WHITE,
        G: EGA.LIGHT_GRAY,
        Y: EGA.BRIGHT_YELLOW,
        O: EGA.BROWN,
        r: EGA.BRIGHT_RED,
        R: EGA.RED,
        g: EGA.GREEN,
      };

      const queenCrestArt = [
        '.......WW....r....WW........', // 00 phoenix wing arches + head crest
        '.....WWYYO..rOO...OYYWW.....', // 01 upper wings + phoenix head
        '....WYYOOr..OYKr..rOOYYW....', // 02 curved neck + eye
        '...WYOOrR..r.OYY...RrOOYW...', // 03 beak + fiery wing feathers
        '..WYOOrR...r..OY....RrOOYW..', // 04 wide outstretched wings
        '.WYOOrR..Y.r..OY..Y..RrOOYW.', // 05 inner plumes
        '.YOOrR..YO..rYrY..OY..RrOOY.', // 06 flames rising beneath phoenix
        '..OrR..YO..rYRYRr..OY..RrO..', // 07 wingtips + fire
        '...r....O..rOOOOr..O....r...', // 08 Cancer crab perched on Q
        '.....Y....rRRRRRRr....Y.....', // 09 lion crowns + top of crimson Q
        '....YYY..rRR....RRr..YYY....', // 10 lion manes + Q upper arc
        '...YYOYY.rR..YY..Rr.YYOYY...', // 11 lion heads + crown orb/cross
        '.Y.YOOYY.rRY.YY.YRr.YYOOY.Y.', // 12 tails, manes, crown arches
        '.Y..OOYYYrRYrrrrYRrYYYOO..Y.', // 13 paws on Q + crown red velvet
        '..Y.OOYY.rRYrrrrYRr.YYOO.Y..', // 14 lion chests + crown velvet
        '..Y..OYY.rRYYYYYYRr.YYO..Y..', // 15 lion waists + gold crown band
        '...Y.OYY.rROWWWWORr.YYO.Y...', // 16 lion hips + ermine/jewel trim
        '....OOY.GrR......RrG.YOO....', // 17 hind legs + fairy wing glints
        '....OY.GWrRR....RRrWG.YO....', // 18 legs + Q lower arc
        '...OY..GW.rRRRRRRr.WG..YO...', // 19 fairies + Q base
        '..gOYg..G..rRRRRr..G..gYOg..', // 20 green rose stems + Q base
        '.g.Ogg.g.....rRRRr..g.ggO.g.', // 21 vines + swooping red ribbon
        '.............rRRRRr.........', // 22 ribbon tail curls right
        '............................', // 23 spacer
        '....rr..r.r.rrr.rrr.r..r....', // 24 QUEEN wordmark
        '...r..r.r.r.r...r...rr.r....', // 25
        '...r..r.r.r.rr..rr..r.rr....', // 26
        '...r..r.r.r.r...r...r..r....', // 27
        '....rr..rrr.rrr.rrr.r..r....', // 28
        '.....rrr....................', // 29 sweeping Q tail
      ];

      const ox = ix + ((iw - 28) >> 1);
      const oy = iy + ((ih - queenCrestArt.length) >> 1);
      for (let row = 0; row < queenCrestArt.length; row++) {
        const py = oy + row;
        if (py < iy + 1 || py >= iy + ih - 1) continue;
        const line = queenCrestArt[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          if (px < ix + 1 || px >= ix + iw - 1) continue;
          const c = CREST_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
      break;
    }
    case 1: {
      // 2. Live Aid '85: the iconic rear-stage view of Freddie Mercury
      // facing 72,000 fans at Wembley Stadium — white racerback tank top,
      // studded belt, black armband, light-wash jeans, and raised fist.
      // Soft light-gray upper stadium haze gives crisp contrast behind
      // his black hair and shoulders.

      // Anchor sprite to the bottom of the inner frame
      const spriteH = 34;
      const ox = ix + ((iw - 28) >> 1);
      const oy = iy + ih - spriteH;
      // Keep the light hazy stadium band behind Freddie's head & upper shoulders
      const hazeBottom = Math.max(12, oy - iy + 12);

      // --- Background: Wembley roof, soft gray haze, calmer lower crowd ---
      buf.fillRect(ix, iy, iw, ih, EGA.DARK_GRAY);

      // Dusk sky + dark stadium roof canopy at top
      buf.fillRect(ix, iy, iw, 2, EGA.LIGHT_GRAY);
      buf.hLine(ix, iy + 2, iw, EGA.DARK_GRAY);
      buf.hLine(ix, iy + 3, iw, EGA.BLACK);
      for (let lx = 8; lx < iw - 2; lx += 5) {
        buf.setPixel(ix + lx, iy + 3, EGA.LIGHT_GRAY);
      }

      // Soft light-gray upper-tier haze behind Freddie's head & shoulders
      for (let py = 4; py <= hazeBottom && py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          if (py >= hazeBottom - 1) {
            // Smooth checkerboard blend from upper haze into lower crowd
            buf.setPixel(
              ix + px,
              iy + py,
              (px + py) % 2 === 0 ? EGA.LIGHT_GRAY : EGA.DARK_GRAY
            );
          } else if ((py === 6 || py === 9) && px % 3 === 0) {
            // Subtle distant stadium tier hints
            buf.setPixel(ix + px, iy + py, EGA.DARK_GRAY);
          } else {
            buf.setPixel(ix + px, iy + py, EGA.LIGHT_GRAY);
          }
        }
      }

      // Compact blue/white Wembley spotlight flare (clamped inside the frame)
      buf.fillRect(ix + 2, iy + 1, 5, 3, EGA.BLUE);
      buf.fillRect(ix + 3, iy + 1, 3, 2, EGA.BRIGHT_BLUE);
      buf.setPixel(ix + 4, iy + 1, EGA.BRIGHT_WHITE);
      buf.setPixel(ix + 4, iy + 4, EGA.BLUE);

      // Calmer lower Wembley crowd on DARK_GRAY base (no red confetti competing with skin)
      for (let py = hazeBottom + 1; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          const hash = (px * 13 + py * 7 + (px ^ py)) % 11;
          if (hash === 0 || hash === 4) {
            buf.setPixel(ix + px, iy + py, EGA.BROWN);
          } else if (hash === 2 || hash === 6 || hash === 9) {
            buf.setPixel(ix + px, iy + py, EGA.BLACK);
          } else if (hash === 7 && py > hazeBottom + 3) {
            buf.setPixel(ix + px, iy + py, EGA.LIGHT_GRAY);
          }
        }
      }

      // Tiny Brazilian flag Easter egg in the left-side crowd
      const flagY = Math.min(ih - 8, hazeBottom + 4);
      if (iw >= 24 && flagY > hazeBottom) {
        buf.fillRect(ix + 2, iy + flagY, 3, 2, EGA.GREEN);
        buf.setPixel(ix + 3, iy + flagY, EGA.BRIGHT_YELLOW);
      }

      // Angled white/gray stage lip along the bottom-left foreground
      for (let px = 0; px < Math.min(12, iw); px++) {
        const lipY = ih - 4 + Math.floor(px / 4);
        if (lipY < ih) {
          buf.setPixel(ix + px, iy + lipY, EGA.BLACK);
          for (let fy = lipY + 1; fy < ih; fy++) {
            buf.setPixel(ix + px, iy + fy, EGA.LIGHT_GRAY);
          }
        }
      }

      // --- Hand-sculpted 28x34 EGA sprite of Freddie at Live Aid '85 ---
      const LIVEAID_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        D: EGA.DARK_GRAY,
        W: EGA.BRIGHT_WHITE,
        G: EGA.LIGHT_GRAY,
        r: EGA.BRIGHT_RED,
        R: EGA.RED,
        O: EGA.BROWN,
        c: EGA.BRIGHT_CYAN,
        C: EGA.CYAN,
      };

      const freddieLiveAid = [
        '.........................KKKK.', // 00 raised fist breaks into right border
        '........................KrrrKK', // 01 fist knuckles
        '...........KKKK........KrrROK.', // 02 head crown + fist base
        '..........KKDDKK......KrrRK...', // 03 hair sheen + wrist
        '..........KKKKKK.....KrrRK....', // 04 back of head + forearm
        '..........KKKKKrK...KrrRK.....', // 05 head + profile + forearm
        '..........KKKKrGK..KrrRK......', // 06 ear/mic glint + elbow
        '...........KKrrKK.KrrRK.......', // 07 neck + upper arm
        '........KrrWWrrWWKWKrK........', // 08 BOTH white tank straps + black armband
        '.......KrrRKWWWWKrrRK.........', // 09 symmetric racerback cutouts + shoulders
        '.......KrrKWWWWWWKrK..........', // 10 left arm + white tank widens
        '.......KrrKWWWWWWKK...........', // 11
        '.......KrKKWWWWWWGK...........', // 12 white tank back
        '........KKKWWWWWWGK...........', // 13
        '..........KWWWWWWGK...........', // 14
        '..........KWWWWWWGK...........', // 15
        '..........KWWWWWWGK...........', // 16
        '..........KGGWWWWGK...........', // 17 subtle tuck shadow
        '..........KWKWKWKWK...........', // 18 iconic studded belt
        '..........KcccccccK...........', // 19 light-wash jeans waistband
        '.........KccccccccGK..........', // 20 hips
        '.........KcccccGOGcK..........', // 21 right back pocket patch
        '.........KcccGccGGcK..........', // 22 softened light-gray seam + pocket
        '.........KcccGccccGK..........', // 23 subtle seam above leg split
        '.........KcccKGcccGK..........', // 24 legs split
        '........KcccGK.KcccGK.........', // 25 wide power stance
        '........KcccGK.KcccGK.........', // 26
        '.......KcccGK...KcccGK........', // 27
        '.......KcccGK...KcccGK........', // 28
        '......KcccGK.....KcccGK.......', // 29
        '......KcccGK.....KcccGK.......', // 30
        '.....KcccGK.......KcccGK......', // 31
        '.....KcccGK.......KcccGK......', // 32
        '....KcccGK.........KcccGK.....', // 33 exits cleanly at bottom frame
      ];

      for (let row = 0; row < freddieLiveAid.length; row++) {
        const py = oy + row;
        if (py < y + 1 || py >= iy + ih) continue;
        const line = freddieLiveAid[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          // Allow Freddie's raised fist to break 1-2px into the right white border
          // while preserving the outer black card outline at x + w - 1.
          if (px < ix || px >= x + w - 1) continue;
          const c = LIVEAID_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
      break;
    }
    case 2: {
      // 3. Bohemian Rhapsody: the iconic Queen II / BoRap diamond portrait —
      // four simplified, clean EGA faces (Brian at top, Roger left, John right,
      // clean-shaven 1975 Freddie below) with Freddie's crossed, splayed hands
      // in front, emerging from a solid black background.
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);

      const BORAP_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        D: EGA.DARK_GRAY,
        r: EGA.BRIGHT_RED,
        R: EGA.RED,
        O: EGA.BROWN,
      };

      const borapArt = [
        '..........................', // 00 top black margin
        '.........D.DDDD.D.........', // 01 Brian May's curly crown (fully visible)
        '........DD.DDDD.DD........', // 02
        '.......D.DDDDDDDD.D.......', // 03 curls framing forehead
        '.......DDKrrrrrrKDD.......', // 04 Brian forehead
        '......D.DKrKrrKrKD.D......', // 05 Brian eyes + side curls
        '.......DDKrrrrrrKDD.......', // 06 Brian cheeks
        '.......D.KrrRRrrK.D.......', // 07 Brian lips
        '........D.KOrrOK.D........', // 08 Brian jaw
        '..OOOOOO....OO....DDDDDD..', // 09 Roger hair, Brian chin, John hair
        '.OOOOOOOO........DDDOOODD.', // 10 Roger & John hair crowns
        '.OOOrrrrOOO....DOOrrrrOOD.', // 11 Roger & John bangs + foreheads
        '.OOrrrrrrOO....DOrrrrrrOD.', // 12
        '.OOrKrrKrOO....DOrKrrKrOD.', // 13 Roger & John eyes
        '.OOrrrrrrOO....DOrrrrrrOD.', // 14 Roger & John cheeks
        '.OOrrRRrrOO....DOrrRRrrOD.', // 15 Roger & John lips
        '.OO.OrrO.OO.DD.DO.OrrO.OD.', // 16 Roger & John chins, Freddie hair top
        '..O..OO..O.D..D.D..OO..D..', // 17 trailing hair, Freddie hair
        '.........DDD..DDD.........', // 18 Freddie parted bangs
        '........DDrrrrrrDD........', // 19 Freddie forehead
        '........DDrKrrKrDD........', // 20 Freddie eyes
        '........DDrrrrrrDD........', // 21 Freddie cheeks
        '........DDrrRRrrDD........', // 22 Freddie lips
        '.........D.OrrO.D.........', // 23 Freddie jaw
        '............OO............', // 24 Freddie chin
        '..........................', // 25 black gap above hands
        '..........................', // 26
        '.......r..........r.......', // 27 compact splayed fingertips
        '.....r..r.r....r.r..r.....', // 28 fingers + inner thumbs
        '......r.rrr....rrr.r......', // 29 fingers meeting palms
        '.....r.rrrr....rrrr.r.....', // 30 lower fingers + palms
        '......Orrrr....rrrrO......', // 31 palm bases
        '.........OrO..OrO.........', // 32 crossed wrists
        '..........DDDDDD..........', // 33 crossed dark sleeves
      ];

      const ox = ix + ((iw - 26) >> 1);
      const oy = iy + ((ih - borapArt.length) >> 1);
      for (let row = 0; row < borapArt.length; row++) {
        const py = oy + row;
        if (py < iy || py >= iy + ih) continue;
        const line = borapArt[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          if (px < ix || px >= ix + iw) continue;
          const c = BORAP_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
      break;
    }
    case 3: {
      // 4. News of the World: close-up portrait of Frank the Robot —
      // tall weathered metal dome, deep arched eye sockets with glowing
      // red eyes, prominent sculpted nose, cup-like ears, and parted mouth
      // against a painterly EGA green-teal atmospheric backdrop.

      // --- Background: painterly greenish-teal EGA vignette ---
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      const glowX = 12; // Slightly left of center (echoing the album cover lighting)
      const glowY = 20;
      for (let py = 0; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          const dx = px - glowX;
          const dy = (py - glowY) * 0.85;
          // Subtle painterly wave so the green feels organic rather than flat
          const wave = ((px * 3 + py * 2) % 7) * 2;
          const distSq = dx * dx + dy * dy + wave;
          const checker = (px + py) % 2 === 0;

          if (distSq < 95) {
            // Cool teal-green inner glow behind Frank's head
            buf.setPixel(ix + px, iy + py, checker ? EGA.CYAN : EGA.GREEN);
          } else if (distSq < 185) {
            // Rich mid-green field
            buf.setPixel(ix + px, iy + py, EGA.GREEN);
          } else if (distSq < 280) {
            // Dithered falloff into dark shadow at the corners
            buf.setPixel(ix + px, iy + py, checker ? EGA.GREEN : EGA.BLACK);
          }
        }
      }

      // --- Hand-sculpted 28x40 EGA portrait of Frank the Robot ---
      const FRANK_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        D: EGA.DARK_GRAY,
        G: EGA.LIGHT_GRAY,
        W: EGA.BRIGHT_WHITE,
        R: EGA.RED,
        r: EGA.BRIGHT_RED,
      };

      const frankArt = [
        '...........KKKKKK...........', // 00 top of cranium (breaks 2px into top border)
        '.........KKDGWWGDKK.........', // 01 metallic crown highlight (1px into top border)
        '........KDGWWWWGGDDK........', // 02
        '.......KDGGWWWWWGGDDK.......', // 03 forehead sheen
        '......KDGGWGGGGGGDGDDK......', // 04 weathered metal texture
        '......KDGGGGGGGGDGGDDK......', // 05
        '.....KDGGWGGGGGGGDDGDDK.....', // 06
        '.....KDGGGGGGGGGGGGDDDK.....', // 07
        '.....KDGGGGGGWWGGGGGDDK.....', // 08 brow ridge
        '.....KDGGKKKGWGDKKKDDDK.....', // 09 arched eye socket tops
        '.....KDGKKKKKWGKKKKKDDK.....', // 10 deep black eye sockets
        '.....KDGKWrRKWGKWrRKDDK.....', // 11 glowing red eyes + white glint
        '.....KDGKrKrKWGKrKrKDDK.....', // 12 black pupils + bright red iris
        '.....KDGKRRKKWGKRRKKDDK.....', // 13 lower eye socket rims
        '...KKKDGDDGGGWGDGGDDDDKKK...', // 14 cheekbones + cup ear tops
        '..KGGKDGGGGGGWGDGGGGDDKGGK..', // 15 long nose bridge + ear rims
        '..KDKKDGGGGGGWGDGGGGDDKKDK..', // 16 hollow mechanical cup ears
        '..KDKKDDGGGGWWGGDGGDDDKKDK..', // 17 nose tip flares
        '..KDKKDDGGGDKKKKDGGDDDKKDK..', // 18 shadowed nostrils / underside
        '...KDKDDGGGGGDDGGGGDDDKDK...', // 19 philtrum + lower ear taper
        '....KKDDGGGDGWGDDGGDDDKK....', // 20 upper lip highlight
        '.....KDDGGDKKKKKKDGDDDK.....', // 21 slightly parted melancholic mouth
        '......KDGGDGGGGGDDGDDK......', // 22 lower lip + jaw taper
        '......KDGGGDKKKKDDGDDK......', // 23 under-lip shadow
        '.......KDGGGGGGGGDDDK.......', // 24 jaw tapering toward chin
        '........KDGGWGGGGDDK........', // 25 chin highlight
        '.........KDDGGGGDDK.........', // 26 chin base
        '..........KKKKKKKK..........', // 27 chin outline
        '.........KDDDDDDKKK.........', // 28 neck shadow under chin
        '.........KDGGGDDKKK.........', // 29 cylindrical metal neck
        '.........KDGWGDDKKK.........', // 30 neck highlight
        '.........KDGGGDDKKK.........', // 31
        '........KDDGGGDDDKDK........', // 32 neck base
        '......KKDGGDDDDDDKDDKK......', // 33 rounded shoulders begin
        '....KKDGGGGGDDDDDDDDDDKK....', // 34
        '..KKDGGWGGGGDDDDDDDDDDDDKK..', // 35 metal shoulder sheen
        '.KDGGGGGGGGGGDDDDDDDDDDDDDK.', // 36
        '.KDGGGGGGGGGGDDDDDDDDDDDDDK.', // 37
        'KDGGGGGGGGGGGGDDDDDDDDDDDDDK', // 38 shoulders stay flush at bottom edge
        'KDGGGGGGGGGGGGDDDDDDDDDDDDDK', // 39
        'KDGGGGGGGGGGGGDDDDDDDDDDDDDK', // 40
        'KDGGGGGGGGGGGGDDDDDDDDDDDDDK', // 41
      ];

      const ox = ix + ((iw - 28) >> 1);
      const oy = iy - 2; // Top of Frank's dome breaks 2px into the top white border
      for (let row = 0; row < frankArt.length; row++) {
        const py = oy + row;
        // Allow top breakout into white border (y + 1) while keeping bottom white border intact
        if (py < y + 1 || py >= iy + ih) continue;
        const line = frankArt[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          if (px < ix || px >= ix + iw) continue;
          const c = FRANK_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
      break;
    }
    case 4: {
      // 5. Wembley '86: Freddie's iconic arched backbend and lunge from the
      // Magic Tour — head thrown back to the sky, yellow military jacket,
      // half-mic in hand, white trousers with red side stripe, and Adidas
      // boots on the angled Wembley stage before a dark sea of fans.

      // --- Background: night sky, dithered stadium crowd, angled stage ---
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      // Subtle stadium roof / upper tier band
      buf.hLine(ix, iy + 2, iw, EGA.DARK_GRAY);
      buf.hLine(ix, iy + 3, iw, EGA.BLUE);

      // Out-of-focus crowd (ordered EGA stipple + sparse bokeh lights)
      for (let py = 4; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          // Stage horizon angles gently up from left (row 22) to right (row 19)
          const stageEdge = 22 - Math.floor((px * 3) / iw);
          if (py < stageEdge) {
            // Dark crowd texture
            const checker = (px + py) % 2 === 0;
            if (py > 7 && checker) {
              buf.setPixel(ix + px, iy + py, (px * 7 + py * 3) % 5 === 0 ? EGA.BLUE : EGA.DARK_GRAY);
            }
          } else if (py === stageEdge) {
            buf.setPixel(ix + px, iy + py, EGA.DARK_GRAY);
          } else {
            // Lit Wembley stage floor
            buf.setPixel(ix + px, iy + py, EGA.LIGHT_GRAY);
          }
        }
      }

      // Sparse, low-contrast crowd bokeh & distant stadium lights
      const crowdLights: Array<[number, number, EgaColor]> = [
        [3, 6, EGA.BROWN],
        [11, 5, EGA.LIGHT_GRAY],
        [19, 6, EGA.BRIGHT_BLUE],
        [25, 7, EGA.BROWN],
        [2, 16, EGA.BROWN],
        [22, 10, EGA.LIGHT_GRAY],
        [25, 13, EGA.BRIGHT_BLUE],
        [23, 16, EGA.BROWN],
        [1, 19, EGA.DARK_GRAY],
      ];
      for (const [lx, ly, col] of crowdLights) {
        if (lx < iw && ly < ih) buf.setPixel(ix + lx, iy + ly, col);
      }

      // Soft cast shadow trailing behind Freddie's back leg on the stage floor
      const shadowSpans: Array<[number, number, number]> = [
        [28, 3, 13],
        [29, 2, 13],
        [30, 1, 11],
        [31, 0, 9],
        [32, 0, 7],
        [36, 1, 10],
        [37, 2, 14],
      ];
      for (const [sy, sx0, sx1] of shadowSpans) {
        for (let sx = sx0; sx <= sx1; sx++) {
          if (sx < iw && sy < ih && (sx + sy) % 2 === 0) {
            buf.setPixel(ix + sx, iy + sy, EGA.DARK_GRAY);
          }
        }
      }

      // --- Hand-sculpted 28x39 EGA sprite of Freddie's Wembley '86 pose ---
      const POSE_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        W: EGA.BRIGHT_WHITE,
        G: EGA.LIGHT_GRAY,
        D: EGA.DARK_GRAY,
        Y: EGA.BRIGHT_YELLOW,
        O: EGA.BROWN,
        r: EGA.BRIGHT_RED,
        R: EGA.RED,
      };

      const freddiePose = [
        '............................', // 00
        '............................', // 01
        '............................', // 02
        '............................', // 03
        '............................', // 04
        '............................', // 05
        '............................', // 06
        '....KK.KK...................', // 07 nose & chin top outline
        '...KWrKrWK..................', // 08 nose, mustache, mouth, chin
        '..KWWrrrWK..................', // 09 upturned face lit from above
        '..KKrrOrKK..................', // 10 hairline, cheek, neck
        '..KKKrOrK.KK.....KK.........', // 11 hair, ear, neck, collar, mic top
        '..KKKKKKYYYKK...KDK.........', // 12 hair, yellow shoulder, mic ball
        '...KKKKYYYYYOK..KKK.........', // 13 hair base, jacket + strap, mic base
        '.....KKYYYOYYK.KrWK.........', // 14 arched back, straps, fist
        '.....KYYYYOYYKWrrK..........', // 15 chest, straps, white cuff + fist
        '......KYYOYYYYWKGK..........', // 16 bent elbow, forearm, mic shaft
        '......KYYYYOYYKKGK..........', // 17 arm fold, jacket lower, mic shaft
        '.......KYYYYYYK.GK..........', // 18 torso waist, mic shaft
        '........KOOYYWWKGK..........', // 19 jacket hem, white waist, mic shaft
        '.........KKWWWWWGK..........', // 20 waistband & upper hips
        '..........KWWWRWWKK.........', // 21 hips + red stripe start
        '..........KWWGWrRWWKK.......', // 22 hips + front thigh starts right
        '..........KWWGWWWrRWWKK.....', // 23 hips + horizontal thigh + stripe
        '.........KWWGWKWWWrRWWWK....', // 24 back leg splits, thigh + stripe
        '........KWWGWK.KKWWWrRWWK...', // 25 back thigh, knee corner
        '.......KWWGWK....KKKKWRWWK..', // 26 back leg, knee bend
        '......KWWGWK........KWWWrK..', // 27 back knee, front shin
        '.....KWWGWK.........KWWWrK..', // 28 back shin, front shin + stripe
        '....KWWGWK..........KWWWrK..', // 29 back shin, front shin + stripe
        '...KWWGWK..........KWWWrK...', // 30 back shin, front calf
        '..KWWGWK...........KWWWrK...', // 31 back ankle, front ankle
        '..KWWGK...........KWWWWK....', // 32 trouser cuffs
        '.KGWKK............KWWWK.....', // 33 back sneaker top, front ankle
        '.KWKWWK..........KGWWWK.....', // 34 back Adidas stripes, raised heel
        '.KWKWWK..........KWWKWWK....', // 35 back sneaker, front Adidas stripes
        '.KGWKK............KKWKWKK...', // 36 back toe, front shoe mid
        '..KK...............KKWWWK...', // 37 back sole, front toe planted
        '.....................KKKK...', // 38 front sole
      ];

      const ox = ix + ((iw - 28) >> 1);
      const oy = iy + ((ih - freddiePose.length) >> 1);
      for (let row = 0; row < freddiePose.length; row++) {
        const py = oy + row;
        if (py < y + 1 || py >= y + h - 1) continue;
        const line = freddiePose[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          if (px < x + 1 || px >= x + w - 1) continue;
          const c = POSE_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
      break;
    }
    case 5: {
      // 6. The Red Special: Brian May's homemade mahogany guitar with crisp
      // white binding, 3+3 teardrop headstock, ebony fretboard, black
      // pickguard, three Burns Tri-Sonic pickups, tremolo arm, switches, and
      // chrome knobs — framed by a soft EGA stage-spotlight and starlight
      // backdrop (a subtle nod to Dr. Brian May's astrophysics) and a tiny
      // silver sixpence in the corner.

      // --- Background: radial dithered blue stage spotlight on deep black ---
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      const spotCx = cx;
      const spotCy = iy + 24;
      for (let py = 0; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          const dx = px - (spotCx - ix);
          const dy = (py - (spotCy - iy)) * 0.75; // gentle vertical oval
          const distSq = dx * dx + dy * dy;
          if (distSq < 85) {
            // Soft inner spotlight glow
            buf.setPixel(ix + px, iy + py, EGA.BLUE);
          } else if (distSq < 195 && (px + py) % 2 === 0) {
            // Checkerboard EGA dither falloff into black
            buf.setPixel(ix + px, iy + py, EGA.BLUE);
          }
        }
      }

      // Subtle Art Deco gold corner brackets (frames the card without crowding)
      buf.hLine(ix + 1, iy + 1, 3, EGA.BROWN);
      buf.vLine(ix + 1, iy + 1, 3, EGA.BROWN);
      buf.setPixel(ix + 1, iy + 1, EGA.BRIGHT_YELLOW);

      buf.hLine(ix + iw - 4, iy + 1, 3, EGA.BROWN);
      buf.vLine(ix + iw - 2, iy + 1, 3, EGA.BROWN);
      buf.setPixel(ix + iw - 2, iy + 1, EGA.BRIGHT_YELLOW);

      buf.hLine(ix + 1, iy + ih - 2, 3, EGA.BROWN);
      buf.vLine(ix + 1, iy + ih - 4, 3, EGA.BROWN);
      buf.setPixel(ix + 1, iy + ih - 2, EGA.BRIGHT_YELLOW);

      buf.hLine(ix + iw - 4, iy + ih - 2, 3, EGA.BROWN);
      buf.vLine(ix + iw - 2, iy + ih - 4, 3, EGA.BROWN);
      buf.setPixel(ix + iw - 2, iy + ih - 2, EGA.BRIGHT_YELLOW);

      // Faint starlight / stage glints in the dark upper corners
      const stars: Array<[number, number, EgaColor]> = [
        [4, 5, EGA.BRIGHT_CYAN],
        [7, 9, EGA.DARK_GRAY],
        [3, 14, EGA.DARK_GRAY],
        [23, 4, EGA.BRIGHT_WHITE],
        [21, 9, EGA.BRIGHT_CYAN],
        [24, 15, EGA.DARK_GRAY],
        [24, 21, EGA.DARK_GRAY],
      ];
      for (const [sx, sy, col] of stars) {
        if (sx < iw && sy < ih) buf.setPixel(ix + sx, iy + sy, col);
      }

      // Subtle silver sixpence coin tucked into the bottom-left corner
      buf.fillRect(ix + 3, iy + ih - 6, 3, 3, EGA.LIGHT_GRAY);
      buf.setPixel(ix + 3, iy + ih - 6, EGA.BRIGHT_WHITE);
      buf.setPixel(ix + 5, iy + ih - 4, EGA.DARK_GRAY);

      // --- Hand-sculpted 28x40 EGA sprite of Brian May's Red Special ---
      const GUITAR_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        R: EGA.RED,
        r: EGA.BRIGHT_RED,
        W: EGA.BRIGHT_WHITE,
        G: EGA.LIGHT_GRAY,
        D: EGA.DARK_GRAY,
      };

      const redSpecialArt = [
        '............KKK.............', // 00 teardrop headstock tip (2px into top border)
        '..........WKRrRKW...........', // 01 top tuning pegs (1px into top border)
        '..........KRRRRRK...........', // 02
        '.........WKRRWRRKW..........', // 03 mid tuners + signature glint
        '..........KRRRRRK...........', // 04
        '..........WKRRRKW...........', // 05 bottom tuning pegs
        '...........KGGGK............', // 06 zero-fret / nut
        '...........KDDDK............', // 07 ebony fretboard
        '...........KDGDK............', // 08 fret dot
        '...........KDDDK............', // 09
        '...........KDGDK............', // 10 fret dot
        '...........KDDDK............', // 11
        '...........KDGDK............', // 12 fret dot
        '...........KDDDK............', // 13
        '...........KGGGK............', // 14 12th fret double dot
        '...........KDDDK............', // 15
        '...........KDGDK............', // 16 fret dot
        '...........KDDDK............', // 17
        '.......KKK.KDDDK............', // 18 taller left horn top
        '......KWRKKKDDDK............', // 19 left horn + white binding
        '......KWRKKKKKKK.KKK........', // 20 right horn top
        '.......KWRKKKKKKKRWK........', // 21 double cutaway + pickguard
        '.......KWRKKGWGKWKWK........', // 22 pickup 1 + tremolo tip
        '......KWRrKKKKKKGKKWK.......', // 23 waist + tremolo shaft
        '.....KWRrRKKGWGKGKKRWK......', // 24 pickup 2 + tremolo
        '.....KWRrRRKKKKKGKKKRWK.....', // 25 lower bout widens
        '....KWRrRRRKGWGKGKKKKWK.....', // 26 pickup 3 + tremolo
        '....KWRrRRRRKKKGKWKWKWK.....', // 27 upper switch row
        '....KWRrRRRKGWGGKKKKKWK.....', // 28 silver roller bridge
        '....KWRrRRRKGGGKKWKWKWK.....', // 29 bridge + lower switch row
        '....KWRrRRRRKKKKRKKKKWK.....', // 30 black half-moon tailpiece
        '.....KWRrRRRRKKRRKGWKWK.....', // 31 upper chrome knob
        '.....KWRrRRRRRRRKKGGWK......', // 32 knob base + mahogany glow
        '......KWRrRRRRRRKWKWK.......', // 33 lower chrome knob
        '.......KWRRRRRRRRKWK........', // 34 lower bout curves in
        '........KWWRRRRRWWK.........', // 35 bottom mahogany + binding
        '.........KWWWWWWWK..........', // 36 crisp bottom white binding
        '..........KKKGKKK...........', // 37 bottom outline + strap pin
      ];

      const ox = ix + ((iw - 28) >> 1);
      const oy = iy - 2; // Headstock tip breaks 2px into the top white border
      for (let row = 0; row < redSpecialArt.length; row++) {
        const py = oy + row;
        if (py < y + 1 || py >= iy + ih) continue;
        const line = redSpecialArt[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          if (px < ix || px >= ix + iw) continue;
          const c = GUITAR_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
      break;
    }
    case 6: {
      // 7. I Want to Break Free: pink living-room wall with baseboard,
      // low brown carpet floor, and Freddie's iconic tilted Hoover upright
      // vacuum (maroon cloth bag, bronze motor hood, looping white cord).
      const floorY = iy + ih - 10; // Low brown floor (bottom 25% of card)

      // Pink wall with subtle vertical wallpaper stripes
      buf.fillRect(ix, iy, iw, floorY - iy, EGA.MAGENTA);
      for (let px = 3; px < iw; px += 6) {
        buf.vLine(ix + px, iy, floorY - iy - 3, EGA.BRIGHT_MAGENTA);
      }

      // Living-room baseboard trim between wall and carpet
      buf.hLine(ix, floorY - 3, iw, EGA.DARK_GRAY);
      buf.fillRect(ix, floorY - 2, iw, 2, EGA.LIGHT_GRAY);
      buf.hLine(ix, floorY, iw, EGA.BLACK);

      // Brown carpet floor
      buf.fillRect(ix, floorY + 1, iw, iy + ih - (floorY + 1), EGA.BROWN);

      // Subtle checkerboard cast shadow under the vacuum head
      for (let sy = floorY + 3; sy <= floorY + 6; sy++) {
        for (let sx = ix + 10; sx <= ix + 25; sx++) {
          if (sy < iy + ih && sx < ix + iw && (sx + sy) % 2 === 0) {
            buf.setPixel(sx, sy, EGA.BLACK);
          }
        }
      }

      // Hand-placed 28x40 EGA sprite of the vintage Hoover upright
      const VAC_COLORS: Record<string, EgaColor> = {
        K: EGA.BLACK,
        W: EGA.BRIGHT_WHITE,
        G: EGA.LIGHT_GRAY,
        D: EGA.DARK_GRAY,
        R: EGA.RED,
        r: EGA.BRIGHT_RED,
        O: EGA.BROWN,
        Y: EGA.BRIGHT_YELLOW,
      };

      const vacuumArt = [
        '............................', // 00
        '............................', // 01
        '.....KKKK...................', // 02 curved chrome handle top
        '....KWWGGK..................', // 03 handle glint
        '.....K..KGK.................', // 04 black cord + chrome stem
        '.....K...KGK................', // 05
        '.....K...KGK................', // 06
        '.....K....KGK...............', // 07
        '...KKDKKKKKGK...............', // 08 cord passing over black collar
        '...KKDKKKKKKK...............', // 09 bag collar band
        '...KRKRRRRRKK...............', // 10 top of maroon cloth bag
        '...KRKRRRYRrK...............', // 11 vertical lettering + fold
        '...KRKRRRRrrK...............', // 12
        '....KRKRRYRrrK..............', // 13
        '....KRKRRRRrrK..............', // 14
        '....KRKRRYRrrK..............', // 15
        '....KRKRRRRrrK..............', // 16 full bag belly
        '.....KRKRRYRrrK.............', // 17
        '.....KRKRRRRrrK.............', // 18
        '.....KRKRRYRrrK.............', // 19
        '.....KRKRRRRrrK.............', // 20
        '......KRKRRRrrK.............', // 21
        '......KRRKRRrrK.............', // 22
        '......KRRKRrrK..............', // 23
        '.......KRKRrrK..KKKKK.......', // 24 bag taper + motor hood top
        '.......KRRKrrK.KOYOOKK......', // 25 hood crown
        '........KRKrrKKOYKKOOKK.....', // 26 hood + black center vent
        '........KRKKGKOYKKYOOOKK....', // 27 gray coupling + sloped hood
        '.........KKGKKOYKKYOOOKK....', // 28 coupling + bronze hood sides
        '.........K..KOOYKKYOOKKK....', // 29 cord exits bag + lower hood
        '.......KKK..KOYKKYOOOYOKK...', // 30 black cord curves left on carpet
        '......KK....KOYOOOOOOYOKK...', // 31 wide bronze motor housing
        '.....K.....KOOYYYYYYOOOKK...', // 32 metallic highlight ridge
        '.....K.....KOOOOOOOOOOOKK...', // 33 lower housing
        '......KK...KKKKKKKKKKKKKK...', // 34 thick black rubber bumper
        '........KKK.KKKKKKKKKKKK....', // 35 bumper base
        '...........KKKK.............', // 36 black cord sweeps right
        '...............KKKK.........', // 37
        '...................KKKK.....', // 38
        '............................', // 39
      ];

      const ox = ix + ((iw - 28) >> 1);
      const oy = iy + ((ih - vacuumArt.length) >> 1);
      for (let row = 0; row < vacuumArt.length; row++) {
        const py = oy + row;
        if (py < iy || py >= iy + ih) continue;
        const line = vacuumArt[row];
        for (let col = 0; col < line.length; col++) {
          const px = ox + col;
          if (px < ix || px >= ix + iw) continue;
          const c = VAC_COLORS[line[col]];
          if (c !== undefined) {
            buf.setPixel(px, py, c);
          }
        }
      }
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
      buf.vLine(cx - 2, iy + 19, 12, EGA.LIGHT_GRAY);
      buf.vLine(cx + 2, iy + 19, 12, EGA.LIGHT_GRAY);
      // Narrow vertical black rear tire running down to the bottom edge
      buf.vLine(cx - 1, iy + 21, ih - 21, EGA.DARK_GRAY);
      buf.vLine(cx, iy + 21, ih - 21, EGA.BLACK);
      buf.vLine(cx + 1, iy + 21, ih - 21, EGA.BLACK);
      // Rear axle / bottom-bracket hub detail (raised to align with pedals)
      buf.fillRect(cx - 2, iy + 30, 5, 2, EGA.DARK_GRAY);
      buf.setPixel(cx, iy + 30, EGA.LIGHT_GRAY);
      // Offset crank arms angling from hub to each pedal (left lower, right higher)
      buf.line(cx - 2, iy + 31, cx - 5, iy + 33, EGA.BLACK);
      buf.line(cx + 2, iy + 31, cx + 5, iy + 29, EGA.BLACK);

      // --- Bare lower back above the bikini (iy + 0 .. iy + 7) ---
      const backHalfWidths = [5, 6, 7, 8, 8, 9, 9, 9];
      for (let row = 0; row < backHalfWidths.length; row++) {
        const by = iy + row;
        const hw = backHalfWidths[row];
        buf.hLine(cx - hw - 1, by, hw * 2 + 3, EGA.BLACK);
        buf.hLine(cx - hw, by, hw * 2 + 1, EGA.BRIGHT_RED);
        buf.hLine(cx - hw, by, 2, EGA.RED); // left cel shade
        buf.setPixel(cx + hw, by, EGA.RED); // right edge shade
        if (row === 6) {
          buf.setPixel(cx, by, EGA.RED);
        } else if (row === 7) {
          buf.setPixel(cx, by, EGA.BLACK);
        }
      }

      // --- Legs (drawn from iy + 9 underneath the bikini so there is no gap) ---
      // Left leg extends lower (downstroke); right leg is raised 4px (upstroke)
      const leftSockTop = iy + 25;
      const rightSockTop = iy + 21;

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
        if (dy >= 14) { lo = -8; hi = -4; } // mid thigh
        if (dy >= 17) { lo = -8; hi = -5; } // knee / upper calf
        if (dy >= 22) { lo = -9; hi = -6; } // lower calf / ankle into sock
        drawLegRow(ly, lo, hi);
      }

      // Right leg (iy + 9 .. rightSockTop - 1, raised 4px higher)
      for (let ly = iy + 9; ly < rightSockTop; ly++) {
        const dy = ly - iy;
        let lo = 4, hi = 9; // upper thigh tucked seamlessly under bikini
        if (dy >= 14) { lo = 4; hi = 8; } // mid thigh
        if (dy >= 17) { lo = 5; hi = 8; } // knee
        if (dy >= 19) { lo = 6; hi = 9; } // calf into raised right sock
        drawLegRow(ly, lo, hi);
      }

      // --- Pink bikini bottom (iy + 8 .. iy + 15, drawn over thighs) ---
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
      // Left sock (lower: iy + 25 .. iy + 29)
      buf.strokeRect(cx - 10, leftSockTop - 1, 6, 6, EGA.BLACK);
      buf.fillRect(cx - 9, leftSockTop, 4, 4, EGA.BRIGHT_WHITE);
      buf.hLine(cx - 9, leftSockTop + 1, 4, EGA.BLACK);
      buf.hLine(cx - 9, leftSockTop + 3, 4, EGA.BLACK);

      // Right sock (higher by 4px: iy + 21 .. iy + 25)
      buf.strokeRect(cx + 5, rightSockTop - 1, 6, 6, EGA.BLACK);
      buf.fillRect(cx + 6, rightSockTop, 4, 4, EGA.BRIGHT_WHITE);
      buf.hLine(cx + 6, rightSockTop + 1, 4, EGA.BLACK);
      buf.hLine(cx + 6, rightSockTop + 3, 4, EGA.BLACK);

      // --- Dark shoes on the pedals (right shoe 4px higher than left) ---
      const leftShoeY = leftSockTop + 5;   // iy + 30
      const rightShoeY = rightSockTop + 5; // iy + 26

      // Left shoe
      buf.fillRect(cx - 11, leftShoeY, 6, 3, EGA.BLACK);
      buf.hLine(cx - 10, leftShoeY, 4, EGA.DARK_GRAY);
      buf.setPixel(cx - 9, leftShoeY + 1, EGA.BRIGHT_WHITE); // sneaker lace glint

      // Right shoe
      buf.fillRect(cx + 5, rightShoeY, 6, 3, EGA.BLACK);
      buf.hLine(cx + 6, rightShoeY, 4, EGA.DARK_GRAY);
      buf.setPixel(cx + 8, rightShoeY + 1, EGA.BRIGHT_WHITE); // sneaker lace glint

      // --- Clear metal pedals directly beneath each shoe ---
      const leftPedalY = leftShoeY + 3;   // iy + 33
      const rightPedalY = rightShoeY + 3; // iy + 29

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
      // 9. Freddie's harlequin bodysuit: crisp, symmetrically centered
      // black-and-white vertical lozenges framed by a hairline black border.
      const mx = (iw - 1) / 2;
      const my = (ih - 1) / 2;
      const hw = 4.5; // Half-width of each diamond
      const hh = 6.5; // Half-height (tall harlequin lozenge proportions)

      for (let py = 0; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          const dx = (px - mx) / hw;
          const dy = (py - my) / hh;
          const u = Math.floor((dx + dy + 1) / 2);
          const v = Math.floor((dx - dy + 1) / 2);
          const isBlack = ((u + v) & 1) === 0;
          buf.setPixel(ix + px, iy + py, isBlack ? EGA.BLACK : EGA.BRIGHT_WHITE);
        }
      }

      // Clean monochrome inner frame so white diamonds stay distinct from the card border
      buf.strokeRect(ix, iy, iw, ih, EGA.BLACK);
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
