import { EgaBuffer } from '../ega/framebuffer';
import { drawText } from '../ega/font';
import { EGA, EgaColor } from '../ega/palette';
import { drawQueenCrest } from '../ega/queenCrest';
import { Card, CardBackId, isRedSuit, rankLabel, Suit } from './types';

export const CARD_W = 34;
export const CARD_H = 46;

/**
 * Draw a crisp 7x7 mini suit icon representing each Queen instrument:
 * - guitars: Brian May's Red Special (Red)
 * - drums: Roger Taylor's Ludwig Drum & sticks (Red)
 * - microphones: Freddie Mercury's Half-Stand Mic (Black)
 * - bass: John Deacon's Fender Precision Bass (Black)
 */
export function drawSuitIcon(buf: EgaBuffer, suit: Suit, cx: number, cy: number): void {
  const x = (cx - 3) | 0;
  const y = (cy - 3) | 0;
  if (suit === 'guitars') {
    // Red Special diagonal guitar
    // Headstock & neck (top-right)
    buf.setPixel(x + 6, y + 0, EGA.BROWN);
    buf.setPixel(x + 5, y + 1, EGA.BROWN);
    buf.setPixel(x + 4, y + 2, EGA.BLACK);
    // Double-cutaway mahogany body (bottom-left)
    buf.fillRect(x + 1, y + 3, 4, 3, EGA.RED);
    buf.setPixel(x + 2, y + 2, EGA.RED);
    buf.setPixel(x + 0, y + 4, EGA.RED);
    buf.setPixel(x + 0, y + 5, EGA.RED);
    buf.setPixel(x + 1, y + 6, EGA.RED);
    buf.setPixel(x + 2, y + 6, EGA.RED);
    buf.setPixel(x + 3, y + 5, EGA.BRIGHT_RED);
    // White pickup/pickguard highlight
    buf.setPixel(x + 2, y + 4, EGA.BRIGHT_WHITE);
    buf.setPixel(x + 3, y + 3, EGA.DARK_GRAY);
  } else if (suit === 'drums') {
    // Ludwig drum + crossed sticks
    // Crossed sticks on top
    buf.setPixel(x + 1, y + 0, EGA.BROWN);
    buf.setPixel(x + 2, y + 1, EGA.BROWN);
    buf.setPixel(x + 5, y + 0, EGA.BROWN);
    buf.setPixel(x + 4, y + 1, EGA.BROWN);
    // Drum head (bright yellow/white rim)
    buf.hLine(x + 1, y + 2, 5, EGA.BRIGHT_YELLOW);
    // Red drum shell with gold lugs
    buf.fillRect(x + 0, y + 3, 7, 3, EGA.RED);
    buf.setPixel(x + 1, y + 4, EGA.BRIGHT_YELLOW);
    buf.setPixel(x + 3, y + 4, EGA.BRIGHT_YELLOW);
    buf.setPixel(x + 5, y + 4, EGA.BRIGHT_YELLOW);
    buf.hLine(x + 1, y + 6, 5, EGA.BRIGHT_RED);
  } else if (suit === 'microphones') {
    // Freddie's iconic half-stand microphone (angled)
    // Silver mesh ball
    buf.fillRect(x + 4, y + 0, 3, 3, EGA.DARK_GRAY);
    buf.setPixel(x + 5, y + 0, EGA.LIGHT_GRAY);
    buf.setPixel(x + 5, y + 1, EGA.BRIGHT_WHITE);
    // Half-stand pole angled down-left
    buf.line(x + 4, y + 2, x + 0, y + 6, EGA.BLACK);
    buf.line(x + 5, y + 2, x + 1, y + 6, EGA.DARK_GRAY);
    buf.setPixel(x + 3, y + 3, EGA.BLACK);
  } else {
    // John Deacon's Fender Precision Bass
    // Long headstock & neck (top-right)
    buf.setPixel(x + 6, y + 0, EGA.BLACK);
    buf.setPixel(x + 5, y + 0, EGA.DARK_GRAY);
    buf.line(x + 5, y + 1, x + 3, y + 3, EGA.BROWN);
    // Offset bass body (black + white pickguard)
    buf.fillRect(x + 0, y + 3, 4, 3, EGA.BLACK);
    buf.setPixel(x + 1, y + 2, EGA.BLACK);
    buf.setPixel(x + 1, y + 6, EGA.BLACK);
    buf.setPixel(x + 2, y + 6, EGA.BLACK);
    buf.setPixel(x + 1, y + 4, EGA.LIGHT_GRAY);
    buf.setPixel(x + 2, y + 4, EGA.BRIGHT_WHITE);
  }
}

