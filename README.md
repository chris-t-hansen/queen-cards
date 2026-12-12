# Queen Cards

**A Celebration of Queen and Sierra**

*Queen Cards* is a loving 1989 Sierra On-Line *Hoyle's Official Book of Games, Volume 1* parody starring the rock band **Queen**, built as a private Christmas gift. Every screen, card, portrait, and cribbage peg is rendered in strict late-1980s **320×200 16-color EGA** (displayed at 4:3 with crisp pixel scaling and checkerboard/stipple dithering) and paired with synthesized **1980s AdLib / PC Speaker** Queen chiptune soundtracks.

---

## Features

### Authentic 1989 EGA Visuals
- **Strict 16-Color Hardware EGA Palette** (`#000000`–`#FFFFFF`): Rendered into a `320×200` indexed-color framebuffer (`Uint8Array` of palette indices `0–15`) blitted strictly through the 16-color EGA lookup table and displayed at **4:3** (`image-rendering: pixelated`).
- **Animated Queen Crest Splash Screen:** Features an EGA-dithered Queen Crest with twinkling Sierra-style sparkles.
- **Classic Sierra SCI0 Chrome:** Top menu bar (`[Crown Icon]  Game  Speed  Sound`), green felt table with red/yellow dotted wood trim, bitmap pixel font, speech bubbles, and modal dialogs.

### Custom Queen Deck & 9 Card Backs
- **4 Instrument Suits** (with detailed EGA mini-art on all 4 Aces):
  - **Guitars** *(Red)* — Brian May's homemade *Red Special*
  - **Drums** *(Red)* — Roger Taylor's *Ludwig* kit
  - **Microphones** *(Black)* — Freddie Mercury's iconic half-stand mic
  - **Bass** *(Black)* — John Deacon's *Fender Precision Bass*
- **Robbie Williams Joker:** Featured as the Joker and starring as the **Old Maid** card.
- **9 Selectable Queen Card Backs:** Queen Crest, Live Aid '85, Bohemian Rhapsody, News of the World (Frank the Robot), Wembley '86 Yellow Jacket, The Red Special, I Want to Break Free, The Miracle, and Freddie's Black & White Harlequin Bodysuit.

### 18 Selectable Queen Opponents
Split into Hoyle's classic 3×3 **The More-Serious Players** and 3×3 **The Not-So Serious Players** (including *Live Aid '85*, *Wembley '86*, *70s Glam*, *Dr. Brian May*, the *I Want to Break Free* looks, *Flash Gordon Freddie*, *Car-Lover Roger*, *King Freddie*, and *Delilah* the tortoiseshell cat):
- **Per-Game Skill Levels** (1–5 stars, *Novice* to *Master*) that actively shape AI play in Crazy Eights, Hearts, Gin Rummy, and Cribbage (omitted for pure-luck Old Maid).
- **Classic Hoyle Speech Bubbles & Rejection Faces:** Hover or select characters to hear their intro; unselect or bump a chosen opponent and they react with an **angry**, **hurt**, or **shocked** EGA expression and an indignant quip!
- **In-Game Banter & Duplicate Arguments:** Seat 2 or 3 versions of the same band member (e.g., three Freddies in Crazy Eights) and they will argue back-and-forth during pauses over who is the most authentic.

### All 6 Hoyle Vol. 1 Games & 1980s Chiptune Soundtrack
Pure Web Audio API synthesizer with toggleable **AdLib Synth** (4-channel lead, bass, harmony, drums), **PC Speaker** (monophonic square wave), **Sound Off**, and **Music On/Off**:

| Screen / Game | 1980s Chiptune Soundtrack | Highlights |
| :--- | :--- | :--- |
| **Title & Menus** | *Don't Stop Me Now* | Sparkle Queen Crest splash, 3×3 deck picker, 18-character grid |
| **Crazy Eights** | *Radio Ga Ga* | 1–3 opponents, Queen instrument suit picker, skill-based AI |
| **Old Maid** | *I Want to Break Free* | 1–3 opponents, auto-pair discard, avoid Robbie Williams! |
| **Hearts** | *Bohemian Rhapsody* | 4-player, pass 3 cards, Guitars = 1 pt, Queen of Mics = 13 pts |
| **Gin Rummy** | *Another One Bites the Dust* | Optimal meld/deadwood solver, Knock/Gin/Undercut, skill-based AI |
| **Cribbage** | *You're My Best Friend* | Full 121-point game on a bespoke **Royal Queen Cribbage Board** |
| **Klondike** | *We Are the Champions* | Solo solitaire with Draw-1/Draw-3 toggle & Auto-Foundation |

---

## Running the Game

Built with **React + TypeScript + Vite** with zero backend dependencies — ready to run directly in **Google AI Studio** or locally:

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

---

## Project Structure

- `src/ega/` — Strict 16-color EGA palette, `320×200` indexed framebuffer, bitmap pixel font, and RLE-encoded Queen Crest sprite.
- `src/cards/` — Deck model, 4 Queen instrument suits, detailed Aces, Robbie Williams Joker, and 9 Queen card backs.
- `src/characters/` — 18 Queen character profiles, per-game skills, duplicate-member argument scripts, and EGA portrait/emotion renderer.
- `src/audio/` — Web Audio API AdLib / PC Speaker synthesizer and all 7 looping Queen chiptune tracks.
- `src/games/` — Complete engines for Crazy Eights, Old Maid, Hearts, Gin Rummy, Cribbage, and Klondike.
- `src/ui/` — Sierra SCI0 menu bar, speech bubbles, modal dialogs, Splash Screen, Game/Deck Select, and Opponent Select.
- `STATUS.md` — Ongoing development changelog and milestone tracker.
