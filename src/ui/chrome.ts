import { EgaBuffer, pointInRect, Rect } from '../ega/framebuffer';
import { drawText, drawWrappedText } from '../ega/font';
import { EGA } from '../ega/palette';

export type GameId = 'crazy-eights' | 'old-maid' | 'hearts' | 'gin-rummy' | 'cribbage' | 'klondike';

export type SpeedSetting = 'slow' | 'normal' | 'fast';
export type SoundMode = 'adlib' | 'pcspeaker' | 'off';

export interface MenuDropdownItem {
  id: string;
  label: string;
  checked?: boolean;
  disabled?: boolean;
}

export interface MenuBarState {
  openMenu: 'queen' | 'game' | 'speed' | 'sound' | null;
}

export const MENU_BAR_H = 10;

const MENU_TABS: ReadonlyArray<{ id: 'queen' | 'game' | 'speed' | 'sound'; label: string; rect: Rect }> = [
  { id: 'queen', label: '', rect: { x: 4, y: 0, w: 14, h: 10 } },
  { id: 'game', label: 'Game', rect: { x: 22, y: 0, w: 34, h: 10 } },
  { id: 'speed', label: 'Speed', rect: { x: 60, y: 0, w: 40, h: 10 } },
  { id: 'sound', label: 'Sound', rect: { x: 104, y: 0, w: 40, h: 10 } },
];

export function getMenuItems(
  menu: 'queen' | 'game' | 'speed' | 'sound',
  speed: SpeedSetting,
  sound: SoundMode,
  inGame: boolean,
  musicEnabled = true
): MenuDropdownItem[] {
  if (menu === 'queen') {
    return [
      { id: 'about', label: 'About Queen Cards' },
      { id: 'splash', label: 'Title Splash' },
    ];
  }
  if (menu === 'game') {
    return [
      { id: 'new-hand', label: 'New Game / Deal', disabled: !inGame },
      { id: 'select-game', label: 'Select Game...' },
      { id: 'select-opponents', label: 'Change Opponents...', disabled: !inGame },
      { id: 'rules', label: 'Game Rules', disabled: !inGame },
    ];
  }
  if (menu === 'speed') {
    return [
      { id: 'speed-slow', label: 'Slow (1989 XT)', checked: speed === 'slow' },
      { id: 'speed-normal', label: 'Normal (386)', checked: speed === 'normal' },
      { id: 'speed-fast', label: 'Fast (Turbo!)', checked: speed === 'fast' },
    ];
  }
  return [
    { id: 'sound-adlib', label: 'AdLib Synth', checked: sound === 'adlib' },
    { id: 'sound-pcspeaker', label: 'PC Speaker', checked: sound === 'pcspeaker' },
    { id: 'sound-off', label: 'Sound Off', checked: sound === 'off' },
    { id: 'music-toggle', label: musicEnabled ? 'Music: On' : 'Music: Off', checked: musicEnabled },
  ];
}

export function drawMenuBar(
  buf: EgaBuffer,
  state: MenuBarState,
  speed: SpeedSetting,
  sound: SoundMode,
  inGame: boolean,
  statusRight?: string,
  musicEnabled = true
): void {
  // White SCI0 top bar
  buf.fillRect(0, 0, 320, MENU_BAR_H, EGA.BRIGHT_WHITE);
  buf.hLine(0, MENU_BAR_H - 1, 320, EGA.BLACK);

  // Mini Queen Crown icon in top-left (replaces Sierra mountain!)
  const crownBg = state.openMenu === 'queen' ? EGA.BLACK : EGA.BRIGHT_WHITE;
  const crownFg = state.openMenu === 'queen' ? EGA.BRIGHT_YELLOW : EGA.RED;
  buf.fillRect(4, 0, 14, 9, crownBg);
  // 9x6 pixel crown
  buf.hLine(6, 7, 9, crownFg);
  buf.hLine(6, 6, 9, EGA.BRIGHT_YELLOW);
  buf.fillRect(6, 4, 9, 2, crownFg);
  buf.setPixel(6, 3, crownFg);
  buf.setPixel(10, 2, crownFg);
  buf.setPixel(10, 3, crownFg);
  buf.setPixel(14, 3, crownFg);
  buf.setPixel(8, 5, EGA.BRIGHT_YELLOW);
  buf.setPixel(10, 5, EGA.BRIGHT_CYAN);
  buf.setPixel(12, 5, EGA.BRIGHT_YELLOW);

  // Menu labels
  for (const tab of MENU_TABS) {
    if (tab.id === 'queen') continue;
    const isOpen = state.openMenu === tab.id;
    if (isOpen) {
      buf.fillRect(tab.rect.x, 0, tab.rect.w, 9, EGA.BLACK);
    }
    drawText(buf, tab.label, tab.rect.x + 3, 1, {
      color: isOpen ? EGA.BRIGHT_WHITE : EGA.BLACK,
    });
  }

  if (statusRight) {
    drawText(buf, statusRight, 315, 1, { color: EGA.DARK_GRAY, align: 'right' });
  }

  // Dropdown panel if open
  if (state.openMenu) {
    const tab = MENU_TABS.find((t) => t.id === state.openMenu)!;
    const items = getMenuItems(state.openMenu, speed, sound, inGame, musicEnabled);
    const boxW = 132;
    const itemH = 11;
    const boxH = items.length * itemH + 6;
    const bx = Math.min(tab.rect.x, 320 - boxW - 4);
    const by = MENU_BAR_H;

    buf.drawSciBox(bx, by, boxW, boxH, EGA.BRIGHT_WHITE, EGA.BLACK, EGA.LIGHT_GRAY);
    items.forEach((item, idx) => {
      const iy = by + 4 + idx * itemH;
      const prefix = item.checked ? '* ' : '  ';
      drawText(buf, prefix + item.label, bx + 6, iy + 1, {
        color: item.disabled ? EGA.LIGHT_GRAY : EGA.BLACK,
      });
    });
  }
}

