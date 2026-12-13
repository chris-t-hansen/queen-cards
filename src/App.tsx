import React, { useEffect, useRef } from 'react';
import { soundEngine } from './audio/soundEngine';
import { TrackId } from './audio/tracks';
import { CardBackId } from './cards/types';
import {
  buildIdleBanterSequence,
  CharacterProfile,
  getCharacterById,
  PortraitEmotion,
} from './characters/roster';
import { EgaBuffer, pointInRect, Rect } from './ega/framebuffer';
import { EGA, SCREEN_HEIGHT, SCREEN_WIDTH } from './ega/palette';
import { CrazyEightsGame } from './games/crazyEights';
import { CribbageGame } from './games/cribbage';
import { GinRummyGame } from './games/ginRummy';
import { HeartsGame } from './games/hearts';
import { KlondikeGame } from './games/klondike';
import { OldMaidGame } from './games/oldMaid';
import { CardGameEngine, GameContext } from './games/types';
import {
  drawMenuBar,
  drawModalDialog,
  drawSpeechBubble,
  GameId,
  handleMenuBarClick,
  MenuBarState,
  SoundMode,
  SpeedSetting,
} from './ui/chrome';
import {
  drawGameSelectScreen,
  drawOpponentSelectScreen,
  drawSplashScreen,
  GAME_ENTRIES,
  GameMenuEntry,
  getGameSelectLayout,
  getOpponentSelectLayout,
  SelectBubbleState,
} from './ui/screens';

type Screen = 'splash' | 'game-select' | 'opponent-select' | 'playing';

function createGameEngine(id: GameId): CardGameEngine {
  switch (id) {
    case 'crazy-eights':
      return new CrazyEightsGame();
    case 'old-maid':
      return new OldMaidGame();
    case 'hearts':
      return new HeartsGame();
    case 'gin-rummy':
      return new GinRummyGame();
    case 'cribbage':
      return new CribbageGame();
    case 'klondike':
      return new KlondikeGame();
  }
}

