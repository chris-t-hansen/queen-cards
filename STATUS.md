# Queen Cards — Project Status

**Last Updated:** 2026-12-13  
**Project:** Queen Cards (1989 Sierra *Hoyle's Official Book of Games* EGA Parody)  
**Development Environments:** Antigravity & Google AI Studio (synced)  
**Target Platform:** Web (React + TypeScript + Vite, HTML5 Canvas — playable in Google AI Studio & local browser)  
**Google Drive Folder:** [Queen Cards](https://drive.google.com/drive/folders/1VnFM333vPHUsZuNVlEENtwlgL5ezzrWJ)

---

## Current Status
**Playable v1.0 Complete — Ready for Testing in Google AI Studio & Creative Polish!**

All 6 Hoyle Vol. 1 card games, the strict 320×200 16-color EGA engine, the animated Queen Crest splash screen with sparkles, 18 Queen character portraits & banter profiles, 4 custom Queen instrument suits (with detailed Aces), the Robbie Williams Joker, 9 selectable Queen card backs (including Freddie's Harlequin Bodysuit), the Queen-themed Cribbage Board, and the retro Web Audio sound engine are implemented and statically verified.

---

## Completed Milestones
- [x] **Phase 0:** Creative & technical alignment (18-character roster, 9 card backs, Harlequin Bodysuit back #9, Queen Crest splash with sparkles & *"A Celebration of Queen and Sierra"*, Queen-themed Cribbage Board).
- [x] **Phase 1:** Scaffolded Google AI Studio-compatible React + TypeScript + Vite app and strict **320×200 16-color indexed EGA framebuffer** (`src/ega/palette.ts`, `src/ega/framebuffer.ts`, `src/ega/font.ts`, `src/ega/queenCrest.ts`), displayed at **4:3** with `image-rendering: pixelated` and checkerboard/stipple dithering.
- [x] **Phase 2:** Built full card deck & renderer (`src/cards/types.ts`, `src/cards/cardRenderer.ts`):
  - **4 Queen Instrument Suits:** Guitars (Red Special), Drums (Ludwig Kit), Microphones (Freddie's Half-Stand Mic), Bass (Fender Precision), with detailed EGA Aces & royal court cards.
  - **Robbie Williams Joker** (also stars as the Old Maid).
  - **9 Selectable Queen Card Backs:** Queen Crest, Live Aid '85, Bohemian Rhapsody, News of the World, Wembley '86, The Red Special, I Want to Break Free, The Miracle, and Harlequin Bodysuit.
- [x] **Phase 3:** Built all **18 EGA-dithered character portraits** (`src/characters/portraitRenderer.ts`) and Queen/Sierra parody banter profiles (`src/characters/roster.ts`), plus Sierra SCI0 menu chrome (`src/ui/chrome.ts`) and Splash, Game/Deck Select, and Opponent Select screens (`src/ui/screens.ts`).
- [x] **Phase 4:** Built pure Web Audio API retro **AdLib / PC Speaker** sound & music sequencer (`src/audio/soundEngine.ts`, `src/audio/tracks.ts`) with card SFX, peg clicks, *stomp-stomp-clap*, splash/victory fanfares, Robbie Williams sting, `Music: On/Off` toggle in the `Sound` menu, and **7 looping 1980s Queen chiptune soundtracks**:
  - **Opening Credits & Game/Opponent Select:** *Don't Stop Me Now*
  - **Crazy Eights:** *Radio Ga Ga*
  - **Old Maid:** *I Want to Break Free*
  - **Hearts:** *Bohemian Rhapsody*
  - **Gin Rummy:** *Another One Bites the Dust*
  - **Cribbage:** *You're My Best Friend*
  - **Klondike:** *We Are the Champions*
- [x] **Phase 5:** Implemented all **6 Hoyle Vol. 1 Card Games**:
  - [x] **Crazy Eights** (`src/games/crazyEights.ts`)
  - [x] **Old Maid** (`src/games/oldMaid.ts`) — featuring Robbie Williams Joker
  - [x] **Hearts** (`src/games/hearts.ts`) — Guitars = 1pt, Queen of Microphones = 13pts
  - [x] **Gin Rummy** (`src/games/ginRummy.ts`) — automatic optimal meld/deadwood solver
  - [x] **Cribbage** (`src/games/cribbage.ts`) — bespoke **Royal Queen Cribbage Board**
  - [x] **Klondike** (`src/games/klondike.ts`) — Draw-1/Draw-3 & Auto-Foundation
- [x] **Phase 6:** Verified strict 16-color EGA compliance and import integrity across all 20 TypeScript source files; synced `STATUS.md` to Google Drive.

---

## Next Ideas / Polish Backlog
- Playtest in Google AI Studio and tune portrait pixel details, card spacing, or AI difficulty.
- Add animated Klondike cascading victory cards & extra Sierra Easter eggs (e.g., secret keyboard cheat or special Christmas dedication screen if desired).
- Package/export zip bundle to Google Drive for easy archival.

---

## Change Log
- **2026-12-12 (Kickoff):** Renamed Google Drive folder from `Qween Cards` to `Queen Cards`. Captured project goals, EGA specs, target platform (Google AI Studio), roster size (18), audio plan, and initialized `STATUS.md`.
- **2026-12-12 (v1.0 Implementation):** Built complete Google AI Studio-compatible React + TypeScript + Vite codebase (`20` TS/TSX modules) implementing the strict 320×200 16-color EGA engine, RLE-encoded Queen Crest splash screen with Sierra sparkles, 4 custom Queen suits + detailed Aces + Robbie Williams Joker, 9 Queen card backs (including Freddie's Harlequin Bodysuit), 18 EGA-dithered Queen character portraits + banter, Web Audio AdLib/PC Speaker synth, and all 6 Hoyle Vol. 1 card games (including the Queen-themed Cribbage Board).
- **2026-12-12 (v1.1 Chiptune Soundtrack):** Added `src/audio/tracks.ts` and upgraded `src/audio/soundEngine.ts` with a multi-voice 1989 AdLib (Lead + Bass + Harmony + Drums) / monophonic PC Speaker sequencer playing all 7 Queen chiptune soundtracks (*Don't Stop Me Now* for title/menus, *Radio Ga Ga* for Crazy Eights, *I Want to Break Free* for Old Maid, *Bohemian Rhapsody* for Hearts, *Another One Bites the Dust* for Gin Rummy, *You're My Best Friend* for Cribbage, and *We Are the Champions* for Klondike), plus a `Music: On/Off` toggle in the `Sound` menu.
- **2026-12-12 (v1.2 Hoyle Personalities, Skills, Rejections & Duplicate Arguments):** Added per-game 1–5 skill ratings for all 18 characters (shown in Opponent Select & wired into AI sharpness), classic Sierra Hoyle speech bubbles (`drawSpeechBubble` in `src/ui/chrome.ts`), angry/hurt/shocked EGA facial expressions (`src/characters/portraitRenderer.ts`) with indignant quips when a selected character is unselected or bumped, and an in-game pause banter scheduler (`buildIdleBanterSequence`) where multiple versions of Freddie, Brian, Roger, or John at the same table bicker back-and-forth over who is the most authentic!
- **2026-12-12 (v1.3 Skill AI Complete & Old Maid Cleanup):** Wired per-game skill levels into **Gin Rummy** (discard pickup evaluation, deadwood optimization vs. occasional novice blunders, and knock threshold) and **Cribbage** (15-subset optimal crib discarding + defensive crib avoidance + pegging trap avoidance for Masters vs. casual plays for Novices). Removed skill ratings from **Old Maid** (pure luck) in `src/characters/roster.ts` and `src/ui/screens.ts`.
- **2026-12-12 (Docs & Hygiene):** Updated `README.md` with a full project overview, soundtrack table, and Google AI Studio run instructions; expanded `.gitignore` with macOS (`.DS_Store`, `._*`), editor (`.vscode/`, `.idea/`, swap files), and `dist-ssr` / `*.local` rules.
- **2026-12-12 (v1.4 UI Layout Polish):** Widened the `CHOOSE YOUR DECK FIRST` banner on Game Select (`src/ui/screens.ts`) so all text fits cleanly inside; updated `drawSpeechBubble` (`src/ui/chrome.ts`) and `src/App.tsx` so voice bubbles appear directly under each character's portrait across Opponent Select and all 6 games; moved the Cribbage opponent's full name cleanly into the Royal Queen Cribbage Board header (`src/games/cribbage.ts`) and adjusted edge seat alignments in Crazy Eights, Old Maid, and Hearts so long names never clip.
- **2026-12-12 (v1.5 Red Special Fretboard Cribbage Board & Dual-Peg Leapfrog Animation):** Redesigned the Cribbage Board (`src/games/cribbage.ts`) as Brian May's **Red Special fretboard** (ebony-stained oak fretboard, cream binding, Red Special mahogany frame, brass zero-fret nut, 24 silver fret wires, authentic mother-of-pearl dot inlays with double dots at frets 7 & 19 and triple dots at frets 12 & 24, 6 guitar strings, and the 121st Golden Crown Finish Hole). Added authentic **2 pegs per player** (back peg + front peg) with queued parabolic leapfrog hop animations and peg-click SFX on landing.
- **2026-12-12 (Workflow Sync):** Synced project with **Google AI Studio**; active development is now shared across both **Antigravity** and **Google AI Studio**.
- **2026-12-13 (v1.6 Hoyle-Class Portrait Overhaul — `src/characters/portraitRenderer.ts`):** Rewrote all 18 character portraits to late-80s Sierra *Hoyle Vol. 1* quality: hard-edged tone zones with NO noisy checkerboard inside faces, 1px black outline around every bust silhouette, 3-step skin ramps (highlight/base/shadow/deep), anatomical eyes (sclera + pupil + dark upper-lid line + brows 3px above), negative-space nose bridges with nostril dots and tip light, flat-fill hair with accent runs and 2x2 highlight blocks, distinct bone structure per character (jaw/cheek/chin widths), and personality details (wrinkles, freckles, lashes, blush, stubble). Includes angry/hurt/shocked emotion faces and Delilah the tortoiseshell cat.
- **2026-12-13 (v1.7 Professional Card Art Overhaul — `src/cards/cardRenderer.ts`):** Rebuilt the 9 card backs and 4 instrument suits to match the sharp, defined look of the original Hoyle card art: eliminated pixel-noise "shading" in favor of real light/dark modeling, crisp 1px black keylines, symmetric crests/logos with proper EGA dithering (checkerboard/stipple used for texture, not shade-faking), detailed Ace pip art for Guitars (Red Special), Drums (Ludwig kit), Microphones (Freddie's half-stand mic), and Bass (Fender Precision), plus a sharper Robbie Williams Joker. All art remains strict 16-color EGA at 320x200 logical resolution.
- **2026-12-13 (v1.8 Brian's Iconic Hair, Round 1 — `src/characters/portraitRenderer.ts`):** Enlarged Brian May's curls in all four Brian portraits (`classic-brian`, `live-aid-brian`, `astro-brian`, `curlers-brian`): taller multi-bump crowns, temple tufts, chunky ear locks, and jaw-length hanging locks for real side bulk.
- **2026-12-13 (v1.9 Brian's Iconic Hair, Round 2 — shoulder length — `src/characters/portraitRenderer.ts`):** Brian's hair now hangs all the way to his shoulders in every portrait (both the 40x44 opponent-select busts and the 32x34 in-game busts). New `drawSideCurtains()` pass paints fat curl curtains on both sides of the face AFTER the outfit is drawn, so the ringlets drape OVER the shoulders/collar instead of hiding behind the bust: an outer rail of big ringlets running temple-to-shoulder, an inner rail hugging the jaw, dark strand accents for Dr. Brian's gray curls, sparse glints so the black mass reads as individual ringlets, and outward-flipped curl tips resting on the shoulder. Crowns raised further (4 fat bumps, compact mode kept below the menu bar) and side wings widened so the silhouette flares past the ears — instantly recognizable as THE Brian May hairdo.
- **2026-12-13 (v1.10 Freddie '85 vs '86 Differentiation — `src/characters/portraitRenderer.ts`):** The two serious Freddies are now clearly distinct characters: **Live Aid Freddie ('85)** keeps the short slicked crop, thick level brows, big open grin-teeth, white tank top with studded armband, and now shows his famous bare chest + curly black chest hair peeking over the tank neckline; **Wembley Freddie ('86)** gains the new `slick-full` Magic Tour pompadour quiff (noticeably taller and fuller on top), arched regal brows, a closed showman's smile, and the yellow buckle jacket with button column. Both still sport the trademark mustache.
- **2026-12-13 (v1.11 Klondike Ghost-Voice Bug Fix — `src/App.tsx`):** Fixed the bug where speech bubbles from an invisible opponent (e.g. "Freddie 85: AY-OH!! Deal the cards, darling!") periodically popped up in Klondike solitaire, which seats no opponents. Root cause: the in-game idle-banter scheduler keyed off the stale `selectedOpponentIds` left over from the previous game. The banter scheduler is now gated on `selectedGame.maxOpponents > 0`, so solitaire stays silent while multiplayer games keep their idle banter and duplicate-character arguments.
- **2026-12-13 (v1.12 Click-To-Talk Opponent Select — `src/ui/screens.ts`):** Characters on the opponent-select screen no longer talk when the cursor merely hovers over their portrait (the cycling intro bubbles were distracting mid-selection). Speech bubbles now appear ONLY when the player actually clicks a portrait (select intro bubble or indignant rejection quip). The bottom info bar still updates on hover with each character's name/era/skill so you can browse quietly. Hint text updated to "Click portraits to meet the Queen cast!"
