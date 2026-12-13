import { CARD_BACKS, CardBackId } from '../cards/types';
import { drawCardBack } from '../cards/cardRenderer';
import {
  CHARACTER_ROSTER,
  PortraitEmotion,
  SERIOUS_CHARACTERS,
  SILLY_CHARACTERS,
  SkillGameId,
  skillLabel,
} from '../characters/roster';
import { drawCharacterPortrait } from '../characters/portraitRenderer';
import { EgaBuffer, pointInRect, Rect } from '../ega/framebuffer';
import { drawText } from '../ega/font';
import { EGA } from '../ega/palette';
import { CREST_H, CREST_W, drawCrestSparkles, drawQueenCrest } from '../ega/queenCrest';
import { drawSpeechBubble, GameId, MENU_BAR_H } from './chrome';

export interface GameMenuEntry {
  id: GameId;
  label: string;
  minOpponents: number;
  maxOpponents: number;
  description: string;
}

export const GAME_ENTRIES: readonly GameMenuEntry[] = [
  {
    id: 'crazy-eights',
    label: 'CRAZY EIGHTS',
    minOpponents: 1,
    maxOpponents: 3,
    description: 'Match suit or rank; 8s are wild!',
  },
  {
    id: 'old-maid',
    label: 'OLD MAID',
    minOpponents: 1,
    maxOpponents: 3,
    description: 'Pair off cards — avoid Robbie Williams!',
  },
  {
    id: 'hearts',
    label: 'HEARTS',
    minOpponents: 3,
    maxOpponents: 3,
    description: 'Avoid Guitars & the Queen of Mics!',
  },
  {
    id: 'gin-rummy',
    label: 'GIN RUMMY',
    minOpponents: 1,
    maxOpponents: 1,
    description: 'Form runs & sets, then Knock or Gin!',
  },
  {
    id: 'cribbage',
    label: 'CRIBBAGE',
    minOpponents: 1,
    maxOpponents: 1,
    description: 'Peg to 121 on the Royal Queen Board!',
  },
  {
    id: 'klondike',
    label: 'KLONDIKE',
    minOpponents: 0,
    maxOpponents: 0,
    description: 'Classic solo Queen Solitaire!',
  },
];

// ================= 1. SPLASH SCREEN =================

export function drawSplashScreen(buf: EgaBuffer, frame: number): void {
  buf.clear(EGA.BLACK);

  // Subtle retro starfield in corners
  for (let i = 0; i < 24; i++) {
    const sx = (i * 53 + 17) % 316;
    const sy = (i * 29 + 11) % 192;
    const blink = ((frame + i * 7) % 40) < 20;
    buf.setPixel(sx, sy, blink ? EGA.DARK_GRAY : EGA.BLUE);
  }

  // Authentic EGA Queen Crest centered with twinkling Sierra sparkles!
  const scale = 0.72;
  const dw = Math.round(CREST_W * scale);
  const dh = Math.round(CREST_H * scale);
  const cx = (320 - dw) >> 1;
  const cy = 6;
  drawQueenCrest(buf, cx, cy, scale, true);
  drawCrestSparkles(buf, cx, cy, scale, frame);

  // Title banner
  drawText(buf, 'QUEEN CARDS', 160, 140, {
    color: EGA.BRIGHT_YELLOW,
    shadow: EGA.RED,
    scale: 2,
    bold: true,
    align: 'center',
  });

  // Subtitle requested by user
  drawText(buf, 'A Celebration of Queen and Sierra', 160, 162, {
    color: EGA.BRIGHT_CYAN,
    shadow: EGA.BLUE,
    align: 'center',
  });

  // Flashing classic 1989 prompt
  if (Math.floor(frame / 22) % 2 === 0) {
    drawText(buf, '- CLICK OR PRESS ANY KEY TO PLAY -', 160, 181, {
      color: EGA.BRIGHT_WHITE,
      align: 'center',
    });
  }

  // Tiny copyright parody at bottom
  drawText(buf, '(C) 1989 ROYAL EGA PARODY  *  LIVE AID EDITION', 160, 192, {
    color: EGA.DARK_GRAY,
    align: 'center',
  });
}