function trackForGame(id: GameId): TrackId {
  switch (id) {
    case 'crazy-eights':
      return 'radio-ga-ga';
    case 'old-maid':
      return 'i-want-to-break-free';
    case 'hearts':
      return 'bohemian-rhapsody';
    case 'gin-rummy':
      return 'another-one-bites-the-dust';
    case 'cribbage':
      return 'youre-my-best-friend';
    case 'klondike':
      return 'we-are-the-champions';
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d', { alpha: false });
    if (!ctx2d) return;

    const buf = new EgaBuffer();
    const imgData = ctx2d.createImageData(SCREEN_WIDTH, SCREEN_HEIGHT);

    // Core mutable game state (keeps 60fps canvas loop zero-overhead)
    let screen: Screen = 'splash';
    let selectedBack: CardBackId = 0;
    let selectedGame: GameMenuEntry = GAME_ENTRIES[0];
    let selectedOpponentIds: string[] = ['live-aid-freddie'];
    let activeEngine: CardGameEngine | null = null;

    let speed: SpeedSetting = 'normal';
    let soundMode: SoundMode = 'adlib';
    let musicEnabled = true;
    const menuState: MenuBarState = { openMenu: null };

    // Queue opening credits / menu theme ("Don't Stop Me Now")
    soundEngine.playTrack('dont-stop-me-now');

    let activeModal: { title: string; lines: string[]; btnRect: Rect | null } | null = null;

    // Opponent-select Hoyle speech bubble & angry/hurt/shocked rejection state
    // (sad faces auto-revert to normal after REJECT_FACE_TTL_MS)
    const REJECT_FACE_TTL_MS = 3500;
    let rejectedEmotions: Record<string, PortraitEmotion> = {};
    let rejectedEmotionTtl: Record<string, number> = {};
    let selectBubble: (SelectBubbleState & { ttlMs: number }) | null = null;

    // In-game idle banter & duplicate-character argument scheduler
    // (chatter only fires after a long IDLE_CHAT_MS pause with NO input at all)
    const IDLE_CHAT_MS = 20000;
    let idlePauseMs = 0;
    let banterQueue: Array<{ speaker: CharacterProfile; text: string }> = [];
    let activeTableBubble: { speaker: CharacterProfile; text: string; ttlMs: number } | null = null;

    let hoverX = -1;
    let hoverY = -1;
    let frame = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const makeGameContext = (): GameContext => ({
      backId: selectedBack,
      opponents: selectedOpponentIds.map((id) => getCharacterById(id)),
      speed,
    });

    const launchGame = (entry: GameMenuEntry) => {
      selectedGame = entry;
      activeEngine = createGameEngine(entry.id);
      activeEngine.init(makeGameContext());
      screen = 'playing';
      menuState.openMenu = null;
      idlePauseMs = 0;
      banterQueue = [];
      activeTableBubble = null;
      soundEngine.playTrack(trackForGame(entry.id));
    };

    const openOpponentSelect = (entry: GameMenuEntry) => {
      selectedGame = entry;
      // Ensure sensible default opponent count for this game
      const defaults = ['live-aid-freddie', 'live-aid-brian', 'live-aid-roger'];
      if (
        selectedOpponentIds.length < entry.minOpponents ||
        selectedOpponentIds.length > entry.maxOpponents
      ) {
        selectedOpponentIds = defaults.slice(0, entry.minOpponents);
      }
      rejectedEmotions = {};
      rejectedEmotionTtl = {};
      selectBubble = null;
      screen = 'opponent-select';
      menuState.openMenu = null;
      soundEngine.playTrack('dont-stop-me-now');
    };

    const projectPointer = (clientX: number, clientY: number): { x: number; y: number } => {
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor(((clientX - rect.left) / rect.width) * SCREEN_WIDTH);
      const y = Math.floor(((clientY - rect.top) / rect.height) * SCREEN_HEIGHT);
      return {
        x: Math.max(0, Math.min(SCREEN_WIDTH - 1, x)),
        y: Math.max(0, Math.min(SCREEN_HEIGHT - 1, y)),
      };
    };

    const handleMenuAction = (action: string) => {
      soundEngine.playClick();
      if (action === 'about') {
        activeModal = {
          title: 'ABOUT QUEEN CARDS',
          lines: [
            'QUEEN CARDS (1989 EGA Parody Edition)',
            'A Celebration of Queen and Sierra!',
            '',
            'Inspired by Sierra On-Line Hoyle Vol. 1.',
            'Strict 320x200, 16-Color Hardware EGA.',
            'Featuring 18 Queen Eras, 9 Iconic Backs,',
            '4 Instrument Suits & Robbie Williams Joker!',
            '',
            'We Will Rock You — Merry Christmas!',
          ],
          btnRect: null,
        };
      } else if (action === 'splash') {
        screen = 'splash';
        activeModal = null;
        soundEngine.playTrack('dont-stop-me-now');
      } else if (action === 'new-hand' && activeEngine) {
        activeEngine.init(makeGameContext());
      } else if (action === 'select-game') {
        screen = 'game-select';
        activeEngine = null;
        soundEngine.playTrack('dont-stop-me-now');
      } else if (action === 'select-opponents') {
        if (selectedGame.maxOpponents > 0) {
          openOpponentSelect(selectedGame);
        }
      } else if (action === 'rules' && activeEngine) {
        activeModal = {
          title: `${activeEngine.title} RULES`,
          lines: activeEngine.getRules(),
          btnRect: null,
        };
      } else if (action === 'speed-slow') {
        speed = 'slow';
      } else if (action === 'speed-normal') {
        speed = 'normal';
      } else if (action === 'speed-fast') {
        speed = 'fast';
      } else if (action === 'sound-adlib') {
        soundMode = 'adlib';
        soundEngine.setMode('adlib');
        soundEngine.playStompClap();
      } else if (action === 'sound-pcspeaker') {
        soundMode = 'pcspeaker';
        soundEngine.setMode('pcspeaker');
        soundEngine.playClick();
      } else if (action === 'sound-off') {
        soundMode = 'off';
        soundEngine.setMode('off');
      } else if (action === 'music-toggle') {
        musicEnabled = !musicEnabled;
        soundEngine.setMusicEnabled(musicEnabled);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = projectPointer(e.clientX, e.clientY);
      hoverX = p.x;
      hoverY = p.y;
      // Moving the mouse counts as activity — postpone idle banter
      if (screen === 'playing') idlePauseMs = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      const { x, y } = projectPointer(e.clientX, e.clientY);
      hoverX = x;
      hoverY = y;

      // Splash screen -> advance on any click
      if (screen === 'splash') {
        soundEngine.playSplashFanfare();
        soundEngine.playTrack('dont-stop-me-now');
        screen = 'game-select';
        return;
      }

      // Active modal dialog intercepts clicks
      if (activeModal) {
        if (!activeModal.btnRect || pointInRect(x, y, activeModal.btnRect)) {
          soundEngine.playClick();
          activeModal = null;
        }
        return;
      }

      // Sierra top menu bar
      const menuHit = handleMenuBarClick(
        x,
        y,
        menuState,
        speed,
        soundMode,
        screen === 'playing',
        musicEnabled
      );
      if (menuHit.consumed) {
        menuState.openMenu = menuHit.nextOpen;
        if (menuHit.action) {
          handleMenuAction(menuHit.action);
        } else {
          soundEngine.playClick();
        }
        return;
      }

      // Screen-specific click routing
      if (screen === 'game-select') {
        const { deckRects, gameRects } = getGameSelectLayout();
        for (const d of deckRects) {
          if (pointInRect(x, y, d.rect)) {
            selectedBack = d.id;
            soundEngine.playCardFlip();
            return;
          }
        }
        for (const g of gameRects) {
          if (pointInRect(x, y, g.rect)) {
            soundEngine.playClick();
            if (g.entry.maxOpponents === 0) {
              launchGame(g.entry);
            } else {
              openOpponentSelect(g.entry);
            }
            return;
          }
        }
        return;
      }

      if (screen === 'opponent-select') {
        const { playBtnRect, portraitRects } = getOpponentSelectLayout();
        if (pointInRect(x, y, playBtnRect)) {
          if (
            selectedOpponentIds.length >= selectedGame.minOpponents &&
            selectedOpponentIds.length <= selectedGame.maxOpponents
          ) {
            soundEngine.playStompClap();
            launchGame(selectedGame);
          } else {
            soundEngine.playError();
          }
          return;
        }

        for (const p of portraitRects) {
          if (pointInRect(x, y, p.rect)) {
            const ch = getCharacterById(p.id);
            if (selectedOpponentIds.includes(p.id)) {
              // Unselected! Trigger classic Hoyle angry/hurt/shocked face & indignant bubble!
              // (the sad face fades back to normal after a few seconds)
              selectedOpponentIds = selectedOpponentIds.filter((id) => id !== p.id);
              rejectedEmotions[p.id] = ch.rejectedEmotion;
              rejectedEmotionTtl[p.id] = REJECT_FACE_TTL_MS;
              selectBubble = {
                charId: p.id,
                text: ch.rejectedQuip,
                isRejected: true,
                ttlMs: 4200,
              };
              soundEngine.playError();
            } else {
              soundEngine.playClick();
              delete rejectedEmotions[p.id];
              delete rejectedEmotionTtl[p.id];
              if (selectedOpponentIds.length >= selectedGame.maxOpponents) {
                // Bumping out oldest opponent makes THEM indignant too!
                const bumpedId = selectedOpponentIds[0];
                const bumpedChar = getCharacterById(bumpedId);
                rejectedEmotions[bumpedId] = bumpedChar.rejectedEmotion;
                rejectedEmotionTtl[bumpedId] = REJECT_FACE_TTL_MS;
                selectedOpponentIds = [...selectedOpponentIds.slice(1), p.id];
              } else {
                selectedOpponentIds = [...selectedOpponentIds, p.id];
              }
              selectBubble = {
                charId: p.id,
                text: ch.introBubble,
                isRejected: false,
                ttlMs: 3600,
              };
            }
            return;
          }
        }
        return;
      }

      if (screen === 'playing' && activeEngine) {
        idlePauseMs = 0;
        activeEngine.onClick(x, y, makeGameContext());
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock();
      if (screen === 'splash') {
        soundEngine.playSplashFanfare();
        soundEngine.playTrack('dont-stop-me-now');
        screen = 'game-select';
        return;
      }
      if (e.key === 'Escape') {
        if (activeModal) {
          activeModal = null;
        } else if (menuState.openMenu) {
          menuState.openMenu = null;
        } else if (screen === 'opponent-select') {
          screen = 'game-select';
        }
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);

    const tick = (now: number) => {
      const dtMs = Math.min(100, now - lastTime);
      lastTime = now;
      frame++;

      if (screen === 'splash') {
        drawSplashScreen(buf, frame);
      } else {
        if (screen === 'game-select') {
          drawGameSelectScreen(buf, selectedBack, hoverX, hoverY);
        } else if (screen === 'opponent-select') {
          if (selectBubble) {
            selectBubble.ttlMs -= dtMs;
            if (selectBubble.ttlMs <= 0) selectBubble = null;
          }
          // Rejected (sad/angry) faces revert to normal after their TTL
          for (const id of Object.keys(rejectedEmotions)) {
            rejectedEmotionTtl[id] = (rejectedEmotionTtl[id] ?? 0) - dtMs;
            if (rejectedEmotionTtl[id] <= 0) {
              delete rejectedEmotions[id];
              delete rejectedEmotionTtl[id];
            }
          }
          drawOpponentSelectScreen(
            buf,
            selectedGame,
            selectedOpponentIds,
            hoverX,
            hoverY,
            rejectedEmotions,
            selectBubble
          );
        } else if (screen === 'playing' && activeEngine) {
          const gCtx = makeGameContext();
          if (!activeModal && !menuState.openMenu) {
            activeEngine.update(dtMs, gCtx);

            // In-game idle banter & duplicate-character arguments during pauses!
            // (NEVER in solitaire: Klondike seats no opponents, so the stale
            // opponent selection must not make ghost voices talk to nobody)
            if (selectedGame.maxOpponents > 0 && gCtx.opponents.length > 0) {
              if (activeTableBubble) {
                activeTableBubble.ttlMs -= dtMs;
                if (activeTableBubble.ttlMs <= 0) {
                  activeTableBubble = null;
                  if (banterQueue.length > 0) {
                    const next = banterQueue.shift()!;
                    activeTableBubble = { ...next, ttlMs: 3200 };
                  }
                }
              } else {
                idlePauseMs += dtMs;
                if (idlePauseMs >= IDLE_CHAT_MS) {
                  idlePauseMs = 0;
                  const seq = buildIdleBanterSequence(gCtx.opponents);
                  if (seq.length > 0) {
                    activeTableBubble = { ...seq[0], ttlMs: 3200 };
                    banterQueue = seq.slice(1);
                  }
                }
              }
            }
          }
          activeEngine.render(buf, gCtx, hoverX, hoverY);

          // Draw floating Hoyle speech bubble right UNDER the speaking opponent's portrait!
          if (activeTableBubble && !activeModal && !menuState.openMenu) {
            const opIdx = gCtx.opponents.findIndex(
              (o) => o.id === activeTableBubble!.speaker.id
            );
            const count = gCtx.opponents.length;
            let anchorX = 160;
            let anchorY = 52;
            if (selectedGame.id === 'cribbage') {
              anchorX = 28;
              anchorY = 52;
            } else if (selectedGame.id === 'gin-rummy') {
              anchorX = 34;
              anchorY = 52;
            } else if (selectedGame.id === 'hearts') {
              if (opIdx === 0) {
                anchorX = 30;
                anchorY = 94;
              } else if (opIdx === 1) {
                anchorX = 160;
                anchorY = 50;
              } else {
                anchorX = 290;
                anchorY = 94;
              }
            } else if (count === 2) {
              anchorX = opIdx === 0 ? 48 : 272;
              anchorY = 52;
            } else if (count >= 3) {
              anchorX = opIdx === 0 ? 40 : opIdx === 1 ? 160 : 280;
              anchorY = 52;
            }
            drawSpeechBubble(
              buf,
              anchorX,
              anchorY,
              activeTableBubble.speaker.shortName,
              activeTableBubble.text,
              { accent: EGA.MAGENTA, preferBelow: true, bottomLimit: 180 }
            );
          }
        }

        const statusRight =
          screen === 'playing' && activeEngine ? activeEngine.getStatusText() : 'Queen Cards EGA';
        drawMenuBar(
          buf,
          menuState,
          speed,
          soundMode,
          screen === 'playing',
          statusRight,
          musicEnabled
        );

        if (activeModal) {
          activeModal.btnRect = drawModalDialog(buf, activeModal.title, activeModal.lines, 'OK');
        }
      }

      buf.blitToImageData(imgData);
      ctx2d.putImageData(imgData, 0, 0);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopTrack();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="ega-viewport">
      <canvas
        ref={canvasRef}
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        className="ega-canvas"
      />
    </div>
  );
}
