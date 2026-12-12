export type TrackId =
  | 'dont-stop-me-now'
  | 'radio-ga-ga'
  | 'i-want-to-break-free'
  | 'bohemian-rhapsody'
  | 'another-one-bites-the-dust'
  | 'youre-my-best-friend'
  | 'we-are-the-champions';

export interface MusicStep {
  /** Lead melody note (e.g. 'C5', 'F#4', or null for rest) */
  lead: string | null;
  /** Lead sustain in steps (default 1) */
  leadDur?: number;
  /** Bass / accompaniment note (AdLib mode) */
  bass?: string | null;
  /** Harmony chord tone (AdLib mode) */
  harm?: string | null;
  /** Drum hit: 'K' kick, 'S' snare/clap, 'H' hat */
  drum?: 'K' | 'S' | 'H' | null;
}

export interface ChiptuneTrack {
  id: TrackId;
  title: string;
  /** Step duration in milliseconds (one 8th note or 16th note pulse) */
  stepMs: number;
  steps: readonly MusicStep[];
}

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

export function noteToFreq(note: string | null | undefined): number | null {
  if (!note) return null;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!m) return null;
  const semi = NOTE_SEMITONES[m[1]];
  const oct = parseInt(m[2], 10);
  if (semi === undefined) return null;
  const midi = (oct + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Helper to build concise readable chiptune step arrays:
 * [lead, leadDur, bass, harm, drum]
 */
function buildSteps(
  rows: ReadonlyArray<readonly [string | null, number?, (string | null)?, (string | null)?, ('K' | 'S' | 'H' | null)?]>
): MusicStep[] {
  return rows.map(([lead, leadDur, bass, harm, drum]) => ({
    lead,
    leadDur: leadDur ?? 1,
    bass: bass ?? null,
    harm: harm ?? null,
    drum: drum ?? null,
  }));
}

export const QUEEN_TRACKS: Record<TrackId, ChiptuneTrack> = {
  // 1. Opening Credits & Game Select: DON'T STOP ME NOW (F Major, upbeat piano-rock!)
  'dont-stop-me-now': {
    id: 'dont-stop-me-now',
    title: "Don't Stop Me Now",
    stepMs: 190,
    steps: buildSteps([
      // "Don't stop me now! I'm having such a good time..."
      ['C5', 1, 'F2', 'A3', 'K'],
      ['D5', 1, 'F3', 'C4', 'H'],
      ['F5', 2, 'F2', 'A3', 'S'],
      [null, 1, 'F3', 'C4', 'H'],
      ['F5', 1, 'A2', 'C4', 'K'],
      ['G5', 1, 'A2', 'E4', 'H'],
      ['A5', 2, 'A2', 'C4', 'S'],
      [null, 1, 'A2', 'E4', 'H'],
      // "I'm having a ball!"
      ['A5', 1, 'D2', 'F3', 'K'],
      ['G5', 1, 'D3', 'A3', 'H'],
      ['F5', 1, 'D2', 'F3', 'S'],
      ['D5', 2, 'D3', 'A3', 'H'],
      [null, 1, 'G2', 'Bb3', 'K'],
      ['C5', 1, 'G2', 'D4', 'H'],
      ['D5', 2, 'C2', 'G3', 'S'],
      [null, 1, 'C3', 'E3', 'H'],
      // "Don't stop me now! If you wanna have a good time..."
      ['C5', 1, 'F2', 'A3', 'K'],
      ['D5', 1, 'F3', 'C4', 'H'],
      ['F5', 2, 'F2', 'A3', 'S'],
      [null, 1, 'F3', 'C4', 'H'],
      ['A5', 1, 'Bb2', 'D4', 'K'],
      ['G5', 1, 'Bb2', 'F4', 'H'],
      ['F5', 2, 'Bb2', 'D4', 'S'],
      ['D5', 1, 'Bb2', 'F4', 'H'],
      // "Just give me a call!"
      ['C5', 1, 'G2', 'Bb3', 'K'],
      ['D5', 1, 'G2', 'D4', 'H'],
      ['E5', 2, 'C3', 'G3', 'S'],
      ['G5', 1, 'C3', 'Bb3', 'H'],
      ['F5', 3, 'F2', 'A3', 'K'],
      [null, 1, 'F3', 'C4', 'H'],
      [null, 1, 'C3', 'G3', 'S'],
      [null, 1, 'C3', 'E3', 'H'],
    ]),
  },

  // 2. Crazy Eights: RADIO GA GA (F Major, 80s synth-pop + double clap!)
  'radio-ga-ga': {
    id: 'radio-ga-ga',
    title: 'Radio Ga Ga',
    stepMs: 220,
    steps: buildSteps([
      // "All we hear is..."
      ['C5', 1, 'F2', 'A3', 'K'],
      ['C5', 1, 'F2', 'C4', 'H'],
      ['D5', 1, 'F2', 'A3', 'S'],
      ['C5', 1, 'F2', 'C4', 'S'], // iconic double clap!
      // "Radio Ga Ga!"
      ['A4', 1, 'Bb2', 'D4', 'K'],
      ['A4', 1, 'Bb2', 'F4', 'H'],
      ['G4', 1, 'C3', 'E4', 'S'],
      ['F4', 2, 'C3', 'G4', 'S'],
      [null, 1, 'F2', 'A3', 'K'],
      ['C5', 1, 'F2', 'C4', 'H'],
      ['D5', 1, 'F2', 'A3', 'S'],
      ['C5', 1, 'F2', 'C4', 'S'],
      // "Radio Goo Goo!"
      ['A4', 1, 'Bb2', 'D4', 'K'],
      ['A4', 1, 'Bb2', 'F4', 'H'],
      ['G4', 1, 'C3', 'E4', 'S'],
      ['F4', 2, 'C3', 'G4', 'S'],
      // "Radio Ga Ga!"
      ['F5', 1, 'D2', 'F3', 'K'],
      ['E5', 1, 'D2', 'A3', 'H'],
      ['D5', 2, 'Bb2', 'D4', 'S'],
      [null, 1, 'Bb2', 'F4', 'S'],
      ['C5', 1, 'G2', 'Bb3', 'K'],
      ['D5', 1, 'G2', 'D4', 'H'],
      ['C5', 2, 'C3', 'E4', 'S'],
      [null, 1, 'C3', 'G4', 'S'],
      // "All we hear is Radio Ga Ga... Radio, someone still loves you!"
      ['A4', 1, 'F2', 'A3', 'K'],
      ['C5', 1, 'F2', 'C4', 'H'],
      ['D5', 1, 'Bb2', 'D4', 'S'],
      ['F5', 1, 'Bb2', 'F4', 'S'],
      ['E5', 1, 'C3', 'G3', 'K'],
      ['D5', 1, 'C3', 'E4', 'H'],
      ['C5', 2, 'F2', 'A3', 'S'],
      [null, 1, 'F2', 'C4', 'H'],
    ]),
  },

  // 3. Old Maid: I WANT TO BREAK FREE (E Major, bouncy synth-rock!)
  'i-want-to-break-free': {
    id: 'i-want-to-break-free',
    title: 'I Want to Break Free',
    stepMs: 215,
    steps: buildSteps([
      // "I want to break free!"
      ['B4', 1, 'E2', 'G#3', 'K'],
      ['E5', 1, 'E2', 'B3', 'H'],
      ['G#5', 1, 'E2', 'G#3', 'S'],
      ['F#5', 1, 'E2', 'B3', 'H'],
      ['E5', 2, 'E2', 'G#3', 'K'],
      [null, 1, 'E2', 'B3', 'H'],
      [null, 1, 'E2', 'G#3', 'S'],
      // "I want to break free!"
      ['B4', 1, 'E2', 'G#3', 'K'],
      ['E5', 1, 'E2', 'B3', 'H'],
      ['G#5', 1, 'E2', 'G#3', 'S'],
      ['F#5', 1, 'E2', 'B3', 'H'],
      ['E5', 2, 'E2', 'G#3', 'K'],
      [null, 1, 'E2', 'B3', 'H'],
      [null, 1, 'E2', 'G#3', 'S'],
      // "I want to break free from your lies..."
      ['A5', 1, 'A2', 'C#4', 'K'],
      ['G#5', 1, 'A2', 'E4', 'H'],
      ['F#5', 1, 'A2', 'C#4', 'S'],
      ['E5', 1, 'A2', 'E4', 'H'],
      ['F#5', 2, 'B2', 'D#4', 'K'],
      ['G#5', 1, 'B2', 'F#4', 'H'],
      ['F#5', 1, 'B2', 'D#4', 'S'],
      // "You're so self-satisfied, I don't need you!"
      ['E5', 1, 'E2', 'G#3', 'K'],
      ['D#5', 1, 'E2', 'B3', 'H'],
      ['C#5', 1, 'C#2', 'G#3', 'S'],
      ['B4', 1, 'C#2', 'E3', 'H'],
      ['A4', 1, 'A2', 'C#4', 'K'],
      ['B4', 1, 'B2', 'D#4', 'H'],
      ['E5', 2, 'E2', 'G#3', 'S'],
      [null, 1, 'E2', 'B3', 'H'],
      [null, 1, 'B2', 'F#3', 'H'],
    ]),
  },

  // 4. Hearts: BOHEMIAN RHAPSODY (Bb Major, poignant ballad & operatic arpeggios!)
  'bohemian-rhapsody': {
    id: 'bohemian-rhapsody',
    title: 'Bohemian Rhapsody',
    stepMs: 280,
    steps: buildSteps([
      // "Is this the real life? Is this just fantasy?"
      ['F5', 1, 'Bb2', 'D4', null],
      ['F5', 1, 'F3', 'Bb3', null],
      ['F5', 1, 'Bb2', 'D4', null],
      ['Eb5', 1, 'F3', 'C4', null],
      ['D5', 2, 'G2', 'Bb3', null],
      [null, 1, 'D3', 'G3', null],
      ['D5', 1, 'G2', 'Bb3', null],
      ['Eb5', 1, 'C3', 'G3', null],
      ['F5', 1, 'C3', 'Eb4', null],
      ['G5', 1, 'F2', 'C4', null],
      ['F5', 2, 'F2', 'A3', null],
      [null, 1, 'F3', 'C4', null],
      // "Mama... just killed a man..."
      ['D5', 2, 'Bb2', 'F3', 'K'],
      ['F5', 2, 'Bb2', 'D4', null],
      ['Bb4', 1, 'G2', 'D3', null],
      ['C5', 1, 'G2', 'Bb3', 'S'],
      ['D5', 2, 'G2', 'D4', null],
      ['C5', 1, 'C3', 'G3', 'K'],
      ['Bb4', 1, 'C3', 'Eb4', null],
      ['A4', 2, 'F2', 'C4', 'S'],
      [null, 1, 'F2', 'A3', null],
      // Operatic motif ("Galileo! Figaro!")
      ['Bb5', 1, 'Bb2', 'D4', 'K'],
      ['A5', 1, 'F2', 'C4', 'H'],
      ['G5', 1, 'Eb2', 'Bb3', 'K'],
      ['F5', 1, 'Bb2', 'D4', 'S'],
      ['Eb5', 1, 'C3', 'G3', 'K'],
      ['D5', 1, 'F2', 'A3', 'H'],
      ['Bb4', 2, 'Bb2', 'D4', 'S'],
      [null, 1, 'Bb2', 'F3', null],
      [null, 1, 'F2', 'C4', null],
    ]),
  },

  // 5. Gin Rummy: ANOTHER ONE BITES THE DUST (E Minor, iconic John Deacon bassline!)
  'another-one-bites-the-dust': {
    id: 'another-one-bites-the-dust',
    title: 'Another One Bites the Dust',
    stepMs: 138,
    steps: buildSteps([
      // Iconic bass riff bar 1: E - - - E - - - E - - - - E G E A
      ['E3', 1, 'E2', null, 'K'],
      [null, 1, null, null, null],
      [null, 1, null, null, 'H'],
      [null, 1, null, null, null],
      ['E3', 1, 'E2', null, 'S'],
      [null, 1, null, null, null],
      [null, 1, null, null, 'H'],
      [null, 1, null, null, null],
      ['E3', 1, 'E2', null, 'K'],
      [null, 1, null, null, null],
      [null, 1, null, null, 'H'],
      ['E3', 1, 'E2', null, null],
      ['G3', 1, 'G2', null, 'S'],
      ['E3', 1, 'E2', null, null],
      ['A3', 2, 'A2', null, 'H'],
      [null, 1, null, null, null],
      // Bar 2 with "Another one bites the dust!" vocal hook
      ['E4', 1, 'E2', 'B3', 'K'],
      ['G4', 1, null, null, null],
      ['A4', 1, 'E2', 'B3', 'H'],
      ['G4', 1, null, null, null],
      ['E4', 1, 'E2', 'G3', 'S'],
      ['D4', 1, null, null, null],
      ['E4', 2, 'E2', 'B3', 'H'],
      [null, 1, null, null, null],
      ['E4', 1, 'E2', 'B3', 'K'],
      ['G4', 1, null, null, null],
      ['A4', 1, 'A2', 'C4', 'H'],
      ['G4', 1, 'G2', 'B3', null],
      ['E4', 2, 'E2', 'G3', 'S'],
      [null, 1, 'D2', 'A3', null],
      ['D4', 1, 'D2', 'F#3', 'H'],
      [null, 1, null, null, null],
    ]),
  },

  // 6. Cribbage: YOU'RE MY BEST FRIEND (C Major, warm bouncy Wurlitzer feel!)
  'youre-my-best-friend': {
    id: 'youre-my-best-friend',
    title: "You're My Best Friend",
    stepMs: 215,
    steps: buildSteps([
      // "Ooh, you make me live!"
      ['G5', 2, 'C3', 'E4', 'K'],
      ['E5', 1, 'C3', 'G4', 'H'],
      ['D5', 1, 'G2', 'B3', 'S'],
      ['C5', 2, 'A2', 'E4', 'K'],
      [null, 1, 'A2', 'C4', 'H'],
      ['D5', 1, 'D2', 'F#3', 'S'],
      // "Whatever this world can give to me..."
      ['E5', 1, 'G2', 'B3', 'K'],
      ['E5', 1, 'G2', 'D4', 'H'],
      ['F5', 1, 'F2', 'A3', 'S'],
      ['E5', 1, 'F2', 'C4', 'H'],
      ['D5', 2, 'G2', 'B3', 'K'],
      ['C5', 1, 'G2', 'D4', 'H'],
      ['B4', 1, 'G2', 'B3', 'S'],
      [null, 1, 'G2', 'D4', 'H'],
      // "It's you, you're all I see..."
      ['G5', 1, 'C3', 'E4', 'K'],
      ['F5', 1, 'C3', 'G4', 'H'],
      ['E5', 2, 'A2', 'C4', 'S'],
      ['D5', 1, 'F2', 'A3', 'K'],
      ['C5', 1, 'F2', 'C4', 'H'],
      ['D5', 2, 'G2', 'B3', 'S'],
      // "Ooh, you're my best friend!"
      ['E5', 1, 'C3', 'E4', 'K'],
      ['G5', 1, 'C3', 'G4', 'H'],
      ['A5', 1, 'F2', 'C4', 'S'],
      ['G5', 1, 'F2', 'A3', 'H'],
      ['E5', 1, 'G2', 'B3', 'K'],
      ['D5', 1, 'G2', 'D4', 'H'],
      ['C5', 2, 'C3', 'E4', 'S'],
      [null, 1, 'C3', 'G3', 'H'],
    ]),
  },

  // 7. Klondike: WE ARE THE CHAMPIONS (F Major, majestic 6/8 anthem!)
  'we-are-the-champions': {
    id: 'we-are-the-champions',
    title: 'We Are the Champions',
    stepMs: 260,
    steps: buildSteps([
      // "We are the champions, my friends..."
      ['F5', 2, 'F2', 'A3', 'K'],
      ['E5', 1, 'F2', 'C4', 'H'],
      ['F5', 1, 'C3', 'A3', 'S'],
      ['E5', 1, 'C3', 'G3', 'H'],
      ['C5', 2, 'A2', 'E3', 'K'],
      ['A4', 1, 'D2', 'F3', 'H'],
      ['D5', 2, 'Bb2', 'F3', 'S'],
      ['A4', 2, 'Bb2', 'D4', 'H'],
      // "And we'll keep on fighting till the end!"
      ['F4', 1, 'F2', 'A3', 'K'],
      ['Bb4', 1, 'Bb2', 'D4', 'H'],
      ['C5', 1, 'Bb2', 'F4', 'S'],
      ['D5', 1, 'G2', 'Bb3', 'H'],
      ['F5', 2, 'G2', 'D4', 'K'],
      ['E5', 1, 'C3', 'G3', 'H'],
      ['D5', 1, 'C3', 'Bb3', 'S'],
      ['C5', 2, 'C3', 'E4', 'H'],
      // "We are the champions! We are the champions!"
      ['F5', 2, 'F2', 'A3', 'K'],
      ['G5', 1, 'F2', 'C4', 'H'],
      ['A5', 2, 'D2', 'F3', 'S'],
      ['G5', 1, 'D2', 'A3', 'H'],
      ['F5', 2, 'Bb2', 'D4', 'K'],
      ['D5', 1, 'Bb2', 'F4', 'H'],
      // "Of the world!!"
      ['G5', 1, 'G2', 'Bb3', 'S'],
      ['F5', 1, 'C3', 'A3', 'H'],
      ['E5', 1, 'C3', 'G3', 'H'],
      ['F5', 3, 'F2', 'A3', 'K'],
      [null, 1, 'F2', 'C4', 'H'],
    ]),
  },
};
