# Queen Cards — Project Status

**Last Updated:** 2026-12-12  
**Project:** Queen Cards (1989 Sierra *Hoyle's Official Book of Games* EGA Parody)  
**Target Platform:** Google AI Studio (React + TypeScript + Vite, HTML5 Canvas)  
**Google Drive Folder:** [Queen Cards](https://drive.google.com/drive/folders/1VnFM333vPHUsZuNVlEENtwlgL5ezzrWJ)

---

## Current Phase
**Phase 0 — Project Kickoff & Creative/Technical Alignment**

---

## Summary of Decisions & Requirements
- **Inspiration:** 1989 Sierra *Hoyle's Official Book of Games, Vol. 1* (SCI0 UI, green felt table, red/yellow trim border, top menu bar `Game / Speed / Sound`, witty opponent banter).
- **Theme:** Loving, humorous parody of the rock band **Queen** (with special love for **Live Aid 1985**) and 1980s Sierra adventure games, as a private Christmas gift.
- **Visual Spec (Strict):**
  - Native framebuffer: **320×200** displayed at **4:3** aspect ratio (`image-rendering: pixelated`).
  - Strict **16-color default EGA palette** (`#000000` through `#FFFFFF`, indices `0..15`).
  - No colors outside the 16-color palette — use checkerboard and stipple dithering for extra shades and textures.
- **Games Included (all 6 from Hoyle Vol. 1):**
  1. Crazy Eights
  2. Old Maid (featuring the Robbie Williams Joker)
  3. Hearts
  4. Gin Rummy
  5. Cribbage
  6. Klondike
- **Card Deck:**
  - **4 Custom Suits:** Drums, Guitars (Red Special), Bass (Fender Precision), Microphone (Freddie's half-stand mic), with detailed Aces.
  - **Joker:** Modeled after Robbie Williams.
  - **9 Selectable Card Backs:** Iconic Queen logos, album art parodies, and imagery (3×3 grid).
- **Opponents:** Full **18-character roster** (9 "More-Serious" + 9 "Not-So-Serious", matching Hoyle's 3×3 + 3×3 layout) featuring Queen band members in iconic outfits across different eras.
- **Audio:** Retro chiptune / PC Speaker & AdLib-style Web Audio SFX and Queen-parody musical stings, toggleable via the `Sound` menu.
- **Storage Workflow:** Develop locally in `/Users/chris/Documents/Projects/Queen Cards` and sync `STATUS.md`, design docs, and milestones to Google Drive.

---

## Planned Phases
- [ ] **Phase 0:** Finalize creative design (18-character roster, 9 card backs, suit color assignments, personal Christmas touches)
- [ ] **Phase 1:** Scaffold Google AI Studio-compatible Vite + React + TypeScript project & 320×200 indexed-color 16-EGA Canvas engine + bitmap font + SCI0 UI chrome
- [ ] **Phase 2:** Card art engine (4 custom Queen suits, detailed Aces, court cards, Robbie Williams Joker, 9 Queen card backs)
- [ ] **Phase 3:** 18 EGA-dithered character portraits, personalities, and Queen/Sierra parody banter system + Title/Intro, Game Select, and Opponent Select screens
- [ ] **Phase 4:** Web Audio retro chiptune / PC Speaker & AdLib sound engine (SFX + parody stings)
- [ ] **Phase 5:** Implement all 6 card games with AI opponents & Hoyle-style table layouts:
  - [ ] Crazy Eights
  - [ ] Old Maid
  - [ ] Hearts
  - [ ] Gin Rummy
  - [ ] Cribbage
  - [ ] Klondike
- [ ] **Phase 6:** Polish, EGA palette verification, Christmas Easter eggs, playtesting, and packaging for Google AI Studio

---

## Change Log
- **2026-12-12:** Renamed Google Drive folder from `Qween Cards` to `Queen Cards`. Captured project goals, EGA specs, target platform (Google AI Studio), roster size (18), audio plan, and initialized `STATUS.md`.