/**
 * Draw detailed EGA centerpiece artwork for the 4 Queen Aces!
 */
function drawAceArtwork(buf: EgaBuffer, suit: Suit, x: number, y: number, w: number, h: number): void {
  const cx = x + (w >> 1);
  const cy = y + (h >> 1) + 2;

  // Decorative EGA laurel / gold frame inside Ace
  buf.strokeRect(x + 5, y + 12, w - 10, h - 18, isRedSuit(suit) ? EGA.RED : EGA.DARK_GRAY);
  buf.setPixel(x + 5, y + 12, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + w - 6, y + 12, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + 5, y + h - 7, EGA.BRIGHT_YELLOW);
  buf.setPixel(x + w - 6, y + h - 7, EGA.BRIGHT_YELLOW);

  if (suit === 'guitars') {
    // Detailed Brian May Red Special!
    // Mahogany double-cutaway body with stipple shading
    buf.fillEllipse(cx - 2, cy + 5, 7, 6, EGA.RED, EGA.BRIGHT_RED, 'stipple25');
    buf.fillCircle(cx - 5, cy + 1, 3, EGA.RED);
    buf.fillCircle(cx + 2, cy + 2, 3, EGA.RED);
    // Black pickguard
    buf.fillRect(cx - 4, cy + 3, 5, 5, EGA.BLACK);
    // 3 white Burns Tri-Sonic pickups + chrome switches
    buf.hLine(cx - 3, cy + 3, 4, EGA.BRIGHT_WHITE);
    buf.hLine(cx - 3, cy + 5, 4, EGA.BRIGHT_WHITE);
    buf.hLine(cx - 3, cy + 7, 4, EGA.LIGHT_GRAY);
    // Tremolo arm
    buf.line(cx - 1, cy + 8, cx + 4, cy + 10, EGA.LIGHT_GRAY);
    // Neck & ebony fretboard angled up-right
    buf.line(cx + 1, cy + 1, cx + 8, cy - 8, EGA.BLACK);
    buf.line(cx + 2, cy + 1, cx + 9, cy - 8, EGA.BROWN);
    // Headstock + 6 tuners
    buf.fillRect(cx + 7, cy - 10, 3, 3, EGA.RED);
    buf.setPixel(cx + 7, cy - 10, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx + 9, cy - 8, EGA.BRIGHT_YELLOW);
    // Silver sixpence coin pick in bottom-right corner
    buf.fillCircle(cx + 7, cy + 8, 2, EGA.LIGHT_GRAY, EGA.BRIGHT_WHITE, 'checker');
  } else if (suit === 'drums') {
    // Detailed Roger Taylor Ludwig Drum Kit!
    // Cymbal on stand (top-left)
    buf.line(cx - 8, cy - 7, cx - 8, cy + 9, EGA.DARK_GRAY);
    buf.fillEllipse(cx - 7, cy - 7, 5, 2, EGA.BRIGHT_YELLOW, EGA.BROWN, 'checker');
    // Hi-hat (top-right)
    buf.line(cx + 8, cy - 5, cx + 8, cy + 9, EGA.DARK_GRAY);
    buf.hLine(cx + 5, cy - 5, 6, EGA.BRIGHT_YELLOW);
    // Bass drum with Queen Q logo
    buf.fillCircle(cx, cy + 4, 7, EGA.RED, EGA.BRIGHT_RED, 'stipple25');
    buf.fillCircle(cx, cy + 4, 5, EGA.BRIGHT_WHITE);
    buf.strokeRect(cx - 2, cy + 2, 5, 4, EGA.RED);
    buf.setPixel(cx + 2, cy + 6, EGA.RED);
    // Twin mounted toms
    buf.fillRect(cx - 6, cy - 3, 5, 4, EGA.RED);
    buf.hLine(cx - 6, cy - 3, 5, EGA.BRIGHT_YELLOW);
    buf.fillRect(cx + 2, cy - 3, 5, 4, EGA.RED);
    buf.hLine(cx + 2, cy - 3, 5, EGA.BRIGHT_YELLOW);
    // Crossed drumsticks above
    buf.line(cx - 4, cy - 10, cx + 4, cy - 5, EGA.BROWN);
    buf.line(cx + 4, cy - 10, cx - 4, cy - 5, EGA.BROWN);
  } else if (suit === 'microphones') {
    // Detailed Freddie Mercury Half-Stand Mic with live spotlight!
    buf.ditherRect(x + 6, y + 13, w - 12, h - 20, EGA.BLACK, EGA.BLUE, 'stipple25');
    // Spotlight beam
    buf.line(cx - 5, cy - 10, cx + 6, cy + 10, EGA.BRIGHT_CYAN);
    // Iconic silver ball microphone
    buf.fillCircle(cx + 4, cy - 6, 4, EGA.LIGHT_GRAY, EGA.DARK_GRAY, 'checker');
    buf.setPixel(cx + 3, cy - 8, EGA.BRIGHT_WHITE);
    buf.setPixel(cx + 4, cy - 7, EGA.BRIGHT_WHITE);
    buf.line(cx + 1, cy - 6, cx + 7, cy - 6, EGA.BLACK);
    // Mic clip & half-stand pole (bottomless!)
    buf.line(cx + 2, cy - 3, cx - 7, cy + 10, EGA.LIGHT_GRAY);
    buf.line(cx + 3, cy - 3, cx - 6, cy + 10, EGA.BRIGHT_WHITE);
    buf.line(cx + 1, cy - 3, cx - 8, cy + 10, EGA.DARK_GRAY);
    // Black tape wrapped at the bottomless end
    buf.fillRect(cx - 8, cy + 8, 3, 3, EGA.RED);
    // Little gold crown above mic
    buf.hLine(cx - 6, cy - 8, 5, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 6, cy - 9, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 4, cy - 10, EGA.BRIGHT_YELLOW);
    buf.setPixel(cx - 2, cy - 9, EGA.BRIGHT_YELLOW);
  } else {
    // Detailed John Deacon Fender Precision Bass!
    // Glossy black body with pearloid white pickguard
    buf.fillEllipse(cx - 3, cy + 5, 7, 5, EGA.BLACK, EGA.DARK_GRAY, 'stipple25');
    buf.fillCircle(cx - 6, cy + 1, 3, EGA.BLACK);
    buf.fillEllipse(cx - 2, cy + 5, 4, 3, EGA.BRIGHT_WHITE, EGA.LIGHT_GRAY, 'stipple25');
    // Split P-bass pickup & chrome knobs
    buf.fillRect(cx - 4, cy + 3, 3, 2, EGA.BLACK);
    buf.setPixel(cx - 1, cy + 7, EGA.LIGHT_GRAY);
    buf.setPixel(cx + 1, cy + 7, EGA.LIGHT_GRAY);
    // Maple neck angled up-right
    buf.line(cx + 1, cy + 1, cx + 8, cy - 8, EGA.BROWN);
    buf.line(cx + 2, cy + 1, cx + 9, cy - 8, EGA.BRIGHT_YELLOW);
    // Classic 4-in-line Fender headstock
    buf.fillRect(cx + 6, cy - 11, 4, 3, EGA.BROWN);
    buf.setPixel(cx + 6, cy - 11, EGA.LIGHT_GRAY);
    buf.setPixel(cx + 7, cy - 11, EGA.LIGHT_GRAY);
    buf.setPixel(cx + 8, cy - 10, EGA.LIGHT_GRAY);
    buf.setPixel(cx + 9, cy - 10, EGA.LIGHT_GRAY);
    // Musical bass-clef dots
    buf.setPixel(cx - 7, cy - 7, EGA.BRIGHT_CYAN);
    buf.setPixel(cx - 5, cy - 8, EGA.BRIGHT_CYAN);
  }
}