// ================= 2. GAME & DECK SELECT SCREEN =================

export interface GameSelectLayout {
  deckRects: Array<{ id: CardBackId; rect: Rect }>;
  gameRects: Array<{ entry: GameMenuEntry; rect: Rect }>;
}

export function getGameSelectLayout(): GameSelectLayout {
  const deckRects: Array<{ id: CardBackId; rect: Rect }> = [];
  const startX = 24;
  const startY = 48;
  const cw = 32;
  const ch = 41;
  const gapX = 6;
  const gapY = 5;

  for (let i = 0; i < 9; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    deckRects.push({
      id: i as CardBackId,
      rect: {
        x: startX + col * (cw + gapX),
        y: startY + row * (ch + gapY),
        w: cw,
        h: ch,
      },
    });
  }

  const gameRects: Array<{ entry: GameMenuEntry; rect: Rect }> = [];
  const gx = 166;
  const gy = 48;
  const gw = 132;
  const gh = 19;
  const gGap = 4;

  GAME_ENTRIES.forEach((entry, idx) => {
    gameRects.push({
      entry,
      rect: {
        x: gx,
        y: gy + idx * (gh + gGap),
        w: gw,
        h: gh,
      },
    });
  });

  return { deckRects, gameRects };
}

export function drawGameSelectScreen(
  buf: EgaBuffer,
  selectedBack: CardBackId,
  hoverX: number,
  hoverY: number
): void {
  buf.drawHoyleTable(MENU_BAR_H);

  // Header matching Hoyle screenshot
  drawText(buf, 'SELECT YOUR GAME', 160, 20, {
    color: EGA.BLACK,
    bold: true,
    align: 'center',
  });

  // Left header: CHOOSE YOUR DECK FIRST (138px wide so all 22 chars fit with generous padding!)
  buf.fillRect(10, 34, 138, 10, EGA.BRIGHT_RED);
  buf.strokeRect(10, 34, 138, 10, EGA.BLACK);
  drawText(buf, 'CHOOSE YOUR DECK FIRST', 79, 36, {
    color: EGA.BLACK,
    align: 'center',
  });

  const { deckRects, gameRects } = getGameSelectLayout();

  // 3x3 Card Back Grid
  for (const d of deckRects) {
    const isSel = d.id === selectedBack;
    const isHov = pointInRect(hoverX, hoverY, d.rect);
    if (isSel) {
      buf.strokeRect(d.rect.x - 2, d.rect.y - 2, d.rect.w + 4, d.rect.h + 4, EGA.BRIGHT_RED);
      buf.strokeRect(d.rect.x - 3, d.rect.y - 3, d.rect.w + 6, d.rect.h + 6, EGA.BLACK);
    } else if (isHov) {
      buf.strokeRect(d.rect.x - 2, d.rect.y - 2, d.rect.w + 4, d.rect.h + 4, EGA.BRIGHT_YELLOW);
    }
    drawCardBack(buf, d.id, d.rect.x, d.rect.y, d.rect.w, d.rect.h);
  }

  // Selected deck name caption below grid
  const activeDeck = CARD_BACKS[selectedBack];
  drawText(buf, activeDeck.name, 79, 185, {
    color: EGA.BRIGHT_YELLOW,
    shadow: EGA.BLACK,
    align: 'center',
  });

  // 6 Red Banner Game Buttons
  let hoveredDesc = '';
  for (const g of gameRects) {
    const isHov = pointInRect(hoverX, hoverY, g.rect);
    if (isHov) hoveredDesc = g.entry.description;
    buf.drawRedBannerButton(g.rect.x, g.rect.y, g.rect.w, g.rect.h, isHov);
    drawText(buf, g.entry.label, g.rect.x + (g.rect.w >> 1), g.rect.y + 6, {
      color: EGA.BRIGHT_WHITE,
      bold: true,
      align: 'center',
    });
  }

  if (hoveredDesc) {
    drawText(buf, hoveredDesc, 232, 185, {
      color: EGA.BRIGHT_WHITE,
      shadow: EGA.BLACK,
      align: 'center',
    });
  }
}

// ================= 3. OPPONENT SELECT SCREEN =================

