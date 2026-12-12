/**
 * Default 16 EGA Colors (Hardware Index Order)
 * Strict 16-color palette — no colors outside these 16 are ever rendered.
 */
export const EGA = {
  BLACK: 0,
  BLUE: 1,
  GREEN: 2,
  CYAN: 3,
  RED: 4,
  MAGENTA: 5,
  BROWN: 6,
  LIGHT_GRAY: 7,
  DARK_GRAY: 8,
  BRIGHT_BLUE: 9,
  BRIGHT_GREEN: 10,
  BRIGHT_CYAN: 11,
  BRIGHT_RED: 12,
  BRIGHT_MAGENTA: 13,
  BRIGHT_YELLOW: 14,
  BRIGHT_WHITE: 15,
} as const;

export type EgaColor = (typeof EGA)[keyof typeof EGA];

export const EGA_HEX: readonly string[] = [
  '#000000', // 0 - Black
  '#0000AA', // 1 - Blue
  '#00AA00', // 2 - Green
  '#00AAAA', // 3 - Cyan
  '#AA0000', // 4 - Red
  '#AA00AA', // 5 - Magenta
  '#AA5500', // 6 - Brown / Dark Yellow
  '#AAAAAA', // 7 - Light Gray
  '#555555', // 8 - Dark Gray
  '#5555FF', // 9 - Bright Blue
  '#55FF55', // 10 - Bright Green
  '#55FFFF', // 11 - Bright Cyan
  '#FF5555', // 12 - Bright Red
  '#FF55FF', // 13 - Bright Magenta
  '#FFFF55', // 14 - Bright Yellow
  '#FFFFFF', // 15 - Bright White
] as const;

export const EGA_RGB: ReadonlyArray<readonly [number, number, number]> = [
  [0x00, 0x00, 0x00],
  [0x00, 0x00, 0xaa],
  [0x00, 0xaa, 0x00],
  [0x00, 0xaa, 0xaa],
  [0xaa, 0x00, 0x00],
  [0xaa, 0x00, 0xaa],
  [0xaa, 0x55, 0x00],
  [0xaa, 0xaa, 0xaa],
  [0x55, 0x55, 0x55],
  [0x55, 0x55, 0xff],
  [0x55, 0xff, 0x55],
  [0x55, 0xff, 0xff],
  [0xff, 0x55, 0x55],
  [0xff, 0x55, 0xff],
  [0xff, 0xff, 0x55],
  [0xff, 0xff, 0xff],
];

export const SCREEN_WIDTH = 320;
export const SCREEN_HEIGHT = 200;