/**
 * Draw the Robbie Williams Joker card (also serves as the Old Maid!).
 */
function drawRobbieJoker(buf: EgaBuffer, x: number, y: number, w: number, h: number): void {
  // Bordered purple/gold festive Joker frame
  buf.strokeRect(x + 3, y + 3, w - 6, h - 6, EGA.MAGENTA);
  buf.ditherRect(x + 4, y + 4, w - 8, h - 8, EGA.BLUE, EGA.MAGENTA, 'stipple25');

  const cx = x + (w >> 1);
  const cy = y + (h >> 1);

  // Jester/rockstar collar (red & yellow)
  buf.fillRect(cx - 8, cy + 7, 16, 7, EGA.RED);
  buf.ditherRect(cx - 5, cy + 8, 10, 6, EGA.BRIGHT_WHITE, EGA.LIGHT_GRAY, 'checker');
  // Little gold bells on collar
  buf.setPixel(cx - 7, cy + 8, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + 7, cy + 8, EGA.BRIGHT_YELLOW);

  // Robbie's head (EGA dithered skin tone)
  buf.fillEllipse(cx, cy - 1, 6, 7, EGA.BRIGHT_RED, EGA.RED, 'stipple25');
  // Cheeky spiky dark hair
  buf.fillRect(cx - 6, cy - 9, 12, 4, EGA.BLACK);
  buf.setPixel(cx - 4, cy - 10, EGA.BLACK);
  buf.setPixel(cx - 1, cy - 11, EGA.BLACK);
  buf.setPixel(cx + 2, cy - 10, EGA.BLACK);
  buf.setPixel(cx + 5, cy - 10, EGA.BLACK);
  buf.setPixel(cx + 0, cy - 9, EGA.DARK_GRAY);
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
  buf.line(cx + 8, cy + 5, cx + 10, cy + 10, EGA.BLACK);

  // Top & bottom labels
  drawText(buf, 'JOKER', cx, y + 5, { color: EGA.BRIGHT_YELLOW, align: 'center' });
  drawText(buf, 'ROBBIE', cx, y + h - 11, { color: EGA.BRIGHT_WHITE, align: 'center' });
}