export interface OpponentSelectLayout {
  playBtnRect: Rect;
  portraitRects: Array<{ id: string; rect: Rect }>;
}

export function getOpponentSelectLayout(): OpponentSelectLayout {
  const portraitRects: Array<{ id: string; rect: Rect }> = [];
  const pw = 40;
  const ph = 44;
  const gapX = 6;
  const gapY = 3;

  // Left 3x3: THE MORE-SERIOUS PLAYERS
  const leftStartX = 12;
  const startY = 47;
  SERIOUS_CHARACTERS.forEach((c, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    portraitRects.push({
      id: c.id,
      rect: {
        x: leftStartX + col * (pw + gapX),
        y: startY + row * (ph + gapY),
        w: pw,
        h: ph,
      },
    });
  });

  // Right 3x3: THE NOT-SO SERIOUS PLAYERS
  const rightStartX = 174;
  SILLY_CHARACTERS.forEach((c, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    portraitRects.push({
      id: c.id,
      rect: {
        x: rightStartX + col * (pw + gapX),
        y: startY + row * (ph + gapY),
        w: pw,
        h: ph,
      },
    });
  });

  return {
    playBtnRect: { x: 151, y: 24, w: 38, h: 11 },
    portraitRects,
  };
}

export interface SelectBubbleState {
  charId: string;
  text: string;
  isRejected?: boolean;
}

