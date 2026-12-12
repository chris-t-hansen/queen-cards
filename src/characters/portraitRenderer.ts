import { EgaBuffer } from '../ega/framebuffer';
import { EGA, EgaColor } from '../ega/palette';
import { PortraitEmotion } from './roster';

export const PORTRAIT_W = 40;
export const PORTRAIT_H = 44;

/**
 * Renders one of the 18 Queen character portraits at (x, y) in strict 16-color EGA
 * with classic 1989 Sierra Hoyle checkerboard/stipple dithering and facial emotions.
 */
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
  const cx = x + (w >> 1);
  const headY = y + (opts.compact ? 14 : 18);
  const rx = opts.compact ? 8 : 10;
  const ry = opts.compact ? 10 : 12;
  const emotion: PortraitEmotion = opts.emotion ?? 'normal';

  if (opts.selected) {
    buf.ditherRect(x - 1, y - 1, w + 2, h + 2, EGA.BRIGHT_YELLOW, EGA.BROWN, 'checker');
    buf.fillRect(x + 1, y + 1, w - 2, h - 2, EGA.GREEN);
  } else if (opts.hovered) {
    buf.strokeRect(x - 1, y - 1, w + 2, h + 2, EGA.BRIGHT_WHITE);
  }

  // Special case: Delilah the Tortoiseshell Cat!
  if (charId === 'delilah-cat') {
    drawDelilahCat(buf, cx, headY, rx, ry, y + h, emotion);
    return;
  }

  // 1. Back hair / big curls behind head
  if (
    charId === 'classic-brian' ||
    charId === 'live-aid-brian' ||
    charId === 'astro-brian' ||
    charId === 'curlers-brian'
  ) {
    const hairMain: EgaColor = charId === 'astro-brian' ? EGA.LIGHT_GRAY : EGA.BLACK;
    const hairAlt: EgaColor = charId === 'astro-brian' ? EGA.BRIGHT_WHITE : EGA.DARK_GRAY;
    // Iconic towering Brian May poodle curls!
    buf.fillEllipse(cx, headY - 2, rx + 7, ry + 4, hairMain, hairAlt, 'checker');
    buf.fillCircle(cx - rx - 3, headY + 4, 5, hairMain, hairAlt, 'stipple25');
    buf.fillCircle(cx + rx + 3, headY + 4, 5, hairMain, hairAlt, 'stipple25');
  } else if (charId === 'glam-freddie') {
    // 70s long dark rock hair
    buf.fillEllipse(cx, headY + 1, rx + 4, ry + 3, EGA.BLACK, EGA.DARK_GRAY, 'stipple25');
  } else if (charId === 'glam-roger' || charId === 'live-aid-roger') {
    // Feathery blonde 70s/80s mullet
    buf.fillEllipse(cx, headY + 1, rx + 5, ry + 3, EGA.BRIGHT_YELLOW, EGA.BROWN, 'checker');
  } else if (charId === 'schoolgirl-roger') {
    // Blonde pigtails on both sides!
    buf.fillEllipse(cx - rx - 4, headY + 5, 4, 8, EGA.BRIGHT_YELLOW, EGA.BROWN, 'checker');
    buf.fillEllipse(cx + rx + 4, headY + 5, 4, 8, EGA.BRIGHT_YELLOW, EGA.BROWN, 'checker');
    // Pink/magenta hair bows!
    buf.fillRect(cx - rx - 5, headY - 4, 5, 3, EGA.BRIGHT_MAGENTA);
    buf.fillRect(cx + rx + 1, headY - 4, 5, 3, EGA.BRIGHT_MAGENTA);
  } else if (charId === 'granny-john') {
    // Curly gray grandma wig
    buf.fillEllipse(cx, headY - 2, rx + 4, ry + 2, EGA.LIGHT_GRAY, EGA.DARK_GRAY, 'checker');
  } else if (charId === 'cool-john' || charId === 'shorts-john') {
    // Fluffy brown John Deacon curls
    buf.fillEllipse(cx, headY - 3, rx + 4, ry, EGA.BROWN, EGA.BLACK, 'checker');
  } else if (charId === 'housewife-freddie') {
    // Black bob wig
    buf.fillEllipse(cx, headY + 1, rx + 4, ry + 2, EGA.BLACK, EGA.DARK_GRAY, 'stipple25');
  } else if (charId === 'king-freddie') {
    // Crimson velvet cape behind shoulders
    buf.fillEllipse(cx, y + h - 4, rx + 8, 12, EGA.RED, EGA.BRIGHT_RED, 'stipple25');
  }

  // 2. Neck & Shoulders / Outfit
  const neckTop = headY + ry - 2;
  const bottom = y + h - 1;
  const shoulderH = Math.max(4, bottom - neckTop - 2);
  // Neck
  buf.fillRect(cx - 4, neckTop, 8, 6, EGA.RED);
  buf.ditherRect(cx - 3, neckTop, 6, 5, EGA.BRIGHT_RED, EGA.RED, 'checker');

  // Outfit shoulders
  const sy = neckTop + 4;
  const sh = Math.max(4, bottom - sy);
  switch (charId) {
    case 'live-aid-freddie':
      // White tank top + black studded armband hint
      buf.fillEllipse(cx, sy + sh, rx + 6, sh + 4, EGA.BRIGHT_RED, EGA.RED, 'stipple25');
      buf.fillRect(cx - 7, sy, 14, sh, EGA.BRIGHT_WHITE);
      buf.vLine(cx - 8, sy, sh, EGA.LIGHT_GRAY);
      buf.vLine(cx + 7, sy, sh, EGA.LIGHT_GRAY);
      // Studded black collar/strap accent
      buf.fillRect(cx - 12, sy + 2, 3, 4, EGA.BLACK);
      buf.setPixel(cx - 11, sy + 3, EGA.BRIGHT_WHITE);
      break;
    case 'wembley-freddie':
      // Iconic Yellow Military Buckle Jacket!
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BRIGHT_YELLOW);
      buf.ditherRect(cx - rx - 4, sy, 4, sh, EGA.BROWN, EGA.BRIGHT_YELLOW, 'checker');
      buf.ditherRect(cx + rx, sy, 4, sh, EGA.BROWN, EGA.BRIGHT_YELLOW, 'checker');
      buf.hLine(cx - 6, sy + 2, 12, EGA.BROWN);
      buf.hLine(cx - 6, sy + 5, 12, EGA.BROWN);
      buf.fillRect(cx - 2, sy, 4, sh, EGA.BRIGHT_WHITE);
      break;
    case 'glam-freddie':
      // Black & white Harlequin diamond unitard!
      for (let py = sy; py < sy + sh; py++) {
        for (let px = cx - rx - 3; px < cx + rx + 3; px++) {
          const d = (((px - cx + py) >> 2) + ((px - cx - py + 64) >> 2)) & 1;
          buf.setPixel(px, py, d === 0 ? EGA.BLACK : EGA.BRIGHT_WHITE);
        }
      }
      break;
    case 'classic-brian':
      // White ruffled 70s silk shirt
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BRIGHT_WHITE);
      buf.ditherRect(cx - 3, sy, 6, sh, EGA.LIGHT_GRAY, EGA.BRIGHT_WHITE, 'checker');
      break;
    case 'live-aid-brian':
      // White vest over black tee
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BRIGHT_WHITE);
      buf.fillRect(cx - 4, sy, 8, sh, EGA.BLACK);
      break;
    case 'astro-brian':
      // Academic dark waistcoat + white collar + star pin
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.DARK_GRAY);
      buf.fillRect(cx - 3, sy, 6, sh, EGA.BRIGHT_WHITE);
      buf.vLine(cx, sy + 1, sh - 1, EGA.RED);
      buf.setPixel(cx + 6, sy + 3, EGA.BRIGHT_YELLOW);
      break;
    case 'live-aid-roger':
      // Sleeveless cyan/white shirt
      buf.fillRect(cx - rx - 3, sy, (rx + 3) * 2, sh, EGA.BRIGHT_CYAN);
      buf.ditherRect(cx - rx - 3, sy, (rx + 3) * 2, sh, EGA.CYAN, EGA.BRIGHT_CYAN, 'stipple25');
      break;
    case 'glam-roger':
      // Glam magenta velvet jacket
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.MAGENTA);
      buf.fillRect(cx - 3, sy, 6, sh, EGA.BRIGHT_YELLOW);
      break;
    case 'cool-john':
      // Live Aid blue/white collared top
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BLUE);
      buf.fillRect(cx - 4, sy, 8, 3, EGA.BRIGHT_WHITE);
      break;
    case 'housewife-freddie':
      // Pink sweater!
      buf.ditherRect(
        cx - rx - 4,
        sy,
        (rx + 4) * 2,
        sh,
        EGA.BRIGHT_MAGENTA,
        EGA.MAGENTA,
        'stipple25'
      );
      buf.hLine(cx - 4, sy, 8, EGA.BLACK);
      break;
    case 'schoolgirl-roger':
      // White blouse + blue bow tie
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BRIGHT_WHITE);
      buf.fillRect(cx - 4, sy + 1, 8, 3, EGA.BLUE);
      buf.setPixel(cx, sy + 2, EGA.BRIGHT_CYAN);
      break;
    case 'curlers-brian':
      // Cozy cyan bathrobe
      buf.ditherRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.CYAN, EGA.BLUE, 'checker');
      buf.fillRect(cx - 3, sy, 6, sh, EGA.BRIGHT_WHITE);
      break;
    case 'granny-john':
      // Floral magenta cardigan + pearl necklace
      buf.ditherRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.MAGENTA, EGA.RED, 'checker');
      for (let px = cx - 5; px <= cx + 5; px += 2) {
        buf.setPixel(px, sy + 1, EGA.BRIGHT_WHITE);
      }
      break;
    case 'shorts-john':
      // 1980 athletic tank top (red/white trim)
      buf.fillRect(cx - rx - 3, sy, (rx + 3) * 2, sh, EGA.BRIGHT_RED);
      buf.fillRect(cx - 6, sy, 12, sh, EGA.BRIGHT_WHITE);
      buf.hLine(cx - 6, sy + 2, 12, EGA.RED);
      break;
    case 'flash-freddie':
      // Iconic FLASH red/yellow T-shirt!
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BRIGHT_WHITE);
      buf.fillRect(cx - 7, sy + 1, 14, Math.min(sh - 1, 6), EGA.RED);
      buf.hLine(cx - 5, sy + 3, 10, EGA.BRIGHT_YELLOW);
      break;
    case 'car-roger':
      // Black leather racing jacket + red stripe
      buf.fillRect(cx - rx - 4, sy, (rx + 4) * 2, sh, EGA.BLACK);
      buf.vLine(cx - 5, sy, sh, EGA.BRIGHT_RED);
      buf.vLine(cx + 5, sy, sh, EGA.BRIGHT_RED);
      break;
    case 'king-freddie':
      // Royal crimson velvet robe + white/black ermine trim!
      buf.fillRect(cx - rx - 5, sy, (rx + 5) * 2, sh, EGA.RED);
      buf.fillRect(cx - 6, sy, 12, sh, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 3, sy + 2, EGA.BLACK);
      buf.setPixel(cx + 3, sy + 3, EGA.BLACK);
      buf.setPixel(cx, sy + 5, EGA.BLACK);
      break;
    default:
      buf.fillRect(cx - rx - 3, sy, (rx + 3) * 2, sh, EGA.BLUE);
  }

  // 3. Face (classic Hoyle EGA skin tone: BRIGHT_RED base + RED cheek/jaw stipple!)
  buf.fillEllipse(cx, headY, rx, ry, EGA.BRIGHT_RED);
  // Left & bottom EGA shadow dithering for classic 1989 Sierra depth
  buf.fillEllipse(cx - 2, headY + 2, rx - 1, ry - 1, EGA.BRIGHT_RED, EGA.RED, 'stipple25');
  // Ears
  buf.fillRect(cx - rx - 1, headY - 1, 2, 4, EGA.RED);
  buf.fillRect(cx + rx, headY - 1, 2, 4, EGA.RED);
  // Subtle forehead highlight
  buf.setPixel(cx + 2, headY - 5, EGA.BRIGHT_WHITE);
  buf.setPixel(cx + 3, headY - 4, EGA.BRIGHT_YELLOW);

  // 4. Top Hair / Headgear
  if (
    charId === 'live-aid-freddie' ||
    charId === 'wembley-freddie' ||
    charId === 'flash-freddie' ||
    charId === 'king-freddie'
  ) {
    // Classic short slicked-back 80s Freddie hair
    buf.fillEllipse(cx, headY - ry + 3, rx, 5, EGA.BLACK);
    buf.hLine(cx - 4, headY - ry + 1, 6, EGA.DARK_GRAY);
  } else if (charId === 'glam-freddie' || charId === 'housewife-freddie') {
    // 70s parted bangs / bob
    buf.fillEllipse(cx, headY - ry + 4, rx + 1, 5, EGA.BLACK);
    buf.setPixel(cx, headY - ry + 4, EGA.BRIGHT_RED);
  } else if (charId === 'live-aid-roger' || charId === 'glam-roger' || charId === 'car-roger') {
    buf.fillEllipse(cx, headY - ry + 4, rx + 2, 6, EGA.BRIGHT_YELLOW, EGA.BROWN, 'stipple25');
  } else if (charId === 'schoolgirl-roger') {
    buf.fillEllipse(cx, headY - ry + 4, rx + 1, 5, EGA.BRIGHT_YELLOW);
    buf.hLine(cx - 6, headY - ry + 6, 12, EGA.BRIGHT_YELLOW);
  } else if (charId === 'curlers-brian') {
    // Pink curlers perched on top of Brian's curls!
    buf.fillRect(cx - 9, headY - ry - 2, 5, 4, EGA.BRIGHT_MAGENTA);
    buf.fillRect(cx - 2, headY - ry - 3, 5, 4, EGA.BRIGHT_MAGENTA);
    buf.fillRect(cx + 5, headY - ry - 2, 5, 4, EGA.BRIGHT_MAGENTA);
  } else if (charId === 'shorts-john') {
    // Bright cyan/white 80s disco sweatband!
    buf.fillRect(cx - rx, headY - ry + 4, rx * 2, 3, EGA.BRIGHT_CYAN);
    buf.hLine(cx - rx, headY - ry + 5, rx * 2, EGA.BRIGHT_WHITE);
  }

  // King Freddie's giant royal crown!
  if (charId === 'king-freddie') {
    const cyCrown = headY - ry - 2;
    buf.fillRect(cx - 8, cyCrown, 17, 5, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx - 6, cyCrown - 2, 13, 3, EGA.RED);
    buf.setPixel(cx - 8, cyCrown - 2, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx, cyCrown - 4, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx + 8, cyCrown - 2, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 4, cyCrown + 2, EGA.BRIGHT_CYAN);
    buf.setPixel(cx, cyCrown + 2, EGA.BRIGHT_RED);
    buf.setPixel(cx + 4, cyCrown + 2, EGA.BRIGHT_CYAN);
  }

  // 5. Eyes / Glasses / Goggles
  const eyeY = headY - 2;
  if (charId === 'live-aid-roger') {
    // Cool black aviator sunglasses
    buf.fillRect(cx - 7, eyeY - 1, 6, 4, EGA.BLACK);
    buf.fillRect(cx + 2, eyeY - 1, 6, 4, EGA.BLACK);
    buf.hLine(cx - 1, eyeY, 3, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 5, eyeY, EGA.BRIGHT_CYAN);
    buf.setPixel(cx + 4, eyeY, EGA.BRIGHT_CYAN);
  } else if (charId === 'car-roger') {
    // Racing goggles!
    buf.strokeRect(cx - 8, eyeY - 2, 7, 5, EGA.BROWN);
    buf.strokeRect(cx + 1, eyeY - 2, 7, 5, EGA.BROWN);
    buf.fillRect(cx - 7, eyeY - 1, 5, 3, EGA.BRIGHT_CYAN);
    buf.fillRect(cx + 2, eyeY - 1, 5, 3, EGA.BRIGHT_CYAN);
    buf.setPixel(cx - 5, eyeY, EGA.BLACK);
    buf.setPixel(cx + 4, eyeY, EGA.BLACK);
  } else {
    // Expressive Sierra pixel eyes with Hoyle emotion reactions!
    if (emotion === 'angry') {
      // Slanted angry V-brows + narrowed eyes + red forehead anger cross!
      buf.line(cx - 7, eyeY - 3, cx - 2, eyeY - 1, EGA.BLACK);
      buf.line(cx + 7, eyeY - 3, cx + 2, eyeY - 1, EGA.BLACK);
      buf.fillRect(cx - 5, eyeY, 3, 2, EGA.BRIGHT_WHITE);
      buf.fillRect(cx + 3, eyeY, 3, 2, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 4, eyeY + 1, EGA.RED);
      buf.setPixel(cx + 4, eyeY + 1, EGA.RED);
      // Classic comic anger vein on temple
      buf.setPixel(cx + rx - 3, headY - 6, EGA.RED);
      buf.setPixel(cx + rx - 2, headY - 7, EGA.BRIGHT_YELLOW);
      buf.setPixel(cx + rx - 1, headY - 6, EGA.RED);
    } else if (emotion === 'hurt') {
      // Sad upturned inner brows + glossy tear drop!
      buf.line(cx - 7, eyeY - 1, cx - 2, eyeY - 3, EGA.BLACK);
      buf.line(cx + 7, eyeY - 1, cx + 2, eyeY - 3, EGA.BLACK);
      buf.fillRect(cx - 5, eyeY, 3, 2, EGA.BRIGHT_WHITE);
      buf.fillRect(cx + 3, eyeY, 3, 2, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 4, eyeY + 1, EGA.BLUE);
      buf.setPixel(cx + 4, eyeY + 1, EGA.BLUE);
      // Bright cyan pixel tear rolling down cheek
      buf.setPixel(cx - 5, eyeY + 3, EGA.BRIGHT_CYAN);
      buf.setPixel(cx - 5, eyeY + 4, EGA.BRIGHT_WHITE);
      buf.setPixel(cx + 5, eyeY + 3, EGA.BRIGHT_CYAN);
    } else if (emotion === 'shocked') {
      // Sky-high arched eyebrows + huge wide eyes!
      buf.hLine(cx - 6, eyeY - 4, 4, EGA.BLACK);
      buf.hLine(cx + 3, eyeY - 4, 4, EGA.BLACK);
      buf.fillRect(cx - 6, eyeY - 1, 4, 3, EGA.BRIGHT_WHITE);
      buf.fillRect(cx + 3, eyeY - 1, 4, 3, EGA.BRIGHT_WHITE);
      buf.setPixel(cx - 4, eyeY, EGA.BLACK);
      buf.setPixel(cx + 5, eyeY, EGA.BLACK);
    } else {
      buf.hLine(cx - 6, eyeY - 2, 4, EGA.BLACK);
      buf.hLine(cx + 3, eyeY - 2, 4, EGA.BLACK);
      buf.fillRect(cx - 5, eyeY, 3, 2, EGA.BRIGHT_WHITE);
      buf.fillRect(cx + 3, eyeY, 3, 2, EGA.BRIGHT_WHITE);
      const iris: EgaColor =
        charId.includes('roger') || charId.includes('john') ? EGA.BLUE : EGA.BLACK;
      buf.setPixel(cx - 4, eyeY + 1, iris);
      buf.setPixel(cx + 4, eyeY + 1, iris);
    }
    if (charId === 'granny-john' || charId === 'astro-brian') {
      // Spectacles!
      buf.strokeRect(cx - 7, eyeY - 1, 6, 4, EGA.BLACK);
      buf.strokeRect(cx + 2, eyeY - 1, 6, 4, EGA.BLACK);
      buf.hLine(cx - 1, eyeY, 3, EGA.BLACK);
    }
  }

  // 6. Nose
  buf.vLine(cx, headY, 3, EGA.RED);
  buf.setPixel(cx - 1, headY + 2, EGA.RED);

  // 7. Iconic Freddie Mustache or Mouth (reacts to emotion!)
  const mouthY = headY + 5;
  const hasFreddieStache =
    charId === 'live-aid-freddie' ||
    charId === 'wembley-freddie' ||
    charId === 'housewife-freddie' ||
    charId === 'flash-freddie' ||
    charId === 'king-freddie';

  if (hasFreddieStache) {
    // The legendary Freddie Mercury mustache!
    buf.fillRect(cx - 5, mouthY - 2, 11, 2, EGA.BLACK);
    buf.setPixel(cx - 6, mouthY - 1, EGA.BLACK);
    buf.setPixel(cx + 6, mouthY - 1, EGA.BLACK);
  }

  if (emotion === 'shocked') {
    // Wide-open 'O' mouth!
    buf.fillEllipse(cx, mouthY + 2, 3, 3, EGA.BLACK);
    buf.setPixel(cx, mouthY + 2, EGA.RED);
  } else if (emotion === 'angry') {
    // Gritted angry scowl!
    buf.fillRect(cx - 4, mouthY + 1, 9, 2, EGA.BLACK);
    buf.hLine(cx - 3, mouthY + 1, 7, EGA.BRIGHT_WHITE);
    buf.setPixel(cx - 1, mouthY + 1, EGA.BLACK);
    buf.setPixel(cx + 1, mouthY + 1, EGA.BLACK);
  } else if (emotion === 'hurt') {
    // Sad downturned frown!
    buf.hLine(cx - 2, mouthY + 1, 5, EGA.BLACK);
    buf.setPixel(cx - 3, mouthY + 2, EGA.BLACK);
    buf.setPixel(cx + 3, mouthY + 2, EGA.BLACK);
    buf.setPixel(cx - 4, mouthY + 3, EGA.BLACK);
    buf.setPixel(cx + 4, mouthY + 3, EGA.BLACK);
  } else if (hasFreddieStache) {
    // Big confident grin underneath mustache
    buf.hLine(cx - 3, mouthY + 1, 7, EGA.BRIGHT_WHITE);
    buf.hLine(cx - 2, mouthY + 2, 5, EGA.RED);
  } else if (charId === 'cool-john' || charId === 'granny-john') {
    // Stoic tight mouth
    buf.hLine(cx - 3, mouthY, 7, EGA.BLACK);
  } else if (charId === 'schoolgirl-roger') {
    // Cheerful lipstick smile
    buf.hLine(cx - 3, mouthY, 7, EGA.RED);
    buf.hLine(cx - 2, mouthY + 1, 5, EGA.BRIGHT_WHITE);
  } else {
    // Friendly rockstar smile
    buf.hLine(cx - 3, mouthY, 7, EGA.BLACK);
    buf.hLine(cx - 2, mouthY + 1, 5, EGA.BRIGHT_WHITE);
  }
}

