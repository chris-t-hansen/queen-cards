import { EgaBuffer, DitherPattern } from '../ega/framebuffer';
import { EGA, EgaColor } from '../ega/palette';
import { PortraitEmotion } from './roster';

export const PORTRAIT_W = 40;
export const PORTRAIT_H = 44;

/* ============================================================================
 * QUEEN CARDS — Sierra Hoyle-class portrait renderer (1989 EGA style)
 * ----------------------------------------------------------------------------
 * Techniques lifted straight from the original Hoyle Vol.1 portraits:
 *   - Hard-edged tone zones (NO noisy checkerboard inside the face)
 *   - 1px BLACK outline around the whole bust silhouette
 *   - 3-step skin ramps: highlight -> base -> shadow (+ deep shadow)
 *   - Eyes: 2-3px sclera, 1px pupil, dark upper-lid line, brows 3px above
 *   - Nose: negative-space bridge, 1px shadow columns, nostril dots, tip light
 *   - Hair: flat fill + darker accent runs + light 2x2 highlight blocks
 *   - Distinct bone structure per character (jaw/cheek/chin widths)
 *   - Personality details: wrinkles, freckles, lashes, blush, stubble
 * ========================================================================== */

/* ---------------------------------- tones --------------------------------- */

interface Dither {
  c1: EgaColor;
  c2: EgaColor;
  p: DitherPattern;
}
type Tone = EgaColor | Dither;

function tPx(buf: EgaBuffer, x: number, y: number, t: Tone): void {
  if (typeof t === 'number') buf.setPixel(x, y, t);
  else buf.setDitherPixel(x, y, t.c1, t.c2, t.p);
}
function tH(buf: EgaBuffer, x: number, y: number, len: number, t: Tone): void {
  for (let i = 0; i < len; i++) tPx(buf, x + i, y, t);
}
function tV(buf: EgaBuffer, x: number, y: number, len: number, t: Tone): void {
  for (let i = 0; i < len; i++) tPx(buf, x, y + i, t);
}
/** Dithered diagonal run — for hair strands / wrinkle strokes. */
function tDiag(buf: EgaBuffer, x: number, y: number, dx: number, len: number, t: Tone): void {
  const sx = dx >= 0 ? 1 : -1;
  for (let i = 0; i < len; i++) tPx(buf, x + sx * i, y + i, t);
}

/* ------------------------------ skin & hair ------------------------------- */

interface SkinRamp {
  base: Tone;
  hi: Tone;
  shade: Tone;
  deep: Tone;
}

const SKIN: Record<'salmon' | 'tan' | 'fair', SkinRamp> = {
  // Classic Sierra salmon — FLAT base, hard shadow zones (period authentic)
  salmon: {
    base: EGA.BRIGHT_RED,
    hi: { c1: EGA.BRIGHT_RED, c2: EGA.BRIGHT_WHITE, p: 'stipple25' },
    shade: EGA.RED,
    deep: { c1: EGA.RED, c2: EGA.BLACK, p: 'stipple25' },
  },
  // Deeper olive tone (Freddie) — same flat base, deeper shadow treatment
  tan: {
    base: EGA.BRIGHT_RED,
    hi: EGA.BRIGHT_RED,
    shade: EGA.RED,
    deep: { c1: EGA.RED, c2: EGA.BLACK, p: 'checker' },
  },
  // Lighter rosy tone (Roger, granny) — flat base, brighter highlights
  fair: {
    base: EGA.BRIGHT_RED,
    hi: { c1: EGA.BRIGHT_WHITE, c2: EGA.BRIGHT_RED, p: 'stipple75' },
    shade: EGA.BRIGHT_RED,
    deep: EGA.RED,
  },
};

interface HairPalette {
  base: EgaColor;
  shade: EgaColor; // darker accent runs (interior strands / under-shadow)
  hi: EgaColor; // lighter streak color
  glint: EgaColor; // brightest 1-2px sparkle
}

const HAIR: Record<'black' | 'brown' | 'blond' | 'gray', HairPalette> = {
  black: { base: EGA.BLACK, shade: EGA.BLACK, hi: EGA.DARK_GRAY, glint: EGA.LIGHT_GRAY },
  brown: { base: EGA.BROWN, shade: EGA.BLACK, hi: EGA.BRIGHT_YELLOW, glint: EGA.BRIGHT_YELLOW },
  blond: { base: EGA.BRIGHT_YELLOW, shade: EGA.BROWN, hi: EGA.BRIGHT_WHITE, glint: EGA.BRIGHT_WHITE },
  gray: { base: EGA.LIGHT_GRAY, shade: EGA.DARK_GRAY, hi: EGA.BRIGHT_WHITE, glint: EGA.BRIGHT_WHITE },
};

/* ------------------------------ character spec ----------------------------- */

type JawShape = 'round' | 'square' | 'pointed';
type BrowStyle = 'thick' | 'thin' | 'arched' | 'bushy' | 'blond';
type EyeStyle = 'hooded' | 'wide' | 'narrow' | 'soft';
type NoseStyle = 'prominent' | 'long' | 'small' | 'broad';
type MouthStyle = 'grin' | 'grin-teeth' | 'smile' | 'smirk' | 'stoic' | 'lipstick' | 'open';
type HairStyle =
  | 'slick'
  | 'slick-full'
  | 'mane'
  | 'big-curls'
  | 'short-curls'
  | 'bob'
  | 'shag'
  | 'feathered'
  | 'pigtails'
  | 'granny-wig'
  | 'fluffy'
  | 'swept';
type OutfitStyle =
  | 'tank'
  | 'yellow-jacket'
  | 'harlequin'
  | 'ruffle-shirt'
  | 'vest'
  | 'waistcoat'
  | 'cyan-vest'
  | 'glam-jacket'
  | 'polo'
  | 'pink-sweater'
  | 'blouse-bow'
  | 'bathrobe'
  | 'cardigan'
  | 'racing'
  | 'flash-tee'
  | 'king-robe'
  | 'athletic';

interface CharSpec {
  skin: 'salmon' | 'tan' | 'fair';
  cheekHalf: number; // half-width at cheekbones (px, full-size portrait)
  chinHalf: number; // half-width at chin
  jaw: JawShape;
  brow: BrowStyle;
  eye: EyeStyle;
  iris: EgaColor;
  nose: NoseStyle;
  mouth: MouthStyle;
  hair: HairStyle;
  hairColor: 'black' | 'brown' | 'blond' | 'gray';
  outfit: OutfitStyle;
  blush?: boolean;
  freckles?: boolean;
  lashes?: boolean;
  wrinkles?: 'none' | 'subtle' | 'heavy';
  beautyMark?: boolean;
  glasses?: 'round' | 'half'; // granny uses half-moon readers low on nose
  studdedBand?: boolean;
  earring?: boolean;
  headband?: boolean;
  curlers?: boolean;
  goggles?: boolean;
  aviators?: boolean;
  crown?: boolean;
}

const SPECS: Record<string, CharSpec> = {
  'live-aid-freddie': {
    skin: 'tan', cheekHalf: 10, chinHalf: 5, jaw: 'round',
    brow: 'thick', eye: 'hooded', iris: EGA.BLACK, nose: 'prominent', mouth: 'grin',
    hair: 'slick', hairColor: 'black', outfit: 'tank', studdedBand: true,
  },
  // Wembley '86: fuller quiff, arched regal brows, closed showman's smile —
  // clearly a different Freddie from the Live Aid '85 tank-top grin
  'wembley-freddie': {
    skin: 'tan', cheekHalf: 10, chinHalf: 5, jaw: 'round',
    brow: 'arched', eye: 'hooded', iris: EGA.BLACK, nose: 'prominent', mouth: 'smile',
    hair: 'slick-full', hairColor: 'black', outfit: 'yellow-jacket',
  },
  'glam-freddie': {
    skin: 'tan', cheekHalf: 10, chinHalf: 5, jaw: 'round',
    brow: 'thick', eye: 'hooded', iris: EGA.BLACK, nose: 'prominent', mouth: 'smile',
    hair: 'mane', hairColor: 'black', outfit: 'harlequin',
  },
  'flash-freddie': {
    skin: 'tan', cheekHalf: 10, chinHalf: 5, jaw: 'round',
    brow: 'thick', eye: 'hooded', iris: EGA.BLACK, nose: 'prominent', mouth: 'grin',
    hair: 'slick', hairColor: 'black', outfit: 'flash-tee',
  },
  'king-freddie': {
    skin: 'tan', cheekHalf: 10, chinHalf: 5, jaw: 'round',
    brow: 'thick', eye: 'hooded', iris: EGA.BLACK, nose: 'prominent', mouth: 'grin',
    hair: 'slick', hairColor: 'black', outfit: 'king-robe', crown: true,
  },
  'classic-brian': {
    skin: 'salmon', cheekHalf: 11, chinHalf: 6, jaw: 'round',
    brow: 'bushy', eye: 'soft', iris: EGA.BLUE, nose: 'long', mouth: 'smile',
    hair: 'big-curls', hairColor: 'black', outfit: 'ruffle-shirt',
  },
  'live-aid-brian': {
    skin: 'salmon', cheekHalf: 11, chinHalf: 6, jaw: 'round',
    brow: 'bushy', eye: 'soft', iris: EGA.BLUE, nose: 'long', mouth: 'smile',
    hair: 'short-curls', hairColor: 'black', outfit: 'vest',
  },
  'astro-brian': {
    skin: 'salmon', cheekHalf: 11, chinHalf: 6, jaw: 'round',
    brow: 'bushy', eye: 'soft', iris: EGA.BLUE, nose: 'long', mouth: 'smile',
    hair: 'short-curls', hairColor: 'gray', outfit: 'waistcoat',
    glasses: 'round', wrinkles: 'subtle',
  },
  'live-aid-roger': {
    skin: 'fair', cheekHalf: 9, chinHalf: 4, jaw: 'pointed',
    brow: 'blond', eye: 'narrow', iris: EGA.BLUE, nose: 'small', mouth: 'smirk',
    hair: 'shag', hairColor: 'blond', outfit: 'cyan-vest', aviators: true,
  },
  'glam-roger': {
    skin: 'fair', cheekHalf: 9, chinHalf: 4, jaw: 'pointed',
    brow: 'blond', eye: 'narrow', iris: EGA.BLUE, nose: 'small', mouth: 'smirk',
    hair: 'feathered', hairColor: 'blond', outfit: 'glam-jacket',
  },
  'cool-john': {
    skin: 'salmon', cheekHalf: 10, chinHalf: 6, jaw: 'square',
    brow: 'bushy', eye: 'narrow', iris: EGA.BLUE, nose: 'broad', mouth: 'stoic',
    hair: 'fluffy', hairColor: 'brown', outfit: 'polo',
  },
  'housewife-freddie': {
    skin: 'tan', cheekHalf: 9, chinHalf: 4, jaw: 'pointed',
    brow: 'arched', eye: 'wide', iris: EGA.BLACK, nose: 'small', mouth: 'lipstick',
    hair: 'bob', hairColor: 'black', outfit: 'pink-sweater',
    lashes: true, beautyMark: true, earring: true, blush: true,
  },
  'schoolgirl-roger': {
    skin: 'fair', cheekHalf: 9, chinHalf: 5, jaw: 'round',
    brow: 'arched', eye: 'wide', iris: EGA.BLUE, nose: 'small', mouth: 'lipstick',
    hair: 'pigtails', hairColor: 'blond', outfit: 'blouse-bow',
    freckles: true, lashes: true, blush: true,
  },
  'curlers-brian': {
    skin: 'salmon', cheekHalf: 11, chinHalf: 6, jaw: 'round',
    brow: 'bushy', eye: 'soft', iris: EGA.BLUE, nose: 'long', mouth: 'stoic',
    hair: 'short-curls', hairColor: 'black', outfit: 'bathrobe',
    curlers: true, glasses: 'round',
  },
  'granny-john': {
    skin: 'fair', cheekHalf: 10, chinHalf: 5, jaw: 'round',
    brow: 'bushy', eye: 'soft', iris: EGA.BLUE, nose: 'long', mouth: 'lipstick',
    hair: 'granny-wig', hairColor: 'gray', outfit: 'cardigan',
    wrinkles: 'heavy', glasses: 'half', blush: true,
  },
  'shorts-john': {
    skin: 'tan', cheekHalf: 10, chinHalf: 6, jaw: 'square',
    brow: 'bushy', eye: 'narrow', iris: EGA.BLUE, nose: 'broad', mouth: 'open',
    hair: 'fluffy', hairColor: 'brown', outfit: 'athletic', headband: true,
  },
  'car-roger': {
    skin: 'fair', cheekHalf: 9, chinHalf: 4, jaw: 'pointed',
    brow: 'blond', eye: 'narrow', iris: EGA.BLUE, nose: 'small', mouth: 'smirk',
    hair: 'swept', hairColor: 'blond', outfit: 'racing', goggles: true,
  },
};