export function drawOpponentSelectScreen(
  buf: EgaBuffer,
  gameEntry: GameMenuEntry,
  selectedIds: string[],
  hoverX: number,
  hoverY: number,
  rejectedEmotions: Record<string, PortraitEmotion> = {},
  activeBubble: SelectBubbleState | null = null
): void {
  buf.drawHoyleTable(MENU_BAR_H);

  const countPhrase =
    gameEntry.minOpponents === gameEntry.maxOpponents
      ? `${gameEntry.minOpponents} OPPONENT${gameEntry.minOpponents > 1 ? 'S' : ''}`
      : `${gameEntry.minOpponents} TO ${gameEntry.maxOpponents} OPPONENTS`;

  drawText(buf, `CHOOSE ${countPhrase} FOR ${gameEntry.label}.`, 160, 15, {
    color: EGA.BLACK,
    align: 'center',
  });

  const { playBtnRect, portraitRects } = getOpponentSelectLayout();
  const canStart =
    selectedIds.length >= gameEntry.minOpponents && selectedIds.length <= gameEntry.maxOpponents;
  const playHovered = pointInRect(hoverX, hoverY, playBtnRect);

  drawText(buf, 'Then press', 146, 26, { color: EGA.BLACK, align: 'right' });
  // [HERE] button matching Hoyle screenshot!
  buf.fillRect(
    playBtnRect.x,
    playBtnRect.y,
    playBtnRect.w,
    playBtnRect.h,
    canStart ? (playHovered ? EGA.BRIGHT_RED : EGA.RED) : EGA.DARK_GRAY
  );
  buf.strokeRect(
    playBtnRect.x,
    playBtnRect.y,
    playBtnRect.w,
    playBtnRect.h,
    canStart ? EGA.BRIGHT_YELLOW : EGA.LIGHT_GRAY
  );
  drawText(buf, 'HERE', playBtnRect.x + (playBtnRect.w >> 1), playBtnRect.y + 2, {
    color: EGA.BRIGHT_WHITE,
    bold: true,
    align: 'center',
  });
  drawText(buf, 'to play', 194, 26, { color: EGA.BLACK, align: 'left' });

  // Column headers
  drawText(buf, 'THE MORE-SERIOUS PLAYERS', 78, 38, {
    color: EGA.BRIGHT_WHITE,
    align: 'center',
  });
  drawText(buf, 'THE NOT-SO SERIOUS PLAYERS', 240, 38, {
    color: EGA.BRIGHT_WHITE,
    align: 'center',
  });

  // Render all 18 portraits with their current Hoyle emotion (normal / angry / hurt / shocked)
  let hoveredPortrait: { id: string; rect: Rect } | null = null;
  for (const p of portraitRects) {
    const isSel = selectedIds.includes(p.id);
    const isHov = pointInRect(hoverX, hoverY, p.rect);
    if (isHov) hoveredPortrait = p;
    const emotion: PortraitEmotion = isSel ? 'normal' : (rejectedEmotions[p.id] ?? 'normal');
    drawCharacterPortrait(buf, p.id, p.rect.x, p.rect.y, {
      selected: isSel,
      hovered: isHov,
      emotion,
    });
    if (isSel) {
      const idx = selectedIds.indexOf(p.id) + 1;
      buf.fillRect(p.rect.x + 1, p.rect.y + 1, 9, 9, EGA.RED);
      buf.strokeRect(p.rect.x + 1, p.rect.y + 1, 9, 9, EGA.BRIGHT_YELLOW);
      drawText(buf, String(idx), p.rect.x + 3, p.rect.y + 2, { color: EGA.BRIGHT_WHITE });
    }
  }

  // Bottom skill & bio bar (Old Maid is pure luck — no skill rating shown!)
  const hasSkill = gameEntry.id !== 'old-maid' && gameEntry.id !== 'klondike';
  const skillGameId = hasSkill ? (gameEntry.id as SkillGameId) : null;
  const focusId = hoveredPortrait?.id ?? activeBubble?.charId ?? selectedIds[selectedIds.length - 1];
  const focusChar = CHARACTER_ROSTER.find((c) => c.id === focusId);
  buf.fillRect(6, 185, 308, 10, EGA.BLACK);
  if (focusChar) {
    let line: string;
    if (skillGameId) {
      const lvl = focusChar.skills[skillGameId];
      const stars = '*'.repeat(lvl) + '-'.repeat(5 - lvl);
      line = `${focusChar.name} | ${gameEntry.label}: ${skillLabel(lvl)} [${stars}]`;
    } else {
      line = `${focusChar.name} (${focusChar.era}): ${focusChar.bio}`;
    }
    const clipped = line.length > 50 ? line.slice(0, 49) + '.' : line;
    drawText(buf, clipped, 160, 187, { color: EGA.BRIGHT_YELLOW, align: 'center' });
  } else {
    drawText(buf, 'Click portraits to meet the Queen cast!', 160, 187, {
      color: EGA.BRIGHT_WHITE,
      align: 'center',
    });
  }

  // Classic Hoyle Voice Speech Bubble!
  // Shown ONLY when a portrait is actually clicked (selected/rejected) —
  // hovering must NOT make characters talk (too distracting mid-selection)
  const bubbleTargetId = activeBubble?.charId ?? null;
  if (bubbleTargetId) {
    const pIdx = portraitRects.findIndex((p) => p.id === bubbleTargetId);
    const pRect = pIdx >= 0 ? portraitRects[pIdx].rect : undefined;
    const ch = CHARACTER_ROSTER.find((c) => c.id === bubbleTargetId);
    if (pRect && ch) {
      const isRej = activeBubble?.charId === ch.id && activeBubble.isRejected;
      const bubbleText =
        activeBubble?.charId === ch.id ? activeBubble.text : ch.introBubble;
      let subtitle: string;
      if (isRej) {
        subtitle = `[${ch.rejectedEmotion.toUpperCase()}!]`;
      } else if (skillGameId) {
        const lvl = ch.skills[skillGameId];
        subtitle = `Skill: ${skillLabel(lvl)} (${'*'.repeat(lvl)})`;
      } else {
        subtitle = ch.era;
      }
      // Top row: bubble drops BELOW the portrait (classic Hoyle look).
      // Rows 2 & 3: bubble floats ABOVE the speaker's head with the tail
      // pointing down at them, so their own face stays visible while talking
      // (a below-bubble would bury the faces in the row underneath).
      const row = Math.floor((pIdx % 9) / 3);
      const placeBelow = row === 0;
      drawSpeechBubble(
        buf,
        pRect.x + (pRect.w >> 1),
        placeBelow ? pRect.y + pRect.h : pRect.y,
        ch.shortName,
        bubbleText,
        {
          accent: isRej ? EGA.RED : EGA.BLUE,
          subtitle,
          preferBelow: placeBelow,
          bottomLimit: 184,
        }
      );
    }
  }
}
