import { EGA, EgaColor, EGA_RGB, SCREEN_HEIGHT, SCREEN_WIDTH } from './palette';

export type DitherPattern = 'checker' | 'stipple25' | 'stipple75' | 'hstripe' | 'vstripe' | 'diag';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

/**
 * Strict 320x200 16-color indexed EGA framebuffer.
 * Every pixel stores an integer 0..15. Blitting converts strictly via EGA_RGB.
 */
export class EgaBuffer {
  readonly width = SCREEN_WIDTH;
  readonly height = SCREEN_HEIGHT;
  readonly pixels = new Uint8Array(SCREEN_WIDTH * SCREEN_HEIGHT);

  clear(color: EgaColor = EGA.BLACK): void {
    this.pixels.fill(color & 0x0f);
  }

  setPixel(x: number, y: number, color: EgaColor): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    this.pixels[iy * this.width + ix] = color & 0x0f;
  }

  getPixel(x: number, y: number): EgaColor {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return EGA.BLACK;
    return this.pixels[iy * this.width + ix] as EgaColor;
  }

  private pickDither(
    x: number,
    y: number,
    c1: EgaColor,
    c2: EgaColor,
    pattern: DitherPattern
  ): EgaColor {
    switch (pattern) {
      case 'checker':
        return ((x + y) & 1) === 0 ? c1 : c2;
      case 'stipple25':
        return (x & 1) === 0 && (y & 1) === 0 ? c2 : c1;
      case 'stipple75':
        return (x & 1) === 0 && (y & 1) === 0 ? c1 : c2;
      case 'hstripe':
        return (y & 1) === 0 ? c1 : c2;
      case 'vstripe':
        return (x & 1) === 0 ? c1 : c2;
      case 'diag':
        return ((x + y) % 3) === 0 ? c2 : c1;
    }
  }

  setDitherPixel(
    x: number,
    y: number,
    c1: EgaColor,
    c2: EgaColor,
    pattern: DitherPattern = 'checker'
  ): void {
    this.setPixel(x, y, this.pickDither(x | 0, y | 0, c1, c2, pattern));
  }

  fillRect(x: number, y: number, w: number, h: number, color: EgaColor): void {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.width, (x + w) | 0);
    const y1 = Math.min(this.height, (y + h) | 0);
    const c = color & 0x0f;
    for (let py = y0; py < y1; py++) {
      const row = py * this.width;
      for (let px = x0; px < x1; px++) {
        this.pixels[row + px] = c;
      }
    }
  }

  ditherRect(
    x: number,
    y: number,
    w: number,
    h: number,
    c1: EgaColor,
    c2: EgaColor,
    pattern: DitherPattern = 'checker'
  ): void {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.width, (x + w) | 0);
    const y1 = Math.min(this.height, (y + h) | 0);
    for (let py = y0; py < y1; py++) {
      const row = py * this.width;
      for (let px = x0; px < x1; px++) {
        this.pixels[row + px] = this.pickDither(px, py, c1, c2, pattern);
      }
    }
  }

  strokeRect(x: number, y: number, w: number, h: number, color: EgaColor): void {
    this.hLine(x, y, w, color);
    this.hLine(x, y + h - 1, w, color);
    this.vLine(x, y, h, color);
    this.vLine(x + w - 1, y, h, color);
  }

  hLine(x: number, y: number, len: number, color: EgaColor): void {
    const iy = y | 0;
    if (iy < 0 || iy >= this.height) return;
    const x0 = Math.max(0, x | 0);
    const x1 = Math.min(this.width, (x + len) | 0);
    const row = iy * this.width;
    const c = color & 0x0f;
    for (let px = x0; px < x1; px++) {
      this.pixels[row + px] = c;
    }
  }

  vLine(x: number, y: number, len: number, color: EgaColor): void {
    const ix = x | 0;
    if (ix < 0 || ix >= this.width) return;
    const y0 = Math.max(0, y | 0);
    const y1 = Math.min(this.height, (y + len) | 0);
    const c = color & 0x0f;
    for (let py = y0; py < y1; py++) {
      this.pixels[py * this.width + ix] = c;
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: EgaColor): void {
    let ix0 = x0 | 0;
    let iy0 = y0 | 0;
    const ix1 = x1 | 0;
    const iy1 = y1 | 0;
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      this.setPixel(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  fillEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    c1: EgaColor,
    c2?: EgaColor,
    pattern: DitherPattern = 'checker'
  ): void {
    if (rx <= 0 || ry <= 0) return;
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const rx2 = rx * rx;
    const ry2 = ry * ry;
    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      const dy2 = (dy * dy) / ry2;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        if ((dx * dx) / rx2 + dy2 <= 1.0) {
          this.setPixel(px, py, c2 !== undefined ? this.pickDither(px, py, c1, c2, pattern) : c1);
        }
      }
    }
  }

  fillCircle(
    cx: number,
    cy: number,
    r: number,
    c1: EgaColor,
    c2?: EgaColor,
    pattern: DitherPattern = 'checker'
  ): void {
    this.fillEllipse(cx, cy, r, r, c1, c2, pattern);
  }

  /**
   * Draw an iconic 1989 Hoyle green felt table with red/yellow dotted wood border.
   */
  drawHoyleTable(topOffset = 10): void {
    // Classic EGA Green felt
    this.fillRect(0, topOffset, this.width, this.height - topOffset, EGA.GREEN);

    // Outer black line
    this.strokeRect(0, topOffset, this.width, this.height - topOffset, EGA.BLACK);

    // Red/Bright-Red/Yellow braided trim border (3px thick) matching Hoyle screenshot
    const bx = 1;
    const by = topOffset + 1;
    const bw = this.width - 2;
    const bh = this.height - topOffset - 2;

    this.strokeRect(bx, by, bw, bh, EGA.RED);
    this.strokeRect(bx + 1, by + 1, bw - 2, bh - 2, EGA.BRIGHT_RED);
    this.strokeRect(bx + 2, by + 2, bw - 4, bh - 4, EGA.RED);

    // Dotted yellow/brown studs along the border
    for (let x = bx + 2; x < bx + bw - 2; x += 4) {
      this.setPixel(x, by + 1, EGA.BRIGHT_YELLOW);
      this.setPixel(x, by + bh - 2, EGA.BRIGHT_YELLOW);
    }
    for (let y = by + 2; y < by + bh - 2; y += 4) {
      this.setPixel(bx + 1, y, EGA.BRIGHT_YELLOW);
      this.setPixel(bx + bw - 2, y, EGA.BRIGHT_YELLOW);
    }

    // Inner dark shadow line
    this.strokeRect(bx + 3, by + 3, bw - 6, bh - 6, EGA.BLACK);
  }

  /**
   * Classic Sierra SCI0 modal/panel box with crisp double border & drop shadow.
   */
  drawSciBox(
    x: number,
    y: number,
    w: number,
    h: number,
    bg: EgaColor = EGA.BRIGHT_WHITE,
    border: EgaColor = EGA.BLACK,
    innerAccent: EgaColor = EGA.DARK_GRAY
  ): void {
    // Drop shadow (checkerboard dark gray/black)
    this.fillRect(x + 3, y + 3, w, h, EGA.BLACK);
    this.fillRect(x, y, w, h, bg);
    this.strokeRect(x, y, w, h, border);
    this.strokeRect(x + 2, y + 2, w - 4, h - 4, innerAccent);
  }

  /**
   * Hoyle-style red banner button (as seen on SELECT YOUR GAME).
   */
  drawRedBannerButton(
    x: number,
    y: number,
    w: number,
    h: number,
    hovered = false,
    pressed = false
  ): void {
    const fill = hovered ? EGA.BRIGHT_RED : EGA.RED;
    // Shadow
    this.fillRect(x + 1, y + 1, w, h, EGA.BLACK);
    this.fillRect(x, y, w, h, fill);
    // Decorative notched horizontal edges
    this.hLine(x - 2, y, w + 4, EGA.BLACK);
    this.hLine(x - 2, y + h - 1, w + 4, EGA.BLACK);
    this.vLine(x, y, h, pressed ? EGA.BLACK : EGA.BRIGHT_RED);
    this.vLine(x + w - 1, y, h, EGA.BLACK);
    if (hovered) {
      this.strokeRect(x + 1, y + 1, w - 2, h - 2, EGA.BRIGHT_YELLOW);
    }
  }

  /**
   * Blit indexed 320x200 buffer strictly through the 16-color EGA LUT into RGBA ImageData.
   */
  blitToImageData(img: ImageData): void {
    const out = img.data;
    const src = this.pixels;
    const len = src.length;
    for (let i = 0, j = 0; i < len; i++, j += 4) {
      const rgb = EGA_RGB[src[i] & 0x0f];
      out[j] = rgb[0];
      out[j + 1] = rgb[1];
      out[j + 2] = rgb[2];
      out[j + 3] = 255;
    }
  }
}