export function handleMenuBarClick(
  mx: number,
  my: number,
  state: MenuBarState,
  speed: SpeedSetting,
  sound: SoundMode,
  inGame: boolean,
  musicEnabled = true
): { consumed: boolean; action?: string; nextOpen: MenuBarState['openMenu'] } {
  // Click inside top bar
  if (my < MENU_BAR_H) {
    for (const tab of MENU_TABS) {
      if (pointInRect(mx, my, tab.rect)) {
        const nextOpen = state.openMenu === tab.id ? null : tab.id;
        return { consumed: true, nextOpen };
      }
    }
    return { consumed: true, nextOpen: null };
  }

  // Click inside open dropdown
  if (state.openMenu) {
    const tab = MENU_TABS.find((t) => t.id === state.openMenu)!;
    const items = getMenuItems(state.openMenu, speed, sound, inGame, musicEnabled);
    const boxW = 132;
    const itemH = 11;
    const boxH = items.length * itemH + 6;
    const bx = Math.min(tab.rect.x, 320 - boxW - 4);
    const by = MENU_BAR_H;

    if (pointInRect(mx, my, { x: bx, y: by, w: boxW, h: boxH })) {
      const idx = Math.floor((my - (by + 4)) / itemH);
      const item = items[idx];
      if (item && !item.disabled) {
        return { consumed: true, action: item.id, nextOpen: null };
      }
      return { consumed: true, nextOpen: state.openMenu };
    }
    // Clicked outside dropdown -> close it
    return { consumed: true, nextOpen: null };
  }

  return { consumed: false, nextOpen: null };
}

/**
 * Draw a classic Sierra SCI0 modal dialog (About / Rules / Victory).
 */
export function drawModalDialog(
  buf: EgaBuffer,
  title: string,
  bodyLines: string[],
  buttonText = 'OK'
): Rect {
  const w = 264;
  const h = Math.min(168, 46 + bodyLines.length * 10);
  const x = (320 - w) >> 1;
  const y = Math.max(16, (200 - h) >> 1);

  buf.drawSciBox(x, y, w, h, EGA.BRIGHT_WHITE, EGA.BLACK, EGA.BLUE);
  buf.fillRect(x + 3, y + 3, w - 6, 12, EGA.BLUE);
  drawText(buf, title, 160, y + 5, { color: EGA.BRIGHT_YELLOW, align: 'center', bold: true });

  let cy = y + 19;
  for (const line of bodyLines) {
    const used = drawWrappedText(buf, line, x + 8, cy, w - 16, { color: EGA.BLACK }, 9);
    cy += used * 9 + 1;
    if (cy > y + h - 22) break;
  }

  const btnW = Math.max(48, buttonText.length * 7 + 16);
  const btnRect: Rect = {
    x: 160 - (btnW >> 1),
    y: y + h - 18,
    w: btnW,
    h: 13,
  };
  buf.drawRedBannerButton(btnRect.x, btnRect.y, btnRect.w, btnRect.h, false);
  drawText(buf, buttonText, btnRect.x + (btnRect.w >> 1), btnRect.y + 3, {
    color: EGA.BRIGHT_WHITE,
    align: 'center',
  });

  return btnRect;
}