/* -------------------------------- metrics --------------------------------- */

interface Metrics {
  cx: number;
  hairlineY: number;
  browY: number;
  eyeY: number;
  noseBottom: number;
  mouthY: number;
  chinY: number;
  shoulderY: number;
  bottom: number;
  cheekHalf: number;
  foreheadHalf: number;
  chinHalf: number;
  bustHalf: number;
  fine: boolean; // full-detail mode (opponent select grid)
}

function metrics(x: number, y: number, w: number, h: number, spec: CharSpec): Metrics {
  const compact = w < 36;
  const cx = x + (w >> 1);
  if (compact) {
    const cheek = Math.max(7, Math.round(spec.cheekHalf * 0.78));
    return {
      cx,
      hairlineY: y + 9,
      browY: y + 12,
      eyeY: y + 14,
      noseBottom: y + 19,
      mouthY: y + 21,
      chinY: y + 25,
      shoulderY: y + 27,
      bottom: y + h - 1,
      cheekHalf: cheek,
      foreheadHalf: cheek - 1,
      chinHalf: Math.max(3, spec.chinHalf - 2),
      bustHalf: (w >> 1) - 2,
      fine: false,
    };
  }
  return {
    cx,
    hairlineY: y + 12,
    browY: y + 16,
    eyeY: y + 19,
    noseBottom: y + 25,
    mouthY: y + 28,
    chinY: y + 32,
    shoulderY: y + 34,
    bottom: y + h - 2,
    cheekHalf: spec.cheekHalf,
    foreheadHalf: spec.cheekHalf - 2,
    chinHalf: spec.chinHalf,
    bustHalf: (w >> 1) - 2,
    fine: true,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Face half-width at normalized height t (0 = hairline, 1 = chin). */
function faceHalfWidth(M: Metrics, spec: CharSpec, t: number): number {
  const { foreheadHalf: f, cheekHalf: c, chinHalf: ch, jaw } = {
    ...M,
    ...spec,
  };
  if (t < 0.28) return Math.round(lerp(f, c, t / 0.28));
  const taperStart = jaw === 'square' ? 0.72 : jaw === 'pointed' ? 0.55 : 0.62;
  if (t < taperStart) return c;
  const u = (t - taperStart) / (1 - taperStart);
  return Math.round(lerp(c, ch, u * u));
}

/* ------------------------------ face painting ------------------------------ */

function drawFace(buf: EgaBuffer, M: Metrics, spec: CharSpec, skin: SkinRamp): void {
  const { cx, hairlineY, chinY } = M;
  const rows = chinY - hairlineY + 1;
  for (let r = 0; r < rows; r++) {
    const yy = hairlineY + r;
    const t = r / (rows - 1);
    const hw = faceHalfWidth(M, spec, t);
    // 1px black outline all around the face silhouette
    buf.setPixel(cx - hw - 1, yy, EGA.BLACK);
    buf.setPixel(cx + hw + 1, yy, EGA.BLACK);
    // base
    tH(buf, cx - hw, yy, hw * 2 + 1, skin.base);
    // hairline shadow across the top row
    if (r === 0) tH(buf, cx - hw, yy, hw * 2 + 1, skin.shade);
    else {
      // right-side shadow edge (light comes from viewer's left)
      const edgeShade = t > 0.7 ? 3 : t > 0.45 ? 2 : 1;
      tH(buf, cx + hw - edgeShade + 1, yy, edgeShade, skin.shade);
      // left edge stays lit
      if (t < 0.55) tPx(buf, cx - hw, yy, skin.hi);
      // temple shadows just below hairline
      if (r <= 3) {
        tPx(buf, cx - hw + 1, yy, skin.shade);
        tPx(buf, cx + hw - 1, yy, skin.shade);
      }
      // forehead highlight band
      if (r === 1 || r === 2) tH(buf, cx - 4, yy, 9, skin.hi);
      // jaw/chin shadow at the bottom
      if (r >= rows - 2) tH(buf, cx - hw + 1, yy, hw * 2 - 1, skin.shade);
    }
  }
  // brow-ridge shadow band across the forehead (Sierra always shades this)
  tH(buf, cx - 5, M.browY - 1, 11, skin.shade);
  tH(buf, cx - 6, M.browY - 1, 2, skin.shade);
  tH(buf, cx + 5, M.browY - 1, 2, skin.shade);
  // cheekbone shadow planes below the apples of the cheeks
  const cheekY = M.eyeY + 4;
  tH(buf, cx - M.cheekHalf + 1, cheekY, 2, skin.shade);
  tH(buf, cx - M.cheekHalf + 1, cheekY + 1, 3, skin.shade);
  tH(buf, cx - M.cheekHalf + 2, cheekY + 2, 2, skin.shade);
  tH(buf, cx + M.cheekHalf - 2, cheekY, 2, skin.shade);
  tH(buf, cx + M.cheekHalf - 3, cheekY + 1, 3, skin.shade);
  tH(buf, cx + M.cheekHalf - 3, cheekY + 2, 2, skin.shade);
  // under-nose shadow band
  tH(buf, cx - 2, M.noseBottom, 5, skin.shade);
  // cheek blush (soft red patches on the apples)
  if (spec.blush && M.fine) {
    const by = M.eyeY + 3;
    buf.setPixel(cx - M.cheekHalf + 3, by, EGA.RED);
    buf.setPixel(cx - M.cheekHalf + 4, by + 1, EGA.RED);
    buf.setPixel(cx + M.cheekHalf - 3, by, EGA.RED);
    buf.setPixel(cx + M.cheekHalf - 4, by + 1, EGA.RED);
  }
  // freckles (schoolgirl Roger)
  if (spec.freckles && M.fine) {
    buf.setPixel(cx - 5, M.noseBottom - 2, EGA.BROWN);
    buf.setPixel(cx - 3, M.noseBottom - 1, EGA.BROWN);
    buf.setPixel(cx + 4, M.noseBottom - 2, EGA.BROWN);
    buf.setPixel(cx + 2, M.noseBottom, EGA.BROWN);
    buf.setPixel(cx - 6, M.noseBottom + 1, EGA.BROWN);
    buf.setPixel(cx + 5, M.noseBottom + 1, EGA.BROWN);
  }
  // wrinkles
  if (spec.wrinkles === 'heavy' && M.fine) {
    // forehead furrows
    tH(buf, cx - 4, hairlineY + 3, 8, skin.shade);
    tH(buf, cx - 3, hairlineY + 5, 6, skin.shade);
    // crow's feet + under-eye bags drawn with eyes; nasolabial folds here
    tDiag(buf, cx - 5, M.noseBottom - 2, -1, 3, skin.shade);
    tDiag(buf, cx + 6, M.noseBottom - 2, 1, 3, skin.shade);
    // chin crease
    tH(buf, cx - 2, chinY - 2, 5, skin.shade);
  } else if (spec.wrinkles === 'subtle' && M.fine) {
    tH(buf, cx - 3, hairlineY + 4, 7, skin.shade);
    tDiag(buf, cx - 5, M.noseBottom - 1, -1, 2, skin.shade);
    tDiag(buf, cx + 6, M.noseBottom - 1, 1, 2, skin.shade);
  }
  // beauty mark (housewife Freddie)
  if (spec.beautyMark && M.fine) buf.setPixel(cx + 4, M.mouthY + 1, EGA.BLACK);
}

/* -------------------------------- features --------------------------------- */

function drawBrow(
  buf: EgaBuffer,
  M: Metrics,
  spec: CharSpec,
  ex: number,
  side: -1 | 1,
  emotion: PortraitEmotion
): void {
  const { browY } = M;
  let color: EgaColor = EGA.BLACK;
  if (spec.brow === 'blond') color = EGA.BROWN;
  if (spec.brow === 'bushy' && spec.hairColor === 'gray') color = EGA.LIGHT_GRAY;
  // brows live on browY..browY+1 ONLY — they must never reach the lid line
  let yOuter = browY;
  let yInner = browY;
  let thick = spec.brow === 'bushy' || spec.brow === 'thick' ? 2 : 1;
  let len = spec.brow === 'bushy' || spec.brow === 'thick' ? 5 : 4;
  if (emotion === 'angry') {
    yOuter = browY - 1;
    yInner = browY + 1; // inner end jams down toward the nose
  } else if (emotion === 'hurt') {
    yOuter = browY + 1;
    yInner = browY - 1; // inner end lifts, pleading
  } else if (emotion === 'shocked') {
    yOuter = browY - 3;
    yInner = browY - 3;
  } else if (spec.brow === 'arched') {
    yOuter = browY;
    yInner = browY - 1;
  } else if (spec.brow === 'thick') {
    yOuter = browY;
    yInner = browY + 1;
  }
  const ox = ex - side * 2;
  const ix = ex + side * 2;
  buf.line(ox, yOuter, ix, yInner, color);
  if (thick === 2) buf.line(ox, yOuter + 1, ix, yInner + 1, color);
}

function drawEye(
  buf: EgaBuffer,
  M: Metrics,
  spec: CharSpec,
  ex: number,
  side: -1 | 1,
  emotion: PortraitEmotion,
  skin: SkinRamp
): void {
  const { eyeY, fine } = M;
  const scleraW = fine ? 3 : 2;
  const x0 = ex - (scleraW >> 1);
  // upper lid line (dark, defines the eye)
  tH(buf, x0 - 1, eyeY - 1, scleraW + 2, EGA.BLACK);
  if (spec.eye === 'hooded' && fine) tH(buf, x0, eyeY - 2, scleraW, skin.shade);
  // sclera
  let scleraTone: Tone = EGA.LIGHT_GRAY;
  if (spec.eye === 'wide') scleraTone = EGA.BRIGHT_WHITE;
  const rows = emotion === 'angry' ? 1 : 2;
  const ew = emotion === 'shocked' ? scleraW + 1 : scleraW; // wide-eyed shock
  for (let r = 0; r < rows; r++) tH(buf, x0, eyeY + r, ew, scleraTone);
  // pupil centered in the sclera
  const px = ex;
  buf.setPixel(px, eyeY, spec.iris);
  if (rows > 1) buf.setPixel(px, eyeY + 1, spec.iris);
  if (spec.eye === 'wide' && fine && emotion !== 'angry') {
    buf.setPixel(px - 1, eyeY, EGA.BRIGHT_WHITE); // glint (same side on both eyes)
  }
  // lower lid
  tH(buf, x0, eyeY + rows, scleraW, skin.shade);
  // lashes (feminine outer flick — single pixel)
  if (spec.lashes && fine && emotion !== 'shocked') {
    buf.setPixel(ex - side * 2, eyeY - 1, EGA.BLACK);
  }
  // under-eye bags for the elderly
  if (spec.wrinkles === 'heavy' && fine) {
    tH(buf, x0, eyeY + 3, scleraW, skin.shade);
  }
  drawBrow(buf, M, spec, ex, side, emotion);
}

function drawEyes(
  buf: EgaBuffer,
  M: Metrics,
  spec: CharSpec,
  emotion: PortraitEmotion,
  skin: SkinRamp
): void {
  const dx = M.fine ? 4 : 3;
  drawEye(buf, M, spec, M.cx - dx, -1, emotion, skin);
  drawEye(buf, M, spec, M.cx + dx, 1, emotion, skin);
  // aviators / goggles sit over the eyes
  if (spec.aviators) drawAviators(buf, M);
  else if (spec.goggles) drawGoggles(buf, M);
  else if (spec.glasses === 'round') drawRoundGlasses(buf, M);
}

function drawAviators(buf: EgaBuffer, M: Metrics): void {
  const { cx, eyeY, fine } = M;
  const dx = fine ? 4 : 3;
  const w = fine ? 5 : 4;
  for (const s of [-1, 1] as const) {
    const x0 = cx + s * dx - (w >> 1);
    buf.fillRect(x0, eyeY - 1, w, 3, EGA.BLACK);
    // silver top rim glint
    buf.hLine(x0, eyeY - 1, w, EGA.LIGHT_GRAY);
    // cyan reflection streak
    buf.setPixel(x0 + 1, eyeY, EGA.BRIGHT_CYAN);
  }
  buf.hLine(cx - 1, eyeY - 1, 2, EGA.BLACK); // bridge
  tH(buf, cx - M.cheekHalf, eyeY, 2, EGA.BLACK); // temple arms
  tH(buf, cx + M.cheekHalf - 1, eyeY, 2, EGA.BLACK);
}

function drawGoggles(buf: EgaBuffer, M: Metrics): void {
  const { cx, eyeY, fine } = M;
  const dx = fine ? 4 : 3;
  const w = fine ? 7 : 6;
  const h = fine ? 5 : 4;
  for (const s of [-1, 1] as const) {
    const x0 = cx + s * dx - (w >> 1);
    buf.strokeRect(x0, eyeY - 1, w, h, EGA.BROWN);
    buf.fillRect(x0 + 1, eyeY, w - 2, h - 2, EGA.BRIGHT_CYAN);
    buf.setPixel(x0 + 1, eyeY, EGA.BRIGHT_WHITE); // glass glint
    buf.setPixel(cx + s * dx, eyeY + 1, EGA.BLACK); // pupil behind glass
  }
  buf.hLine(cx - 1, eyeY, 2, EGA.BROWN);
}

function drawRoundGlasses(buf: EgaBuffer, M: Metrics): void {
  const { cx, eyeY, fine } = M;
  const dx = fine ? 4 : 3;
  const w = fine ? 6 : 5;
  const h = fine ? 5 : 4;
  for (const s of [-1, 1] as const) {
    const x0 = cx + s * dx - (w >> 1);
    buf.strokeRect(x0, eyeY - 1, w, h, EGA.BLACK);
    // lens tint + diagonal window reflection
    buf.setDitherPixel(x0 + 1, eyeY + 1, EGA.LIGHT_GRAY, EGA.BRIGHT_WHITE, 'checker');
    buf.setPixel(x0 + 2, eyeY, EGA.BRIGHT_WHITE);
    buf.setPixel(x0 + 3, eyeY + 1, EGA.BRIGHT_WHITE);
  }
  buf.hLine(cx - 1, eyeY, 2, EGA.BLACK);
}

function drawNose(buf: EgaBuffer, M: Metrics, spec: CharSpec, skin: SkinRamp): void {
  const { cx, eyeY, noseBottom } = M;
  const top = eyeY + 2;
  const dx = spec.nose === 'broad' ? 3 : 2;
  const len = noseBottom - 1 - top;
  // side shadow columns (negative-space bridge — Sierra technique)
  tV(buf, cx - dx, top, len, skin.shade);
  tV(buf, cx + dx, top, len, skin.shade);
  if (spec.nose === 'prominent' || spec.nose === 'long') {
    // slightly longer inner shadow + lit bridge
    tV(buf, cx, top + 1, len - 1, skin.hi);
    tV(buf, cx - dx + 1, noseBottom - 2, 2, skin.shade);
  }
  // nostril dots
  buf.setPixel(cx - dx, noseBottom - 1, EGA.BLACK);
  buf.setPixel(cx + dx, noseBottom - 1, EGA.BLACK);
  if (spec.nose === 'broad') {
    buf.setPixel(cx - dx + 1, noseBottom - 1, EGA.BLACK);
    buf.setPixel(cx + dx - 1, noseBottom - 1, EGA.BLACK);
  }
  // tip highlight
  tH(buf, cx - 1, noseBottom - 1, 2, skin.hi);
}

function drawMustache(
  buf: EgaBuffer,
  M: Metrics,
  style: 'freddie' | 'trim',
  color: EgaColor
): void {
  const { cx, mouthY, fine } = M;
  const half = style === 'freddie' ? (fine ? 5 : 4) : (fine ? 4 : 3);
  const my = mouthY - 1;
  // main body
  buf.fillRect(cx - half, my - 1, half * 2 + 1, 2, color);
  // philtrum notch at top center
  buf.setPixel(cx, my - 1, EGA.BRIGHT_RED);
  // drooping corners
  buf.setPixel(cx - half - 1, my, color);
  buf.setPixel(cx + half + 1, my, color);
  // strand texture + underside shadow
  if (fine) {
    buf.setPixel(cx - 3, my - 1, EGA.DARK_GRAY);
    buf.setPixel(cx + 2, my, EGA.DARK_GRAY);
    tH(buf, cx - half + 1, my + 1, half * 2 - 1, EGA.RED);
  }
}

function drawMouth(buf: EgaBuffer, M: Metrics, spec: CharSpec, skin: SkinRamp): void {
  const { cx, mouthY } = M;
  switch (spec.mouth) {
    case 'grin': {
      // wide smile line, corners up, lower lip light + shadow
      tH(buf, cx - 3, mouthY, 6, EGA.BLACK);
      buf.setPixel(cx - 4, mouthY - 1, EGA.BLACK);
      buf.setPixel(cx + 3, mouthY - 1, EGA.BLACK);
      tH(buf, cx - 2, mouthY + 1, 5, skin.hi);
      tPx(buf, cx, mouthY + 2, skin.shade);
      break;
    }
    case 'grin-teeth': {
      // big confident grin with white teeth (under a mustache)
      tH(buf, cx - 3, mouthY + 1, 7, EGA.BRIGHT_WHITE);
      tH(buf, cx - 3, mouthY, 7, EGA.BLACK); // dark frame above teeth
      buf.setPixel(cx - 4, mouthY + 1, EGA.BLACK);
      buf.setPixel(cx + 4, mouthY + 1, EGA.BLACK);
      buf.setPixel(cx - 1, mouthY + 1, EGA.LIGHT_GRAY);
      buf.setPixel(cx + 1, mouthY + 1, EGA.LIGHT_GRAY);
      tH(buf, cx - 2, mouthY + 2, 5, EGA.BLACK); // dark line below teeth
      break;
    }
    case 'smile': {
      tH(buf, cx - 3, mouthY, 6, EGA.BLACK);
      buf.setPixel(cx - 4, mouthY, EGA.BLACK);
      buf.setPixel(cx + 3, mouthY, EGA.BLACK);
      tH(buf, cx - 2, mouthY + 1, 4, skin.hi);
      break;
    }
    case 'smirk': {
      // asymmetric half-smile (Roger's trademark)
      tH(buf, cx - 3, mouthY, 5, EGA.BLACK);
      buf.setPixel(cx + 2, mouthY - 1, EGA.BLACK);
      buf.setPixel(cx + 3, mouthY - 1, EGA.BLACK);
      tH(buf, cx - 1, mouthY + 1, 3, skin.hi);
      break;
    }
    case 'stoic': {
      tH(buf, cx - 3, mouthY, 6, EGA.BLACK);
      tPx(buf, cx - 4, mouthY + 1, skin.shade);
      tPx(buf, cx + 4, mouthY + 1, skin.shade);
      break;
    }
    case 'lipstick': {
      // painted lips with cupid's bow
      tH(buf, cx - 3, mouthY, 7, EGA.BRIGHT_RED);
      buf.setPixel(cx, mouthY - 1, EGA.BRIGHT_RED); // bow peak
      tH(buf, cx - 3, mouthY + 1, 7, EGA.RED);
      tH(buf, cx - 2, mouthY + 2, 5, EGA.BRIGHT_RED);
      buf.setPixel(cx - 2, mouthY + 2, EGA.BRIGHT_WHITE); // wet glint
      buf.setPixel(cx - 4, mouthY + 1, EGA.BLACK); // corners
      buf.setPixel(cx + 4, mouthY + 1, EGA.BLACK);
      break;
    }
    case 'open': {
      // laughing open mouth
      buf.fillRect(cx - 3, mouthY, 7, 3, EGA.BLACK);
      tH(buf, cx - 2, mouthY, 5, EGA.BRIGHT_WHITE); // teeth
      tH(buf, cx - 2, mouthY + 2, 5, EGA.RED); // lower lip/tongue
      break;
    }
  }
}

/** Emotion overrides for mouth (angry grit / hurt frown / shocked O). */
function drawEmotionMouth(
  buf: EgaBuffer,
  M: Metrics,
  emotion: PortraitEmotion,
  hasStache: boolean
): void {
  const { cx, mouthY } = M;
  const off = hasStache ? 2 : 0;
  if (emotion === 'angry') {
    // gritted teeth with red gums above
    buf.fillRect(cx - 3, mouthY + off, 7, 2, EGA.BRIGHT_WHITE);
    buf.strokeRect(cx - 3, mouthY + off, 7, 2, EGA.BLACK);
    buf.vLine(cx - 1, mouthY + off, 2, EGA.BLACK);
    buf.vLine(cx + 1, mouthY + off, 2, EGA.BLACK);
    tH(buf, cx - 3, mouthY + off - 1, 7, EGA.RED);
    // comic anger vein + flush on the temple
    buf.setPixel(M.cx + M.cheekHalf - 3, M.browY - 2, EGA.RED);
    buf.setPixel(M.cx + M.cheekHalf - 2, M.browY - 1, EGA.RED);
    buf.setPixel(M.cx + M.cheekHalf - 4, M.browY - 1, EGA.BRIGHT_RED);
  } else if (emotion === 'hurt') {
    // downturned frown + glistening tear on the left cheek
    tH(buf, cx - 2, mouthY + off, 5, EGA.BLACK);
    buf.setPixel(cx - 3, mouthY + off + 1, EGA.BLACK);
    buf.setPixel(cx + 3, mouthY + off + 1, EGA.BLACK);
    buf.setPixel(M.cx - 6, M.eyeY + 3, EGA.BRIGHT_CYAN);
    buf.setPixel(M.cx - 6, M.eyeY + 4, EGA.BRIGHT_CYAN);
    buf.setPixel(M.cx - 6, M.eyeY + 5, EGA.BRIGHT_WHITE);
  } else if (emotion === 'shocked') {
    // wide-open O mouth with visible inner mouth
    buf.fillEllipse(cx, mouthY + off, 2, 2, EGA.BLACK);
    buf.fillEllipse(cx, mouthY + off, 1, 1, EGA.RED);
  }
}

/* --------------------------------- hair ------------------------------------ */

/** Back hair mass drawn BEFORE the face (long styles, manes, pigtails). */
function drawBackHair(buf: EgaBuffer, M: Metrics, spec: CharSpec): void {
  const { cx, hairlineY, chinY, cheekHalf } = M;
  const h = HAIR[spec.hairColor];
  switch (spec.hair) {
    case 'mane': {
      // 70s Freddie: huge dark mane down to the shoulders
      buf.fillEllipse(cx, hairlineY + 4, 13, 13, h.base);
      // wavy outer bumps
      for (const [bx, by] of [
        [cx - 13, hairlineY - 2],
        [cx - 12, hairlineY + 8],
        [cx - 9, hairlineY + 15],
        [cx + 13, hairlineY - 2],
        [cx + 12, hairlineY + 8],
        [cx + 9, hairlineY + 15],
      ] as const) {
        buf.fillCircle(bx, by, 4, h.base);
      }
      // interior shadow strands
      tV(buf, cx - 9, hairlineY + 2, 12, h.shade);
      tV(buf, cx + 9, hairlineY + 2, 12, h.shade);
      tDiag(buf, cx - 6, chinY - 2, -1, 4, h.shade);
      tDiag(buf, cx + 7, chinY - 4, 1, 4, h.shade);
      break;
    }
    case 'feathered': {
      // long feathered blond mane
      buf.fillEllipse(cx, hairlineY + 5, 12, 14, h.base);
      for (const [bx, by] of [
        [cx - 12, hairlineY + 6],
        [cx - 10, hairlineY + 14],
        [cx + 12, hairlineY + 6],
        [cx + 10, hairlineY + 14],
      ] as const) {
        buf.fillCircle(bx, by, 4, h.base);
      }
      // brown under-shadow + flowing strand lines
      tV(buf, cx - 8, hairlineY + 6, 14, h.shade);
      tV(buf, cx + 8, hairlineY + 6, 14, h.shade);
      tDiag(buf, cx - 10, hairlineY + 4, -1, 8, h.shade);
      tDiag(buf, cx + 10, hairlineY + 4, 1, 8, h.shade);
      tDiag(buf, cx - 6, chinY - 4, -1, 5, h.shade);
      tDiag(buf, cx + 6, chinY - 4, 1, 5, h.shade);
      if (M.fine) {
        buf.fillRect(cx - 6, hairlineY - 5, 2, 2, h.hi);
        buf.fillRect(cx + 3, hairlineY - 4, 2, 2, h.hi);
      }
      break;
    }
    case 'pigtails': {
      // pigtail bundles sticking out at the sides
      buf.fillEllipse(cx - 12, hairlineY + 2, 4, 7, h.base);
      buf.fillEllipse(cx + 12, hairlineY + 2, 4, 7, h.base);
      tV(buf, cx - 12, hairlineY - 2, 7, h.shade);
      tV(buf, cx + 12, hairlineY - 2, 7, h.shade);
      break;
    }
    case 'shag': {
      // messy blond shag behind the head
      buf.fillEllipse(cx, hairlineY, 11, 10, h.base);
      tV(buf, cx - 8, hairlineY + 2, 8, h.shade);
      tV(buf, cx + 8, hairlineY + 2, 8, h.shade);
      buf.fillCircle(cx - 10, chinY - 6, 3, h.base);
      buf.fillCircle(cx + 10, chinY - 6, 3, h.base);
      break;
    }
    case 'granny-wig': {
      // silver updo bun
      buf.fillCircle(cx, hairlineY - 8, 4, h.base);
      buf.setDitherPixel(cx - 2, hairlineY - 10, h.hi, h.base, 'checker');
      buf.setPixel(cx - 3, hairlineY - 9, h.hi);
      // side curl clusters at the ears
      for (const s of [-1, 1] as const) {
        buf.fillCircle(cx + s * (cheekHalf + 2), hairlineY + 4, 3, h.base);
        buf.fillCircle(cx + s * (cheekHalf + 3), hairlineY + 8, 2, h.base);
        buf.setPixel(cx + s * (cheekHalf + 2), hairlineY + 3, h.shade);
      }
      break;
    }
    case 'big-curls': {
      // TOWERING poodle perm: crown curls raised 2 rows, 4 fat bumps, side
      // wings flaring past the ears, and (see drawSideCurtains) curl curtains
      // that hang all the way down to the shoulders — Brian's 70s hair was
      // wider than his shoulders!
      const rTop = M.fine ? 5 : 4;
      const bumps: Array<[number, number, number]> = [
        // crown dome — taller and wider than before
        [cx - 9, hairlineY - (M.fine ? 6 : 4), rTop],
        [cx - 3, hairlineY - (M.fine ? 7 : 5), rTop],
        [cx + 4, hairlineY - (M.fine ? 7 : 5), rTop],
        [cx + 10, hairlineY - (M.fine ? 6 : 4), rTop],
        // wide side wings flaring past the ears
        [cx - (M.fine ? 13 : 11), hairlineY - 2, 4],
        [cx + (M.fine ? 13 : 11), hairlineY - 2, 4],
        // temple wings hugging the hairline corners
        [cx - cheekHalf - 3, hairlineY + 1, 4],
        [cx + cheekHalf + 3, hairlineY + 1, 4],
        // inner ear locks
        [cx - cheekHalf - 2, hairlineY + 4, 4],
        [cx + cheekHalf + 2, hairlineY + 4, 4],
        // outer ear cluster (the curtains below take over from here)
        [cx - cheekHalf - 4, hairlineY + 7, 3],
        [cx + cheekHalf + 4, hairlineY + 7, 3],
      ];
      for (const [bx, by, r] of bumps) buf.fillCircle(bx, by, r, h.base);
      // dark-gray curl separators so each curl reads individually
      if (M.fine) {
        buf.setPixel(cx - 11, hairlineY - 6, h.hi);
        buf.setPixel(cx - 9, hairlineY - 9, h.hi);
        buf.setPixel(cx - 4, hairlineY - 10, h.glint);
        buf.setPixel(cx - 3, hairlineY - 9, h.hi);
        buf.setPixel(cx + 3, hairlineY - 9, h.hi);
        buf.setPixel(cx + 4, hairlineY - 10, h.glint);
        buf.setPixel(cx + 9, hairlineY - 8, h.hi);
        buf.setPixel(cx - 14, hairlineY - 3, h.hi);
        buf.setPixel(cx + 13, hairlineY - 4, h.hi);
        buf.setPixel(cx - 13, hairlineY - 6, h.hi);
        buf.setPixel(cx + 12, hairlineY - 7, h.hi);
        // glints inside the side clusters so the black mass reads as curls
        buf.setPixel(cx - cheekHalf - 3, hairlineY + 2, h.hi);
        buf.setPixel(cx + cheekHalf + 2, hairlineY + 2, h.hi);
        buf.setPixel(cx - cheekHalf - 4, hairlineY + 6, h.hi);
        buf.setPixel(cx + cheekHalf + 3, hairlineY + 6, h.hi);
      }
      break;
    }
    case 'short-curls': {
      // curly dome with real bulk beside the face (Live Aid-era Brian):
      // taller 4-bump crown, wide temple tufts and a chunky ear lock; the
      // shoulder-length side curtains (drawn later) complete the silhouette
      const rTop = M.fine ? 4 : 4;
      const bumps: Array<[number, number, number]> = [
        [cx - 8, hairlineY - (M.fine ? 5 : 4), rTop],
        [cx - 2, hairlineY - (M.fine ? 6 : 4), rTop],
        [cx + 4, hairlineY - (M.fine ? 6 : 4), rTop],
        [cx + 10, hairlineY - (M.fine ? 5 : 4), rTop],
        // side wings
        [cx - (M.fine ? 12 : 10), hairlineY - 1, 3],
        [cx + (M.fine ? 12 : 10), hairlineY - 1, 3],
        // temple tufts
        [cx - cheekHalf - 3, hairlineY + 1, 3],
        [cx + cheekHalf + 3, hairlineY + 1, 3],
        // ear lock (fat, for side bulk)
        [cx - cheekHalf - 2, hairlineY + 5, 4],
        [cx + cheekHalf + 2, hairlineY + 5, 4],
        // outer ear cluster (the curtains below take over from here)
        [cx - cheekHalf - 4, hairlineY + 8, 3],
        [cx + cheekHalf + 4, hairlineY + 8, 3],
      ];
      for (const [bx, by, r] of bumps) buf.fillCircle(bx, by, r, h.base);
      // gray curls read as one flat mass without interior strand texture
      // (black hair reads by silhouette; LIGHT_GRAY needs dark accents)
      if (spec.hairColor === 'gray') {
        tV(buf, cx - cheekHalf - 4, hairlineY + 2, 9, h.shade);
        tV(buf, cx + cheekHalf + 4, hairlineY + 2, 9, h.shade);
        tV(buf, cx - cheekHalf - 2, hairlineY + 8, 6, h.shade);
        tV(buf, cx + cheekHalf + 2, hairlineY + 8, 6, h.shade);
        tDiag(buf, cx - cheekHalf - 2, hairlineY, -1, 5, h.shade);
        tDiag(buf, cx + cheekHalf + 1, hairlineY, 1, 5, h.shade);
      }
      if (M.fine) {
        buf.setPixel(cx - 9, hairlineY - 7, h.hi);
        buf.setPixel(cx - 4, hairlineY - 8, h.hi);
        buf.setPixel(cx + 3, hairlineY - 8, h.glint);
        buf.setPixel(cx + 9, hairlineY - 7, h.hi);
        // glints inside the side clusters
        buf.setPixel(cx - cheekHalf - 2, hairlineY + 2, h.hi);
        buf.setPixel(cx + cheekHalf + 1, hairlineY + 2, h.hi);
        buf.setPixel(cx - cheekHalf - 3, hairlineY + 7, h.hi);
        buf.setPixel(cx + cheekHalf + 2, hairlineY + 7, h.hi);
      }
      break;
    }
    case 'bob': {
      // black bob swinging to the jaw
      buf.fillEllipse(cx, hairlineY - 3, 11, 8, h.base);
      buf.fillRect(cx - 12, hairlineY - 2, 3, chinY - hairlineY - 2, h.base);
      buf.fillRect(cx + 9, hairlineY - 2, 3, chinY - hairlineY - 2, h.base);
      buf.setPixel(cx - 12, chinY - 3, h.shade);
      buf.setPixel(cx + 11, chinY - 3, h.shade);
      tV(buf, cx - 10, hairlineY, 8, h.shade);
      tV(buf, cx + 10, hairlineY, 8, h.shade);
      break;
    }
    default:
      break;
  }
}

/** Front hair (fringe/hairline/top) drawn AFTER the face. */
function drawFrontHair(buf: EgaBuffer, M: Metrics, spec: CharSpec, skin: SkinRamp): void {
  const { cx, hairlineY, fine } = M;
  const h = HAIR[spec.hairColor];
  switch (spec.hair) {
    case 'slick': {
      // short slicked-back 80s hair, ~8 rows tall, forehead fully visible
      buf.fillEllipse(cx, hairlineY - 4, 10, 6, h.base);
      buf.fillRect(cx - 10, hairlineY - 4, 21, 4, h.base);
      // hairline edge: straight with a 1px widow's peak, temples receding
      tH(buf, cx - 8, hairlineY, 17, h.base);
      buf.fillRect(cx - 1, hairlineY, 2, 2, h.base);
      tPx(buf, cx - 8, hairlineY, skin.base);
      tPx(buf, cx + 8, hairlineY, skin.base);
      // sideburns
      tV(buf, cx - 10, hairlineY, 4, h.base);
      tV(buf, cx + 10, hairlineY, 4, h.base);
      // pomade sheen sweep
      if (fine) {
        buf.hLine(cx - 5, hairlineY - 5, 4, h.hi);
        buf.setPixel(cx - 3, hairlineY - 6, h.hi);
        buf.setPixel(cx + 4, hairlineY - 4, h.glint);
        buf.setPixel(cx + 1, hairlineY - 5, h.hi);
      }
      break;
    }
    case 'slick-full': {
      // Wembley '86 quiff: same clean silhouette as 'slick' but noticeably
      // taller and fuller on top — the Magic Tour pompadour
      buf.fillEllipse(cx, hairlineY - 5, 10, 7, h.base);
      buf.fillRect(cx - 10, hairlineY - 5, 21, 5, h.base);
      buf.fillRect(cx - 3, hairlineY - 9, 7, 3, h.base); // lifted front sweep
      // hairline edge: straight with a 1px widow's peak, temples receding
      tH(buf, cx - 8, hairlineY, 17, h.base);
      buf.fillRect(cx - 1, hairlineY, 2, 2, h.base);
      tPx(buf, cx - 8, hairlineY, skin.base);
      tPx(buf, cx + 8, hairlineY, skin.base);
      // sideburns
      tV(buf, cx - 10, hairlineY, 4, h.base);
      tV(buf, cx + 10, hairlineY, 4, h.base);
      // pomade sheen sweep higher up the quiff
      if (fine) {
        buf.hLine(cx - 4, hairlineY - 7, 4, h.hi);
        buf.setPixel(cx - 2, hairlineY - 8, h.hi);
        buf.setPixel(cx + 4, hairlineY - 5, h.glint);
        buf.setPixel(cx + 1, hairlineY - 6, h.hi);
        buf.setPixel(cx + 6, hairlineY - 7, h.hi);
      }
      break;
    }
    case 'mane': {
      // center-part fringe wings over the forehead
      buf.fillEllipse(cx, hairlineY - 4, 10, 6, h.base);
      tDiag(buf, cx - 2, hairlineY - 3, -1, 4, h.base);
      tDiag(buf, cx + 2, hairlineY - 3, 1, 4, h.base);
      tPx(buf, cx, hairlineY - 3, skin.base);
      tPx(buf, cx, hairlineY - 2, skin.base);
      if (fine) {
        buf.setPixel(cx - 6, hairlineY - 5, h.hi);
        buf.setPixel(cx - 5, hairlineY - 6, h.glint);
        buf.setPixel(cx + 5, hairlineY - 5, h.hi);
      }
      break;
    }
    case 'big-curls':
    case 'short-curls': {
      // curls hanging lightly over the hairline (1-2 rows max); crown dome
      // widened to rx 12 and raised so it caps the temples and adds height
      const isBig = spec.hair === 'big-curls';
      if (fine) {
        buf.fillEllipse(cx, hairlineY - 5, isBig ? 12 : 11, isBig ? 8 : 7, h.base);
      } else {
        // compact (in-game) busts: keep the extra height OFF the menu bar
        buf.fillEllipse(cx, hairlineY - 4, isBig ? 11 : 10, 6, h.base);
      }
      for (const [bx, by] of [
        [cx - 7, hairlineY - 2],
        [cx - 2, hairlineY - 1],
        [cx + 3, hairlineY - 2],
        [cx + 8, hairlineY - 3],
      ] as const) {
        buf.fillCircle(bx, by, 2, h.base);
      }
      if (isBig) {
        buf.fillCircle(cx - 5, hairlineY, 2, h.base);
        buf.fillCircle(cx + 5, hairlineY, 2, h.base);
        // temple fringe curls filling the hairline corners
        buf.fillCircle(cx - 10, hairlineY - 1, 2, h.base);
        buf.fillCircle(cx + 10, hairlineY - 1, 2, h.base);
      }
      if (fine) {
        buf.setPixel(cx - 4, hairlineY - 6, h.hi);
        buf.setPixel(cx + 4, hairlineY - 6, h.hi);
        buf.setPixel(cx - 9, hairlineY - 4, h.hi);
        buf.setPixel(cx + 9, hairlineY - 4, h.hi);
      }
      break;
    }
    case 'bob': {
      // straight blunt fringe (2 rows) with notches
      buf.fillEllipse(cx, hairlineY - 4, 10, 6, h.base);
      buf.fillRect(cx - 9, hairlineY - 2, 19, 2, h.base);
      tPx(buf, cx - 4, hairlineY, skin.base);
      tPx(buf, cx + 3, hairlineY, skin.base);
      // shine band across the crown
      if (fine) {
        buf.hLine(cx - 6, hairlineY - 5, 5, h.hi);
        buf.hLine(cx - 3, hairlineY - 6, 4, h.glint);
        buf.setPixel(cx + 5, hairlineY - 5, h.hi);
      }
      break;
    }
    case 'shag': {
      // jagged blond fringe
      buf.fillEllipse(cx, hairlineY - 4, 9, 6, h.base);
      buf.fillRect(cx - 8, hairlineY - 2, 17, 2, h.base);
      tPx(buf, cx - 6, hairlineY, skin.base);
      tPx(buf, cx - 1, hairlineY, skin.base);
      tPx(buf, cx + 4, hairlineY, skin.base);
      if (fine) {
        buf.fillRect(cx - 5, hairlineY - 5, 2, 2, h.hi);
        buf.fillRect(cx + 2, hairlineY - 4, 2, 2, h.glint);
      }
      break;
    }
    case 'feathered': {
      // feathered fringe brushing the brows
      buf.fillEllipse(cx, hairlineY - 4, 9, 6, h.base);
      tDiag(buf, cx - 7, hairlineY - 3, -1, 4, h.base);
      tDiag(buf, cx + 8, hairlineY - 3, 1, 4, h.base);
      buf.fillRect(cx - 5, hairlineY - 1, 4, 2, h.base);
      buf.fillRect(cx + 2, hairlineY - 1, 4, 2, h.base);
      buf.setPixel(cx - 1, hairlineY, h.shade);
      buf.setPixel(cx + 1, hairlineY, h.shade);
      if (fine) {
        buf.fillRect(cx - 6, hairlineY - 6, 2, 2, h.hi);
        buf.setPixel(cx + 5, hairlineY - 5, h.glint);
      }
      break;
    }
    case 'pigtails': {
      // smooth cap with center part
      buf.fillEllipse(cx, hairlineY - 4, 9, 6, h.base);
      tV(buf, cx, hairlineY - 4, 4, h.shade); // part line
      buf.fillRect(cx - 8, hairlineY - 1, 3, 2, h.base);
      buf.fillRect(cx + 5, hairlineY - 1, 3, 2, h.base);
      if (fine) {
        buf.setPixel(cx - 5, hairlineY - 5, h.hi);
        buf.setPixel(cx + 4, hairlineY - 6, h.glint);
      }
      // magenta bows where the pigtails sprout
      for (const s of [-1, 1] as const) {
        const bx = cx + s * 11;
        const by = hairlineY - 4;
        buf.fillRect(bx - 2, by, 5, 3, EGA.BRIGHT_MAGENTA);
        buf.setPixel(bx, by + 1, EGA.RED);
        buf.setPixel(bx - 2, by - 1, EGA.BRIGHT_MAGENTA);
        buf.setPixel(bx + 2, by - 1, EGA.BRIGHT_MAGENTA);
      }
      break;
    }
    case 'granny-wig': {
      // curly silver cap hugging the head
      const capBumps: Array<[number, number, number]> = [
        [cx - 7, hairlineY - 3, 3],
        [cx - 2, hairlineY - 4, 3],
        [cx + 3, hairlineY - 4, 3],
        [cx + 8, hairlineY - 3, 3],
      ];
      for (const [bx, by, r] of capBumps) buf.fillCircle(bx, by, r, h.base);
      if (fine) buf.setPixel(cx - 3, hairlineY - 5, h.glint);
      break;
    }
    case 'fluffy': {
      // fluffy short brown mop
      buf.fillEllipse(cx, hairlineY - 4, 10, 6, h.base);
      for (const [bx, by] of [
        [cx - 6, hairlineY - 2],
        [cx - 1, hairlineY - 1],
        [cx + 4, hairlineY - 2],
      ] as const) {
        buf.fillCircle(bx, by, 2, h.base);
      }
      buf.setPixel(cx - 9, hairlineY - 1, h.shade);
      buf.setPixel(cx + 9, hairlineY - 1, h.shade);
      if (fine) {
        buf.setPixel(cx - 4, hairlineY - 5, h.hi);
        buf.setPixel(cx + 3, hairlineY - 6, h.hi);
      }
      break;
    }
    case 'swept': {
      // blond hair swept back off the forehead
      buf.fillEllipse(cx, hairlineY - 4, 9, 6, h.base);
      tDiag(buf, cx - 7, hairlineY - 3, -1, 3, h.base);
      tDiag(buf, cx + 8, hairlineY - 3, 1, 3, h.base);
      tH(buf, cx - 7, hairlineY - 1, 15, h.base);
      if (fine) {
        buf.setPixel(cx - 5, hairlineY - 5, h.hi);
        buf.setPixel(cx - 1, hairlineY - 6, h.glint);
        buf.setPixel(cx + 4, hairlineY - 5, h.hi);
      }
      break;
    }
  }
}

/* ---------------------- Brian's shoulder-length curtains -------------------- */

/**
 * THE iconic Brian May silhouette: fat curl curtains on both sides of the
 * face, hanging past the jaw and all the way down to the shoulders.
 * Drawn AFTER the outfit (see drawCharacterPortrait) so the ringlets drape
 * OVER the shoulders instead of being hidden behind the bust.
 */
function drawSideCurtains(buf: EgaBuffer, M: Metrics, spec: CharSpec): void {
  const { cx, hairlineY, cheekHalf, chinY, shoulderY, fine } = M;
  const h = HAIR[spec.hairColor];
  const isBig = spec.hair === 'big-curls';
  // outer rail distance past the cheek edge (big-curls flares wider)
  const off = isBig ? 4 : 3;
  // lock rows (relative to the hairline); the last curls rest ON the
  // shoulder/collar itself so the hair unmistakably reaches the shoulders
  const rows: number[] = fine ? [3, 8, 13, 18, 23] : [2, 6, 10, 14, 17, 20];
  const radii: number[] = fine ? [3, 3, 3, 3, 3] : [2, 2, 2, 2, 2, 2];
  for (const s of [-1, 1] as const) {
    // outer rail of fat ringlets, temple -> shoulder
    rows.forEach((ry, i) => {
      buf.fillCircle(cx + s * (cheekHalf + off), hairlineY + ry, radii[i], h.base);
    });
    // inner rail hugging the jaw line (fills the gap, adds side bulk)
    if (fine) {
      for (const ry of [8, 13, 18, 22]) {
        buf.fillCircle(cx + s * (cheekHalf + 1), hairlineY + ry, 2, h.base);
      }
    }
    // SOLID CURTAIN WALL under the cheeks: closes the hole between the
    // tapering jaw/neck and the ringlet rails, so the hair reads as one
    // continuous sheet from temple to shoulder. The wall hugs the face
    // outline down the jaw, then hugs the neck below the chin — the hair
    // is only "hidden" directly behind the neck itself.
    const wallTop = hairlineY + (fine ? 7 : 5);
    const wallBot = shoulderY + 2;
    const wallOuter = cheekHalf + off - 1;
    for (let yy = wallTop; yy <= wallBot; yy++) {
      let wallInner: number;
      if (yy <= chinY) {
        const t = (yy - hairlineY) / Math.max(1, chinY - hairlineY);
        wallInner = faceHalfWidth(M, spec, t) + 2; // just outside the face outline
      } else {
        wallInner = fine ? 5 : 4; // just outside the neck outline
      }
      for (let px = wallInner; px <= wallOuter; px++) {
        buf.setPixel(cx + s * px, yy, h.base);
      }
    }
  }
  // gray curls are LIGHT_GRAY: without dark strand accents they read as a
  // shapeless blob, so run shade lines down the curtains (Dr. Brian May)
  if (spec.hairColor === 'gray') {
    for (const s of [-1, 1] as const) {
      tV(buf, cx + s * (cheekHalf + off), hairlineY + 4, 20, h.shade);
      tV(buf, cx + s * (cheekHalf + 2), hairlineY + 9, 15, h.shade);
    }
  }
  // sparse glints so the black mass reads as individual ringlets
  if (fine) {
    for (const s of [-1, 1] as const) {
      buf.setPixel(cx + s * (cheekHalf + off - 1), hairlineY + 4, h.hi);
      buf.setPixel(cx + s * (cheekHalf + off), hairlineY + 9, h.glint);
      buf.setPixel(cx + s * (cheekHalf + off - 1), hairlineY + 14, h.hi);
      buf.setPixel(cx + s * (cheekHalf + off - 2), hairlineY + 19, h.hi);
      buf.setPixel(cx + s * (cheekHalf + off - 1), hairlineY + 23, h.hi);
    }
  }
  // the shoulder-resting curl tips get a subtle flip outward
  buf.setPixel(cx - cheekHalf - off - 2, shoulderY + 3, h.base);
  buf.setPixel(cx + cheekHalf + off + 2, shoulderY + 3, h.base);
}

/* -------------------------------- neck & bust ------------------------------ */

function drawNeck(buf: EgaBuffer, M: Metrics, skin: SkinRamp): void {
  const { cx, chinY, shoulderY } = M;
  const nw = M.fine ? 3 : 2;
  tV(buf, cx - nw - 1, chinY - 1, shoulderY - chinY + 3, EGA.BLACK);
  tV(buf, cx + nw + 1, chinY - 1, shoulderY - chinY + 3, EGA.BLACK);
  buf.fillRect(cx - nw, chinY - 1, nw * 2 + 1, shoulderY - chinY + 4, EGA.BRIGHT_RED);
  // jaw shadow at the top of the neck
  tH(buf, cx - nw, chinY - 1, nw * 2 + 1, skin.deep);
  tH(buf, cx - nw, chinY, nw * 2 + 1, skin.shade);
  // studded armband detail rides on the arm (drawn by outfit)
}

function drawBust(buf: EgaBuffer, M: Metrics): void {
  const { cx, shoulderY, bottom, bustHalf } = M;
  const rows = bottom - shoulderY + 1;
  for (let r = 0; r < rows; r++) {
    const t = r / Math.max(1, rows - 1);
    const hw = Math.round(lerp(5, bustHalf, t * t < 0.5 ? t * 1.3 : 0.65 + (t - 0.57) * 1.2));
    const yy = shoulderY + r;
    buf.setPixel(cx - hw - 1, yy, EGA.BLACK);
    buf.setPixel(cx + hw + 1, yy, EGA.BLACK);
    buf.hLine(cx - hw, yy, hw * 2 + 1, EGA.BRIGHT_RED); // skin base (arm/shoulder)
  }
}

/* --------------------------------- outfits --------------------------------- */

function drawOutfit(buf: EgaBuffer, M: Metrics, spec: CharSpec): void {
  const { cx, shoulderY, bottom, bustHalf, fine } = M;
  const bh = bottom - shoulderY + 1;
  // garment panel narrower than the full bust (skin shows at the shoulders)
  const gw = bustHalf - 2;
  const panel = (color: EgaColor) => {
    for (let r = 0; r < bh; r++) {
      const t = r / Math.max(1, bh - 1);
      const hw = Math.round(lerp(4, gw, Math.min(1, t * 1.6)));
      buf.fillRect(cx - hw, shoulderY + r, hw * 2 + 1, 1, color);
    }
  };
  const shadeEdge = (color: EgaColor) => {
    for (let r = 0; r < bh; r++) {
      const t = r / Math.max(1, bh - 1);
      const hw = Math.round(lerp(4, gw, Math.min(1, t * 1.6)));
      buf.fillRect(cx + hw - 1, shoulderY + r, 2, 1, color);
    }
  };
  switch (spec.outfit) {
    case 'tank': {
      // white ribbed tank; skin shoulders visible
      panel(EGA.BRIGHT_WHITE);
      shadeEdge(EGA.LIGHT_GRAY);
      if (fine) {
        for (let r = 2; r < bh; r += 2) buf.setPixel(cx - 2, shoulderY + r, EGA.LIGHT_GRAY);
        for (let r = 3; r < bh; r += 2) buf.setPixel(cx + 2, shoulderY + r, EGA.LIGHT_GRAY);
      }
      // black studded armband on the left arm (4x4 with 2 studs)
      if (fine) {
        const ax = cx - bustHalf + 1;
        buf.fillRect(ax, shoulderY + 3, 4, 4, EGA.BLACK);
        buf.setPixel(ax + 1, shoulderY + 4, EGA.BRIGHT_WHITE);
        buf.setPixel(ax + 2, shoulderY + 5, EGA.BRIGHT_WHITE);
      }
      // Live Aid Freddie's famous bare chest + curly black chest hair
      // peeking over the tank neckline (drawn here; the neck covers above)
      if (fine) {
        const cy = shoulderY + 3;
        buf.fillRect(cx - 2, cy, 5, 3, EGA.BRIGHT_RED); // bare chest V
        buf.setPixel(cx + 2, cy + 1, EGA.RED); // chest shading
        buf.setPixel(cx - 1, cy, EGA.BLACK); // curly black hairs
        buf.setPixel(cx + 1, cy + 1, EGA.BLACK);
        buf.setPixel(cx, cy + 2, EGA.BLACK);
        buf.setPixel(cx - 2, cy + 1, EGA.BLACK);
        buf.setPixel(cx + 2, cy + 2, EGA.BLACK);
      }
      break;
    }
    case 'yellow-jacket': {
      panel(EGA.BRIGHT_YELLOW);
      shadeEdge(EGA.BROWN);
      // brown shading folds
      if (fine) {
        tDiag(buf, cx - gw + 2, shoulderY + 2, -1, 4, EGA.BROWN);
        tDiag(buf, cx + gw - 3, shoulderY + 4, 1, 3, EGA.BROWN);
      }
      // stand collar + epaulettes with studs
      tH(buf, cx - 5, shoulderY, 11, EGA.BROWN);
      buf.setPixel(cx - 6, shoulderY + 1, EGA.BROWN);
      buf.setPixel(cx + 6, shoulderY + 1, EGA.BROWN);
      for (const s of [-1, 1] as const) {
        buf.hLine(cx + s * 8 - 2, shoulderY - 1, 5, EGA.BROWN);
        buf.setPixel(cx + s * 8 - 1, shoulderY - 1, EGA.BRIGHT_YELLOW);
        buf.setPixel(cx + s * 8 + 1, shoulderY - 1, EGA.BRIGHT_YELLOW);
      }
      // white military button column
      buf.vLine(cx, shoulderY + 1, bh - 1, EGA.BRIGHT_WHITE);
      for (let i = 0; i < 3; i++) {
        buf.fillRect(cx - 1, shoulderY + 2 + i * 3, 3, 2, EGA.BRIGHT_WHITE);
        buf.strokeRect(cx - 1, shoulderY + 2 + i * 3, 3, 2, EGA.BLACK);
      }
      break;
    }
    case 'harlequin': {
      // black & white diamond unitard (3px cells, offset every other row)
      for (let r = 0; r < bh; r++) {
        const t = r / Math.max(1, bh - 1);
        const hw = Math.round(lerp(4, gw, Math.min(1, t * 1.6)));
        for (let px = cx - hw; px <= cx + hw; px++) {
          const d = (Math.floor((px - cx + 2 + (r & 1) * 2) / 3) + (r >> 1)) & 1;
          buf.setPixel(px, shoulderY + r, d ? EGA.BLACK : EGA.BRIGHT_WHITE);
        }
      }
      break;
    }
    case 'ruffle-shirt': {
      panel(EGA.BRIGHT_WHITE);
      shadeEdge(EGA.LIGHT_GRAY);
      // big 70s pointed collar
      buf.line(cx - 7, shoulderY, cx - 2, shoulderY + 4, EGA.LIGHT_GRAY);
      buf.line(cx + 7, shoulderY, cx + 2, shoulderY + 4, EGA.LIGHT_GRAY);
      buf.fillRect(cx - 7, shoulderY, 6, 5, EGA.BRIGHT_WHITE);
      buf.fillRect(cx + 1, shoulderY, 6, 5, EGA.BRIGHT_WHITE);
      // ruffle frill down the chest
      for (let i = 0; i < 3; i++) {
        tH(buf, cx - 2, shoulderY + 3 + i * 2, 5, EGA.LIGHT_GRAY);
        buf.setPixel(cx - 3, shoulderY + 4 + i * 2, EGA.LIGHT_GRAY);
        buf.setPixel(cx + 3, shoulderY + 4 + i * 2, EGA.LIGHT_GRAY);
      }
      break;
    }
    case 'vest': {
      // black tee under a white vest
      panel(EGA.BLACK);
      for (const s of [-1, 1] as const) {
        for (let r = 0; r < bh; r++) {
          const t = r / Math.max(1, bh - 1);
          const hw = Math.round(lerp(4, gw, Math.min(1, t * 1.6)));
          const vx = cx + s * Math.max(2, Math.round(hw * 0.45));
          buf.fillRect(s < 0 ? cx - hw : vx, shoulderY + r, (s < 0 ? vx : cx + hw) - (s < 0 ? cx - hw : vx) + 1, 1, EGA.BRIGHT_WHITE);
        }
      }
      shadeEdge(EGA.LIGHT_GRAY);
      if (fine) {
        buf.setPixel(cx - 3, shoulderY + 3, EGA.BLACK); // buttons
        buf.setPixel(cx - 3, shoulderY + 6, EGA.BLACK);
      }
      break;
    }
    case 'waistcoat': {
      panel(EGA.DARK_GRAY);
      shadeEdge(EGA.BLACK);
      // white collar wings
      buf.fillRect(cx - 6, shoulderY, 5, 3, EGA.BRIGHT_WHITE);
      buf.fillRect(cx + 2, shoulderY, 5, 3, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 6, shoulderY + 3, EGA.BRIGHT_WHITE);
      buf.setPixel(cx + 6, shoulderY + 3, EGA.BRIGHT_WHITE);
      // red cravat
      tDiag(buf, cx - 1, shoulderY + 1, -1, 3, EGA.RED);
      buf.fillRect(cx - 2, shoulderY + 4, 4, 3, EGA.BRIGHT_RED);
      buf.setPixel(cx, shoulderY + 5, EGA.RED);
      if (fine) buf.setPixel(cx + 5, shoulderY + 5, EGA.BRIGHT_YELLOW); // star pin
      break;
    }
    case 'cyan-vest': {
      panel(EGA.BRIGHT_CYAN);
      shadeEdge(EGA.CYAN);
      // deep V with white piping
      tDiag(buf, cx - 1, shoulderY, -1, 4, EGA.BRIGHT_WHITE);
      tDiag(buf, cx + 1, shoulderY, 1, 4, EGA.BRIGHT_WHITE);
      tDiag(buf, cx - 2, shoulderY + 1, -1, 3, EGA.CYAN);
      tDiag(buf, cx + 2, shoulderY + 1, 1, 3, EGA.CYAN);
      break;
    }
    case 'glam-jacket': {
      panel(EGA.MAGENTA);
      shadeEdge(EGA.BLACK);
      // chunky white fur collar
      for (let px = cx - 8; px <= cx + 6; px += 3) {
        buf.fillRect(px, shoulderY, 3, 3, EGA.BRIGHT_WHITE);
        buf.setPixel(px + 1, shoulderY + 3, EGA.BRIGHT_WHITE);
      }
      buf.setPixel(cx - 8, shoulderY + 3, EGA.BRIGHT_WHITE);
      buf.setPixel(cx + 7, shoulderY + 3, EGA.BRIGHT_WHITE);
      // satin lapel highlights
      if (fine) {
        tDiag(buf, cx - 5, shoulderY + 4, -1, 3, EGA.BRIGHT_MAGENTA);
        tDiag(buf, cx + 5, shoulderY + 4, 1, 3, EGA.BRIGHT_MAGENTA);
      }
      break;
    }
    case 'polo': {
      panel(EGA.BLUE);
      shadeEdge(EGA.BLACK);
      // folded collar
      buf.line(cx - 5, shoulderY, cx - 1, shoulderY + 3, EGA.BRIGHT_WHITE);
      buf.line(cx + 5, shoulderY, cx + 1, shoulderY + 3, EGA.BRIGHT_WHITE);
      buf.fillRect(cx - 5, shoulderY, 11, 1, EGA.BRIGHT_WHITE);
      buf.vLine(cx, shoulderY + 1, 4, EGA.BLACK); // placket
      break;
    }
    case 'pink-sweater': {
      for (let r = 0; r < bh; r++) {
        const t = r / Math.max(1, bh - 1);
        const hw = Math.round(lerp(4, gw, Math.min(1, t * 1.6)));
        for (let px = cx - hw; px <= cx + hw; px++) {
          buf.setDitherPixel(px, shoulderY + r, EGA.BRIGHT_MAGENTA, EGA.MAGENTA, 'checker');
        }
      }
      // V-neck with white collar edge
      tDiag(buf, cx - 1, shoulderY, -1, 4, EGA.BRIGHT_WHITE);
      tDiag(buf, cx + 1, shoulderY, 1, 4, EGA.BRIGHT_WHITE);
      if (fine) {
        tDiag(buf, cx - 6, shoulderY + 4, -1, 3, EGA.MAGENTA); // knit folds
        tDiag(buf, cx + 6, shoulderY + 5, 1, 3, EGA.MAGENTA);
      }
      break;
    }
    case 'blouse-bow': {
      panel(EGA.BRIGHT_WHITE);
      shadeEdge(EGA.LIGHT_GRAY);
      // big school bow tie
      buf.fillRect(cx - 6, shoulderY + 1, 5, 4, EGA.BLUE);
      buf.fillRect(cx + 2, shoulderY + 1, 5, 4, EGA.BLUE);
      buf.fillRect(cx - 1, shoulderY, 3, 4, EGA.BRIGHT_BLUE);
      buf.setPixel(cx - 6, shoulderY + 1, EGA.BRIGHT_CYAN);
      buf.setPixel(cx + 6, shoulderY + 1, EGA.BRIGHT_CYAN);
      break;
    }
    case 'bathrobe': {
      panel(EGA.CYAN);
      shadeEdge(EGA.BLUE);
      // shawl lapels crossing in a V with white piping
      tDiag(buf, cx - 2, shoulderY, -1, 6, EGA.BRIGHT_CYAN);
      tDiag(buf, cx + 2, shoulderY, 1, 6, EGA.BRIGHT_CYAN);
      tDiag(buf, cx - 3, shoulderY + 1, -1, 5, EGA.BRIGHT_WHITE);
      tDiag(buf, cx + 3, shoulderY + 1, 1, 5, EGA.BRIGHT_WHITE);
      // belt
      tH(buf, cx - gw + 3, shoulderY + bh - 3, gw * 2 - 5, EGA.BLUE);
      break;
    }
    case 'cardigan': {
      for (let r = 0; r < bh; r++) {
        const t = r / Math.max(1, bh - 1);
        const hw = Math.round(lerp(4, gw, Math.min(1, t * 1.6)));
        for (let px = cx - hw; px <= cx + hw; px++) {
          buf.setDitherPixel(px, shoulderY + r, EGA.MAGENTA, EGA.RED, 'checker');
        }
      }
      // floral dots
      if (fine) {
        for (const [fx, fy] of [
          [cx - 7, shoulderY + 3],
          [cx + 6, shoulderY + 2],
          [cx - 4, shoulderY + 6],
          [cx + 4, shoulderY + 7],
          [cx - 8, shoulderY + 7],
          [cx + 8, shoulderY + 5],
        ] as const) {
          buf.setPixel(fx, fy, EGA.BRIGHT_WHITE);
          buf.setPixel(fx + 1, fy, EGA.BRIGHT_YELLOW);
        }
      }
      // pearl necklace
      for (let i = -3; i <= 3; i++) {
        buf.fillRect(cx + i * 2 - 1, shoulderY + Math.abs(i), 2, 1, EGA.BRIGHT_WHITE);
      }
      buf.setPixel(cx - 4, shoulderY + 2, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + 4, shoulderY + 2, EGA.BRIGHT_YELLOW);
      break;
    }
    case 'racing': {
      panel(EGA.BLACK);
      // twin red racing stripes with white pinstripes
      tV(buf, cx - 6, shoulderY, bh, EGA.BRIGHT_RED);
      tV(buf, cx + 6, shoulderY, bh, EGA.BRIGHT_RED);
      tV(buf, cx - 7, shoulderY, bh, EGA.BRIGHT_WHITE);
      tV(buf, cx + 7, shoulderY, bh, EGA.BRIGHT_WHITE);
      tV(buf, cx - 9, shoulderY, bh, EGA.RED);
      tV(buf, cx + 9, shoulderY, bh, EGA.RED);
      // silver zip + collar
      tV(buf, cx, shoulderY, bh, EGA.LIGHT_GRAY);
      tH(buf, cx - 4, shoulderY, 9, EGA.DARK_GRAY);
      break;
    }
    case 'flash-tee': {
      panel(EGA.BRIGHT_WHITE);
      shadeEdge(EGA.LIGHT_GRAY);
      // red FLASH chest band
      buf.fillRect(cx - gw + 1, shoulderY + 1, gw * 2 - 1, 4, EGA.RED);
      // bold yellow lightning bolt zig-zag
      if (fine) {
        for (let i = 0; i < 5; i++) {
          buf.fillRect(cx - 6 + i * 2, shoulderY + 1 + (i % 2), 2, 2, EGA.BRIGHT_YELLOW);
          buf.fillRect(cx - 6 + i * 2, shoulderY + 3 - (i % 2), 2, 1, EGA.BRIGHT_YELLOW);
        }
        buf.setPixel(cx - 7, shoulderY + 1, EGA.BRIGHT_YELLOW);
        buf.setPixel(cx + 5, shoulderY + 3, EGA.BRIGHT_YELLOW);
      }
      break;
    }
    case 'king-robe': {
      panel(EGA.RED);
      shadeEdge(EGA.BLACK);
      // ermine trim across the collar
      tH(buf, cx - gw + 1, shoulderY, gw * 2 - 1, EGA.BRIGHT_WHITE);
      tH(buf, cx - gw + 1, shoulderY + 2, gw * 2 - 1, EGA.BRIGHT_WHITE);
      tH(buf, cx - gw + 1, shoulderY + 1, gw * 2 - 1, EGA.LIGHT_GRAY);
      if (fine) {
        buf.setPixel(cx - 6, shoulderY, EGA.BLACK); // ermine spots
        buf.setPixel(cx - 2, shoulderY + 1, EGA.BLACK);
        buf.setPixel(cx + 3, shoulderY, EGA.BLACK);
        buf.setPixel(cx + 6, shoulderY + 1, EGA.BLACK);
      }
      // gold clasp
      buf.fillRect(cx - 1, shoulderY + 3, 3, 3, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx, shoulderY + 4, EGA.RED);
      break;
    }
    case 'athletic': {
      // white 1980 sport tank: red round-neck band + blue waistband
      panel(EGA.BRIGHT_WHITE);
      tH(buf, cx - 5, shoulderY, 11, EGA.BRIGHT_RED);
      buf.setPixel(cx - 6, shoulderY + 1, EGA.BRIGHT_RED);
      buf.setPixel(cx + 6, shoulderY + 1, EGA.BRIGHT_RED);
      tH(buf, cx - 6, shoulderY + bh - 3, 13, EGA.BLUE);
      shadeEdge(EGA.LIGHT_GRAY);
      break;
    }
  }
}

/* ------------------------------- accessories -------------------------------- */

function drawCrown(buf: EgaBuffer, M: Metrics, small = false): void {
  const { cx, hairlineY } = M;
  const cy = hairlineY - (small ? 10 : 9);
  const w = small ? 7 : 9;
  // band
  buf.fillRect(cx - w, cy, w * 2 + 1, 3, EGA.BRIGHT_YELLOW);
  buf.hLine(cx - w, cy + 3, w * 2 + 1, EGA.BROWN);
  // tall zig points
  for (let px = cx - w; px <= cx + w; px += 3) {
    buf.fillRect(px, cy - 3, 2, 3, EGA.BRIGHT_YELLOW);
  }
  buf.setPixel(cx - w, cy - 4, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + w - 1, cy - 4, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx - 1, cy - 4, EGA.BRIGHT_WHITE);
  buf.setPixel(cx + 1, cy - 3, EGA.BRIGHT_WHITE);
  // jewels
  buf.setPixel(cx, cy + 1, EGA.RED);
  buf.setPixel(cx - 4, cy + 1, EGA.BRIGHT_CYAN);
  buf.setPixel(cx + 4, cy + 1, EGA.BRIGHT_CYAN);
}

function drawCurlers(buf: EgaBuffer, M: Metrics): void {
  const { cx, hairlineY, fine } = M;
  const cy = hairlineY - 7;
  for (const [rx, w] of [
    [cx - 6, 6],
    [cx - 1, 7],
    [cx + 5, 6],
  ] as const) {
    buf.fillRect(rx - (w >> 1), cy, w, 4, EGA.BRIGHT_MAGENTA);
    buf.hLine(rx - (w >> 1), cy + 3, w, EGA.RED);
    buf.setPixel(rx - (w >> 1) + 1, cy + 1, EGA.BRIGHT_WHITE);
    if (fine) buf.setPixel(rx + (w >> 1) - 1, cy + 2, EGA.BRIGHT_WHITE);
  }
}

function drawHeadband(buf: EgaBuffer, M: Metrics): void {
  const { cx, hairlineY } = M;
  tH(buf, cx - 9, hairlineY - 1, 19, EGA.BRIGHT_CYAN);
  tH(buf, cx - 9, hairlineY, 19, EGA.BRIGHT_WHITE);
  buf.setPixel(cx - 9, hairlineY - 2, EGA.BRIGHT_CYAN);
  buf.setPixel(cx + 9, hairlineY - 2, EGA.BRIGHT_CYAN);
}

function drawEarring(buf: EgaBuffer, M: Metrics): void {
  const { cx, cheekHalf, eyeY } = M;
  const ex = cx + cheekHalf;
  const ey = eyeY + 6;
  buf.setPixel(ex, ey, EGA.BRIGHT_WHITE);
  buf.setPixel(ex, ey + 1, EGA.BRIGHT_CYAN);
  buf.setPixel(ex, ey + 2, EGA.BRIGHT_CYAN);
}

/* ------------------------------ main renderer ------------------------------- */

export function drawCharacterPortrait(
  buf: EgaBuffer,
  charId: string,
  x: number,
  y: number,
  opts: {
    selected?: boolean;
    hovered?: boolean;
    compact?: boolean;
    emotion?: PortraitEmotion;
  } = {}
): void {
  const w = opts.compact ? 32 : PORTRAIT_W;
  const h = opts.compact ? 34 : PORTRAIT_H;
  const emotion: PortraitEmotion = opts.emotion ?? 'normal';

  // Selection / hover chrome (unchanged behavior)
  if (opts.selected) {
    buf.ditherRect(x - 1, y - 1, w + 2, h + 2, EGA.BRIGHT_YELLOW, EGA.BROWN, 'checker');
    buf.fillRect(x + 1, y + 1, w - 2, h - 2, EGA.GREEN);
  } else if (opts.hovered) {
    buf.strokeRect(x - 1, y - 1, w + 2, h + 2, EGA.BRIGHT_WHITE);
  }

  // Delilah the tortoiseshell cat (parody of Hoyle's bulldog)
  if (charId === 'delilah-cat') {
    drawDelilahCat(buf, x, y, w, h, emotion);
    return;
  }

  const spec = SPECS[charId] ?? SPECS['live-aid-freddie'];
  const M = metrics(x, y, w, h, spec);
  const skin = SKIN[spec.skin];

  // paint order: back hair -> bust -> neck -> face -> front hair -> features
  drawBackHair(buf, M, spec);
  drawBust(buf, M);
  drawOutfit(buf, M, spec);
  drawNeck(buf, M, skin);
  drawFace(buf, M, spec, skin);
  // ears (only for styles that leave the sides of the face exposed)
  if (
    spec.hair === 'slick' ||
    spec.hair === 'slick-full' ||
    spec.hair === 'swept' ||
    spec.hair === 'fluffy'
  ) {
    for (const s of [-1, 1] as const) {
      const exx = M.cx + s * (M.cheekHalf + 1);
      buf.fillRect(exx - 1, M.eyeY + 1, 3, 4, EGA.BRIGHT_RED);
      tPx(buf, exx, M.eyeY + 2, skin.shade);
      buf.setPixel(exx - 1, M.eyeY + 1, EGA.BLACK);
    }
  }
  drawFrontHair(buf, M, spec, skin);
  // Brian's signature curls: side curtains hang past the jaw to the
  // shoulders — painted AFTER the outfit so the locks drape OVER it
  if (spec.hair === 'big-curls' || spec.hair === 'short-curls') {
    drawSideCurtains(buf, M, spec);
  }

  // eyes (with glasses/aviators/goggles)
  drawEyes(buf, M, spec, emotion, skin);
  // half-moon readers low on the nose (granny)
  if (spec.glasses === 'half' && M.fine) {
    const { cx, eyeY } = M;
    for (const s of [-1, 1] as const) {
      buf.strokeRect(cx + s * 4 - 3, eyeY + 3, 7, 4, EGA.BLACK);
      buf.setPixel(cx + s * 4 - 2, eyeY + 4, EGA.BRIGHT_WHITE);
    }
    buf.hLine(cx - 1, eyeY + 4, 2, EGA.BLACK);
  }
  drawNose(buf, M, spec, skin);

  // mustache + mouth
  const stache =
    (spec.hair === 'slick' || spec.hair === 'slick-full') && spec.skin === 'tan'
      ? 'freddie'
      : spec.outfit === 'athletic'
        ? 'trim'
        : null;
  if (stache) drawMustache(buf, M, stache, stache === 'freddie' ? EGA.BLACK : EGA.BROWN);
  if (emotion === 'normal') {
    if (stache && spec.mouth === 'grin') {
      drawMouth(buf, M, { ...spec, mouth: 'grin-teeth' }, skin);
    } else {
      drawMouth(buf, M, spec, skin);
    }
  } else {
    drawEmotionMouth(buf, M, emotion, stache !== null);
  }

  // accessories on top
  if (spec.crown) drawCrown(buf, M);
  if (spec.curlers) drawCurlers(buf, M);
  if (spec.headband) drawHeadband(buf, M);
  if (spec.earring) drawEarring(buf, M);
}

/* ------------------------------ Delilah the cat ----------------------------- */

function drawDelilahCat(
  buf: EgaBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  emotion: PortraitEmotion
): void {
  const cx = x + (w >> 1);
  const fine = w >= 36;
  const headTop = y + (fine ? 8 : 6);
  const headH = fine ? 18 : 14;
  const headBot = headTop + headH;
  const hw = fine ? 11 : 8;
  const eyeY = headTop + (fine ? 6 : 5);
  const bottom = y + h - 1;

  // tail curling up the left side
  buf.line(cx - hw - 2, bottom - 5, cx - hw - 2, bottom - 11, EGA.BROWN);
  buf.line(cx - hw - 2, bottom - 11, cx - hw + 2, bottom - 12, EGA.BROWN);
  buf.setPixel(cx - hw - 1, bottom - 11, EGA.BRIGHT_YELLOW);

  // BODY: rounded chest with fur strands + front paws (drawn first, head overlaps)
  buf.fillEllipse(cx, headBot + (fine ? 8 : 6), hw + 2, fine ? 10 : 8, EGA.BROWN);
  // fur strand texture on the chest
  if (fine) {
    tV(buf, cx - 7, headBot + 2, 7, EGA.BLACK);
    tV(buf, cx + 7, headBot + 2, 7, EGA.BLACK);
    tDiag(buf, cx - 4, headBot + 1, -1, 4, EGA.BLACK);
    tDiag(buf, cx + 4, headBot + 1, 1, 4, EGA.BLACK);
  }
  // cream bib
  buf.fillRect(cx - 4, headBot, 9, fine ? 10 : 7, EGA.BRIGHT_WHITE);
  buf.setDitherPixel(cx - 3, headBot + 3, EGA.LIGHT_GRAY, EGA.BRIGHT_WHITE, 'stipple25');
  buf.setDitherPixel(cx + 3, headBot + 5, EGA.LIGHT_GRAY, EGA.BRIGHT_WHITE, 'stipple25');
  // scalloped bib edge
  for (let px = cx - 4; px <= cx + 4; px += 2) {
    buf.setPixel(px, headBot + (fine ? 10 : 7), EGA.BRIGHT_WHITE);
  }
  // front paws with white toes
  for (const s of [-1, 1] as const) {
    const px0 = cx + s * 5 - 2;
    buf.fillEllipse(cx + s * 5, bottom - 2, 3, 2, EGA.BROWN);
    buf.hLine(px0, bottom - 3, 2, EGA.BRIGHT_WHITE);
    buf.setPixel(px0 + (s < 0 ? 0 : 2), bottom - 2, EGA.BRIGHT_WHITE);
    buf.setPixel(px0, bottom - 1, EGA.BLACK);
  }

  // EARS: connected triangles, black outline, pink inner
  for (const s of [-1, 1] as const) {
    const ex0 = cx + s * (hw - 3);
    for (let i = 0; i < 6; i++) {
      const ww = 6 - i;
      const xx = ex0 - (ww >> 1);
      buf.hLine(xx, headTop - 6 + i, ww, i === 5 ? EGA.BLACK : EGA.BROWN);
      if (i > 0 && i < 5) {
        buf.setPixel(xx - 1, headTop - 6 + i, EGA.BLACK);
        buf.setPixel(xx + ww, headTop - 6 + i, EGA.BLACK);
      }
    }
    buf.fillRect(cx + s * (hw - 3) - 1, headTop - 3, 2, 2, EGA.BRIGHT_RED);
  }

  // HEAD: tortoiseshell — brown base, black cap patch, yellow forehead patch
  buf.fillEllipse(cx, headTop + (headH >> 1), hw, (headH >> 1) + 1, EGA.BROWN);
  buf.fillEllipse(cx - 5, headTop + 1, 3, 2, EGA.BLACK); // black cap over left ear
  buf.fillEllipse(cx + 4, headTop + 2, 3, 2, EGA.BRIGHT_YELLOW, EGA.BROWN, 'stipple25');
  if (fine) {
    tV(buf, cx - 2, headTop + 1, 2, EGA.BLACK); // forehead fur runs
    tV(buf, cx + 1, headTop + 1, 2, EGA.BLACK);
  }

  // MUZZLE: small white ellipse distinct from the chest bib
  buf.fillEllipse(cx, headBot - 4, 5, 3, EGA.BRIGHT_WHITE);
  buf.setPixel(cx - 5, headBot - 4, EGA.LIGHT_GRAY);
  buf.setPixel(cx + 5, headBot - 4, EGA.LIGHT_GRAY);

  // EYES: big green almonds with vertical slit pupils
  for (const s of [-1, 1] as const) {
    const ex = cx + s * 4;
    const eyeH = emotion === 'shocked' ? 4 : 3;
    buf.fillRect(ex - 2, eyeY, 4, eyeH, EGA.BRIGHT_GREEN);
    buf.hLine(ex - 2, eyeY - 1, 4, EGA.BLACK);
    if (emotion === 'angry') {
      buf.line(ex - 2, eyeY - 2, ex + 1, eyeY, EGA.BLACK);
      buf.setPixel(ex, eyeY + 1, EGA.BLACK);
    } else {
      buf.vLine(ex, eyeY, eyeH, EGA.BLACK);
    }
    if (fine) buf.setPixel(ex - 1, eyeY, EGA.BRIGHT_WHITE);
    if (emotion === 'hurt') buf.setPixel(ex, eyeY + 4, EGA.BRIGHT_CYAN);
  }

  // pink triangle nose + W mouth on the muzzle
  buf.fillRect(cx - 1, headBot - 6, 3, 2, EGA.BRIGHT_RED);
  buf.setPixel(cx, headBot - 7, EGA.RED);
  buf.line(cx - 1, headBot - 4, cx - 3, headBot - 2, EGA.BLACK);
  buf.line(cx + 1, headBot - 4, cx + 3, headBot - 2, EGA.BLACK);
  buf.setPixel(cx, headBot - 3, EGA.BLACK);

  // whiskers sprouting from the CHEEKS (beside the muzzle)
  tH(buf, cx - hw - 1, headBot - 5, 4, EGA.BRIGHT_WHITE);
  tH(buf, cx + hw - 3, headBot - 5, 4, EGA.BRIGHT_WHITE);
  if (fine) {
    tH(buf, cx - hw, headBot - 3, 3, EGA.LIGHT_GRAY);
    tH(buf, cx + hw - 3, headBot - 3, 3, EGA.LIGHT_GRAY);
  }

  if (emotion === 'shocked') {
    buf.fillEllipse(cx, headBot - 2, 2, 3, EGA.BLACK);
    buf.fillEllipse(cx, headBot - 2, 1, 1, EGA.BRIGHT_RED);
  }

  // tiny royal crown between the ears
  const cy = headTop - (fine ? 10 : 8);
  buf.fillRect(cx - 3, cy, 7, 2, EGA.BRIGHT_YELLOW);
  buf.hLine(cx - 3, cy + 2, 7, EGA.BROWN);
  buf.setPixel(cx - 3, cy - 1, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, cy - 2, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + 3, cy - 1, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, cy + 1, EGA.RED);
}