/**
 * Draw Court Card (J / Q / K) center emblem.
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
  const cy = y + (h >> 1) + 2;
  const primary = red ? EGA.RED : EGA.BLUE;
  const accent = red ? EGA.BRIGHT_YELLOW : EGA.BRIGHT_CYAN;

  buf.strokeRect(x + 5, y + 12, w - 10, h - 18, primary);
  buf.ditherRect(x + 6, y + 13, w - 12, h - 20, primary, EGA.BLACK, 'stipple25');

  // Royal crown
  buf.fillRect(cx - 6, cy - 7, 13, 4, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx - 6, cy - 9, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx - 6, cy - 8, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, cy - 10, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, cy - 9, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx, cy - 8, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + 6, cy - 9, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx + 6, cy - 8, EGA.BRIGHT_YELLOW);
  buf.setPixel(cx - 3, cy - 6, EGA.BRIGHT_RED);
  buf.setPixel(cx, cy - 6, EGA.BRIGHT_CYAN);
  buf.setPixel(cx + 3, cy - 6, EGA.BRIGHT_RED);

  // Face / royal medallion
  buf.fillEllipse(cx, cy + 1, 5, 5, EGA.BRIGHT_RED, EGA.RED, 'stipple25');
  buf.setPixel(cx - 2, cy, EGA.BLACK);
  buf.setPixel(cx + 2, cy, EGA.BLACK);
  if (card.rank === 13) {
    // King: Freddie mustache!
    buf.hLine(cx - 2, cy + 3, 5, EGA.BLACK);
  } else if (card.rank === 12) {
    // Queen: glamorous eyes & smile
    buf.setPixel(cx - 3, cy - 1, EGA.BRIGHT_CYAN);
    buf.setPixel(cx + 3, cy - 1, EGA.BRIGHT_CYAN);
    buf.hLine(cx - 1, cy + 3, 3, EGA.BRIGHT_RED);
  } else {
    // Jack: cool shades
    buf.hLine(cx - 3, cy, 7, EGA.BLACK);
  }

  // Suit badge at bottom
  drawSuitIcon(buf, card.suit, cx, cy + 9);
  buf.setPixel(x + 6, y + 13, accent);
  buf.setPixel(x + w - 7, y + h - 8, accent);
}

/**
 * Render one of the 9 iconic Queen Card Backs inside (x, y, w, h).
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
      // 1. Queen Crest (scaled EGA Queen Crest on black + gold frame)
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.BRIGHT_YELLOW);
      const scale = Math.min((iw - 2) / 250, (ih - 6) / 178);
      const dw = Math.round(250 * scale);
      const dh = Math.round(178 * scale);
      drawQueenCrest(buf, ix + ((iw - dw) >> 1), iy + ((ih - dh) >> 1), scale, true);
      break;
    }
    case 1: {
      // 2. Live Aid '85 (Wembley arch, spotlights & clapping sea)
      buf.ditherRect(ix, iy, iw, ih, EGA.BLUE, EGA.BLACK, 'stipple25');
      // Yellow/cyan spotlight beams
      buf.line(ix + 2, iy + 1, cx + 3, iy + ih - 12, EGA.BRIGHT_YELLOW);
      buf.line(ix + iw - 3, iy + 1, cx - 3, iy + ih - 12, EGA.BRIGHT_CYAN);
      buf.line(cx, iy + 1, cx, iy + ih - 12, EGA.BRIGHT_WHITE);
      // Wembley stage banner
      buf.fillRect(ix + 2, iy + 12, iw - 4, 8, EGA.BRIGHT_WHITE);
      buf.fillRect(ix + 3, iy + 13, iw - 6, 6, EGA.RED);
      drawText(buf, '85', cx, iy + 13, { color: EGA.BRIGHT_YELLOW, align: 'center' });
      // Clapping crowd silhouette
      buf.ditherRect(ix, iy + ih - 11, iw, 11, EGA.BROWN, EGA.RED, 'checker');
      for (let px = ix + 1; px < ix + iw - 1; px += 3) {
        buf.setPixel(px, iy + ih - 12, EGA.BRIGHT_YELLOW);
      }
      break;
    }
    case 2: {
      // 3. Bohemian Rhapsody (iconic 4-head diamond on pure black)
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.DARK_GRAY);
      // Top head (Brian), Left (Roger), Right (John), Bottom (Freddie)
      const heads: Array<[number, number, EgaColor]> = [
        [cx, iy + 8, EGA.BRIGHT_WHITE],
        [cx - 7, cy, EGA.BRIGHT_YELLOW],
        [cx + 7, cy, EGA.LIGHT_GRAY],
        [cx, iy + ih - 9, EGA.BRIGHT_CYAN],
      ];
      for (const [hx, hy, rim] of heads) {
        buf.fillCircle(hx, hy, 4, EGA.LIGHT_GRAY, EGA.DARK_GRAY, 'checker');
        buf.setPixel(hx - 1, hy - 3, rim);
        buf.setPixel(hx, hy - 3, rim);
        buf.setPixel(hx - 1, hy, EGA.BLACK);
        buf.setPixel(hx + 1, hy, EGA.BLACK);
      }
      break;
    }
    case 3: {
      // 4. News of the World (Frank the Giant Robot!)
      buf.ditherRect(ix, iy, iw, ih, EGA.GREEN, EGA.BLACK, 'stipple25');
      // Robot head
      buf.fillEllipse(cx, cy - 4, 9, 10, EGA.LIGHT_GRAY, EGA.DARK_GRAY, 'checker');
      // Glowing red/yellow robot eyes
      buf.fillRect(cx - 6, cy - 6, 4, 3, EGA.BRIGHT_RED);
      buf.setPixel(cx - 5, cy - 5, EGA.BRIGHT_YELLOW);
      buf.fillRect(cx + 2, cy - 6, 4, 3, EGA.BRIGHT_RED);
      buf.setPixel(cx + 3, cy - 5, EGA.BRIGHT_YELLOW);
      // Sad/intense robot mouth & metallic nose
      buf.vLine(cx, cy - 4, 5, EGA.BLACK);
      buf.hLine(cx - 4, cy + 2, 9, EGA.BLACK);
      // Giant robot fingers gripping bottom
      buf.fillRect(ix + 2, iy + ih - 8, iw - 4, 6, EGA.DARK_GRAY);
      for (let fx = ix + 4; fx < ix + iw - 4; fx += 5) {
        buf.fillRect(fx, iy + ih - 9, 3, 7, EGA.LIGHT_GRAY);
      }
      break;
    }
    case 4: {
      // 5. Wembley '86 (Freddie yellow jacket + raised fist!)
      buf.ditherRect(ix, iy, iw, ih, EGA.BLUE, EGA.CYAN, 'checker');
      // White spotlight halo
      buf.fillCircle(cx, cy - 3, 10, EGA.BRIGHT_CYAN, EGA.BLUE, 'stipple25');
      // Raised fist arm
      buf.line(cx + 3, cy - 2, cx + 8, iy + 4, EGA.BRIGHT_YELLOW);
      buf.line(cx + 4, cy - 2, cx + 9, iy + 4, EGA.BRIGHT_YELLOW);
      buf.fillRect(cx + 7, iy + 2, 3, 3, EGA.BRIGHT_RED);
      // Yellow military jacket torso
      buf.fillRect(cx - 6, cy - 1, 11, 12, EGA.BRIGHT_YELLOW);
      buf.hLine(cx - 5, cy + 2, 9, EGA.BROWN);
      buf.hLine(cx - 5, cy + 5, 9, EGA.BROWN);
      buf.hLine(cx - 5, cy + 8, 9, EGA.BROWN);
      // Head + mustache
      buf.fillCircle(cx - 1, cy - 6, 4, EGA.BRIGHT_RED);
      buf.fillRect(cx - 4, cy - 10, 6, 3, EGA.BLACK);
      buf.hLine(cx - 2, cy - 5, 3, EGA.BLACK);
      // White trousers with red stripe
      buf.fillRect(cx - 5, cy + 11, 9, ih - (cy + 11 - iy), EGA.BRIGHT_WHITE);
      buf.vLine(cx - 5, cy + 11, ih - (cy + 11 - iy), EGA.RED);
      break;
    }
    case 5: {
      // 6. The Red Special (Brian's guitar + sixpence on royal black/gold)
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.strokeRect(ix + 1, iy + 1, iw - 2, ih - 2, EGA.BROWN);
      // Large diagonal Red Special
      buf.fillEllipse(cx - 2, cy + 7, 8, 7, EGA.RED, EGA.BRIGHT_RED, 'stipple25');
      buf.fillRect(cx - 4, cy + 5, 5, 5, EGA.BLACK);
      buf.hLine(cx - 3, cy + 6, 3, EGA.BRIGHT_WHITE);
      buf.hLine(cx - 3, cy + 8, 3, EGA.BRIGHT_WHITE);
      buf.line(cx + 1, cy + 2, cx + 9, iy + 4, EGA.BROWN);
      buf.line(cx + 2, cy + 2, cx + 10, iy + 4, EGA.BLACK);
      buf.fillRect(cx + 8, iy + 2, 3, 4, EGA.RED);
      // Silver sixpence
      buf.fillCircle(ix + 6, iy + 7, 3, EGA.LIGHT_GRAY, EGA.BRIGHT_WHITE, 'checker');
      break;
    }
    case 6: {
      // 7. I Want to Break Free (pink/magenta + black/white checkered floor + vacuum)
      buf.ditherRect(ix, iy, iw, ih - 14, EGA.MAGENTA, EGA.BRIGHT_MAGENTA, 'stipple25');
      // Black & white checkered kitchen floor
      for (let py = iy + ih - 14; py < iy + ih; py += 4) {
        for (let px = ix; px < ix + iw; px += 4) {
          const even = (((px - ix) >> 2) + ((py - iy) >> 2)) % 2 === 0;
          buf.fillRect(
            px,
            py,
            Math.min(4, ix + iw - px),
            Math.min(4, iy + ih - py),
            even ? EGA.BLACK : EGA.BRIGHT_WHITE
          );
        }
      }
      // Retro vacuum cleaner
      buf.line(cx + 4, iy + 5, cx - 2, cy + 6, EGA.LIGHT_GRAY);
      buf.fillRect(cx - 7, cy + 5, 10, 5, EGA.BRIGHT_RED);
      buf.fillRect(cx - 2, cy - 3, 5, 8, EGA.RED);
      buf.setPixel(cx + 4, iy + 5, EGA.BRIGHT_YELLOW);
      break;
    }
    case 7: {
      // 8. The Miracle (4 merged band faces in a surreal horizontal row)
      buf.fillRect(ix, iy, iw, ih, EGA.BLACK);
      buf.ditherRect(ix + 1, iy + 4, iw - 2, ih - 8, EGA.BROWN, EGA.BRIGHT_RED, 'checker');
      // 5 eyes in a row (classic Miracle album cover gag!)
      const eyeY = cy - 2;
      for (let e = 0; e < 5; e++) {
        const ex = ix + 3 + e * Math.floor((iw - 6) / 4);
        buf.fillRect(ex - 1, eyeY - 1, 3, 2, EGA.BRIGHT_WHITE);
        buf.setPixel(ex, eyeY, EGA.BLACK);
      }
      // Curly hair canopy on top
      buf.ditherRect(ix + 1, iy + 1, iw - 2, 7, EGA.BLACK, EGA.DARK_GRAY, 'checker');
      // Mustache & chin
      buf.hLine(cx - 4, cy + 6, 9, EGA.BLACK);
      buf.strokeRect(ix, iy, iw, ih, EGA.BRIGHT_YELLOW);
      break;
    }
    case 8: {
      // 9. Freddie's Iconic Black & White Harlequin Bodysuit Diamond Pattern!
      const cell = 7;
      for (let py = 0; py < ih; py++) {
        for (let px = 0; px < iw; px++) {
          // Diamond coordinates (elongated vertically like Freddie's unitard)
          const u = Math.floor((px + py * 0.65) / cell);
          const v = Math.floor((px - py * 0.65 + 100) / cell);
          const isBlack = ((u + v) & 1) === 0;
          buf.setPixel(ix + px, iy + py, isBlack ? EGA.BLACK : EGA.BRIGHT_WHITE);
        }
      }
      // Crisp silver/red trim border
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

  // Top-left rank & mini suit icon
  drawText(buf, label, x + 3, y + 3, { color: ink });
  drawSuitIcon(buf, card.suit, x + w - 6, y + 6);

  // Centerpiece
  if (card.rank === 1) {
    drawAceArtwork(buf, card.suit, x, y, w, h);
  } else if (card.rank >= 11) {
    drawCourtArtwork(buf, card, x, y, w, h);
  } else {
    // Clean pip layout for 2..10
    const cx = x + (w >> 1);
    const cy = y + (h >> 1) + 2;
    if (card.rank === 2) {
      drawSuitIcon(buf, card.suit, cx, cy - 8);
      drawSuitIcon(buf, card.suit, cx, cy + 8);
    } else if (card.rank === 3) {
      drawSuitIcon(buf, card.suit, cx, cy - 9);
      drawSuitIcon(buf, card.suit, cx, cy);
      drawSuitIcon(buf, card.suit, cx, cy + 9);
    } else if (card.rank === 4) {
      drawSuitIcon(buf, card.suit, cx - 7, cy - 7);
      drawSuitIcon(buf, card.suit, cx + 7, cy - 7);
      drawSuitIcon(buf, card.suit, cx - 7, cy + 7);
      drawSuitIcon(buf, card.suit, cx + 7, cy + 7);
    } else if (card.rank === 5) {
      drawSuitIcon(buf, card.suit, cx - 7, cy - 8);
      drawSuitIcon(buf, card.suit, cx + 7, cy - 8);
      drawSuitIcon(buf, card.suit, cx, cy);
      drawSuitIcon(buf, card.suit, cx - 7, cy + 8);
      drawSuitIcon(buf, card.suit, cx + 7, cy + 8);
    } else {
      // 6..10: bold centered rank watermark + 2 flanking suit icons for ultra-crisp EGA readability!
      buf.strokeRect(x + 5, y + 13, w - 10, h - 19, EGA.LIGHT_GRAY);
      drawSuitIcon(buf, card.suit, cx, cy - 6);
      drawText(buf, label, cx, cy + 2, { color: ink, align: 'center', bold: true });
      drawSuitIcon(buf, card.suit, cx - 7, cy + 9);
      drawSuitIcon(buf, card.suit, cx + 7, cy + 9);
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
  buf.ditherRect(x + 1, y + 1, w - 2, h - 2, EGA.GREEN, EGA.BLACK, 'stipple25');
  buf.strokeRect(x, y, w, h, EGA.BRIGHT_GREEN);
  if (suit) {
    drawSuitIcon(buf, suit, x + (w >> 1), y + (h >> 1));
  } else if (label) {
    drawText(buf, label, x + (w >> 1), y + (h >> 1) - 3, {
      color: EGA.BRIGHT_GREEN,
      align: 'center',
    });
  }
}