/**
 * Draw a classic 1989 Sierra Hoyle speech bubble with a pointed tail aimed at (anchorX, anchorY).
 * Prefers placing the bubble UNDER the character (tail pointing up), automatically clamping
 * inside the 320x200 viewport so text never clips!
 */
export function drawSpeechBubble(
  buf: EgaBuffer,
  anchorX: number,
  anchorY: number,
  speaker: string,
  text: string,
  opts: { accent?: number; subtitle?: string; preferBelow?: boolean; bottomLimit?: number } = {}
): void {
  const maxTextW = 148;
  const maxChars = Math.floor(maxTextW / 6);
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);

  const longest = Math.max(
    speaker.length,
    opts.subtitle ? opts.subtitle.length : 0,
    ...lines.map((l) => l.length)
  );
  const bw = Math.min(168, Math.max(84, longest * 6 + 12));
  const extraSub = opts.subtitle ? 9 : 0;
  const bh = 14 + lines.length * 8 + extraSub + 4;

  const preferBelow = opts.preferBelow ?? true;
  const bottomLimit = opts.bottomLimit ?? 182;
  const fitsBelow = anchorY + 6 + bh <= bottomLimit;
  const fitsAbove = anchorY - bh - 7 >= MENU_BAR_H + 4;
  const placeBelow = preferBelow ? fitsBelow || !fitsAbove : !fitsAbove;

  const bx = Math.max(6, Math.min(314 - bw, Math.round(anchorX - bw / 2)));
  const by = placeBelow
    ? Math.min(bottomLimit - bh, anchorY + 6)
    : Math.max(MENU_BAR_H + 2, anchorY - bh - 6);

  // Drop shadow & crisp SCI0 white bubble
  buf.fillRect(bx + 2, by + 2, bw, bh, EGA.BLACK);
  buf.fillRect(bx, by, bw, bh, EGA.BRIGHT_WHITE);
  buf.strokeRect(bx, by, bw, bh, EGA.BLACK);

  // Little triangular speech tail pointing at the character!
  const tailX = Math.max(bx + 8, Math.min(bx + bw - 9, anchorX));
  if (!placeBelow) {
    for (let i = 0; i < 5; i++) {
      buf.hLine(tailX - (4 - i), by + bh + i - 1, (4 - i) * 2 + 1, EGA.BRIGHT_WHITE);
      buf.setPixel(tailX - (4 - i) - 1, by + bh + i - 1, EGA.BLACK);
      buf.setPixel(tailX + (4 - i) + 1, by + bh + i - 1, EGA.BLACK);
    }
    buf.setPixel(tailX, by + bh + 4, EGA.BLACK);
  } else {
    for (let i = 0; i < 5; i++) {
      buf.hLine(tailX - (4 - i), by - i, (4 - i) * 2 + 1, EGA.BRIGHT_WHITE);
      buf.setPixel(tailX - (4 - i) - 1, by - i, EGA.BLACK);
      buf.setPixel(tailX + (4 - i) + 1, by - i, EGA.BLACK);
    }
    buf.setPixel(tailX, by - 5, EGA.BLACK);
  }

  // Speaker header bar inside bubble
  const accent = (opts.accent ?? EGA.BLUE) as typeof EGA.BLUE;
  buf.fillRect(bx + 1, by + 1, bw - 2, 10, accent);
  drawText(buf, speaker, bx + 4, by + 2, { color: EGA.BRIGHT_YELLOW });

  let ty = by + 13;
  if (opts.subtitle) {
    drawText(buf, opts.subtitle, bx + 4, ty, { color: EGA.RED });
    ty += 9;
  }
  for (const l of lines) {
    drawText(buf, l, bx + 4, ty, { color: EGA.BLACK });
    ty += 8;
  }
}

/**
 * Draw a compact bottom banter strip for opponent quips during gameplay.
 */
export function drawBanterStrip(buf: EgaBuffer, speaker: string, text: string): void {
  if (!text) return;
  const x = 8;
  const y = 184;
  const w = 304;
  const h = 11;
  buf.fillRect(x, y, w, h, EGA.BLACK);
  buf.strokeRect(x, y, w, h, EGA.BRIGHT_YELLOW);
  const full = speaker ? `${speaker}: ${text}` : text;
  const clipped = full.length > 49 ? full.slice(0, 48) + '.' : full;
  drawText(buf, clipped, x + 4, y + 2, { color: EGA.BRIGHT_WHITE });
}