/**
 * Draw Delilah (Freddie's beloved tortoiseshell cat in a tiny crown),
 * parodying the Bulldog in Hoyle's "Not-So Serious" grid!
 */
function drawDelilahCat(
  buf: EgaBuffer,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  bottom: number,
  emotion: PortraitEmotion
): void {
  // Pointed cat ears
  for (let i = 0; i < 6; i++) {
    buf.hLine(cx - rx + 1, headY - ry + i, 5 - (i >> 1), EGA.BROWN);
    buf.hLine(cx + rx - 6 + (i >> 1), headY - ry + i, 5 - (i >> 1), EGA.BLACK);
  }
  // Tortoiseshell fur face (dithered brown/black/yellow patches!)
  buf.fillEllipse(cx, headY + 2, rx + 1, ry - 1, EGA.BROWN, EGA.BLACK, 'checker');
  buf.fillEllipse(cx + 3, headY + 1, rx - 3, ry - 4, EGA.BROWN, EGA.BRIGHT_YELLOW, 'stipple25');
  // White muzzle & chest fur
  buf.fillEllipse(cx, headY + 6, 5, 4, EGA.BRIGHT_WHITE);
  buf.fillEllipse(cx, bottom - 4, rx + 2, 6, EGA.BROWN, EGA.BLACK, 'checker');
  buf.fillRect(cx - 4, bottom - 7, 8, 6, EGA.BRIGHT_WHITE);
  // Tiny royal crown perched between ears!
  buf.fillRect(cx - 4, headY - ry - 1, 9, 3, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx - 4, headY - ry - 2, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, headY - ry - 3, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + 4, headY - ry - 2, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, headY - ry, EGA.BRIGHT_RED);
  // Bright green cat eyes
  buf.fillRect(cx - 6, headY, 4, 3, EGA.BRIGHT_GREEN);
  buf.fillRect(cx + 3, headY, 4, 3, EGA.BRIGHT_GREEN);
  buf.vLine(cx - 4, headY, 3, EGA.BLACK);
  buf.vLine(cx + 4, headY, 3, EGA.BLACK);
  // Pink nose & whiskers
  buf.fillRect(cx - 1, headY + 4, 3, 2, EGA.BRIGHT_RED);
  buf.hLine(cx - 10, headY + 5, 5, EGA.BRIGHT_WHITE);
  buf.hLine(cx + 6, headY + 5, 5, EGA.BRIGHT_WHITE);
  buf.hLine(cx - 10, headY + 7, 5, EGA.LIGHT_GRAY);
  buf.hLine(cx + 6, headY + 7, 5, EGA.LIGHT_GRAY);
  if (emotion === 'angry') {
    // Angry cat hiss! Slanted brows + open red mouth with fangs!
    buf.line(cx - 7, headY - 2, cx - 2, headY, EGA.BLACK);
    buf.line(cx + 7, headY - 2, cx + 2, headY, EGA.BLACK);
    buf.fillRect(cx - 3, headY + 6, 7, 3, EGA.RED);
    buf.setPixel(cx - 2, headY + 6, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 2, headY + 6, EGA.BRIGHT_WHITE);
  }
}
