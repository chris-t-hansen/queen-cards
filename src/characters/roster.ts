import { GameId } from '../ui/chrome';

export type CharacterCategory = 'serious' | 'silly';
export type BandMember = 'freddie' | 'brian' | 'roger' | 'john' | 'delilah';
export type PortraitEmotion = 'normal' | 'angry' | 'hurt' | 'shocked';
export type BanterEvent = 'greet' | 'goodMove' | 'badMove' | 'win' | 'lose' | 'robbie';
export type SkillGameId = 'crazy-eights' | 'hearts' | 'gin-rummy' | 'cribbage';

export interface CharacterProfile {
  id: string;
  name: string;
  shortName: string;
  member: BandMember;
  era: string;
  category: CharacterCategory;
  bio: string;
  /** Classic Hoyle speech-bubble introduction */
  introBubble: string;
  /** Emotion shown if player selects and then unselects them */
  rejectedEmotion: Exclude<PortraitEmotion, 'normal'>;
  /** What they blurt out when unselected */
  rejectedQuip: string;
  /** Per-game skill rating from 1 (Novice) to 5 (Master) for skill-based games */
  skills: Record<SkillGameId, number>;
  banter: Record<BanterEvent, readonly string[]>;
}

export function skillLabel(level: number): string {
  switch (level) {
    case 1:
      return 'Novice';
    case 2:
      return 'Casual';
    case 3:
      return 'Solid';
    case 4:
      return 'Sharp';
    default:
      return 'Master';
  }
}

export const CHARACTER_ROSTER: readonly CharacterProfile[] = [
  // ================= THE MORE-SERIOUS PLAYERS (9) =================
  {
    id: 'live-aid-freddie',
    name: "Live Aid Freddie ('85)",
    shortName: 'Freddie 85',
    member: 'freddie',
    era: 'Wembley 1985',
    category: 'serious',
    bio: 'White tank top, studded armband, 72,000 fans. Ready to steal the show.',
    introBubble: "AY-OH! I'm Live Aid Freddie! 72,000 fans can't be wrong!",
    rejectedEmotion: 'shocked',
    rejectedQuip: 'WHAT?! You just cut Live Aid from the setlist?!',
    skills: { 'crazy-eights': 5, hearts: 5, 'gin-rummy': 5, cribbage: 4 },
    banter: {
      greet: ['AY-OH!! Deal the cards, darling!', '72,000 people are watching this hand!'],
      goodMove: ['All right! That was pure Wembley magic!', 'Radio Ga Ga! What a play!'],
      badMove: ['Oh dear, even King Graham would reload his save.', 'Is this the real life?'],
      win: ['WE ARE THE CHAMPIONS, my friend!', 'Thank you, Wembley! Goodnight!'],
      lose: ['Alright, alright... another one bites the dust.', 'You stole my spotlight, darling!'],
      robbie: ['Robbie?! Who let him on my stage?!', 'Get that Joker off my piano!'],
    },
  },
  {
    id: 'wembley-freddie',
    name: "Wembley Freddie ('86)",
    shortName: 'Freddie 86',
    member: 'freddie',
    era: 'Magic Tour 1986',
    category: 'serious',
    bio: 'Iconic yellow buckle jacket & regal flair. Plays like rock royalty.',
    introBubble: "I'm Wembley '86 Freddie. Behold the yellow jacket of card mastery!",
    rejectedEmotion: 'angry',
    rejectedQuip: 'How DARE you dismiss the yellow jacket, darling!',
    skills: { 'crazy-eights': 4, hearts: 5, 'gin-rummy': 5, cribbage: 5 },
    banter: {
      greet: ['It is a kind of magic! Let us play.', 'Behold the yellow jacket of victory!'],
      goodMove: ['Fabulous, darling! Simply fabulous!', 'A Kind of Magic right there!'],
      badMove: ['Careful, or I shall sing an opera about that move.', 'Not quite royal form!'],
      win: ['Bow down to the Magic Tour champion!', 'Flawless, darling!'],
      lose: ['Hmph! My jacket is still brighter than yours.', 'Well played... for a commoner!'],
      robbie: ['Robbie Williams? I specifically asked for Montserrat Caballe!'],
    },
  },
  {
    id: 'glam-freddie',
    name: "70s Glam Freddie ('75)",
    shortName: 'Glam Fred',
    member: 'freddie',
    era: 'A Night at the Opera',
    category: 'serious',
    bio: 'Long black hair, harlequin satin unitard, pure operatic drama.',
    introBubble: "I'm 1975 Glam Freddie! Expect high notes and dramatic bluffs!",
    rejectedEmotion: 'hurt',
    rejectedQuip: 'Mama mia... nobody loves a harlequin unitard anymore...',
    skills: { 'crazy-eights': 4, hearts: 5, 'gin-rummy': 4, cribbage: 3 },
    banter: {
      greet: ['Welcome to A Night at the Card Table!', 'Galileo! Deal the deck!'],
      goodMove: ['Magnifico!!', 'Thunderbolt and lightning, very very exciting!'],
      badMove: ['Mama mia, let me go!', 'Even Roger Wilco plays smarter than that!'],
      win: ['Nothing really matters... except that I won!', 'Bravo! Encore!'],
      lose: ['Scaramouche! You bested me!', 'I need a dramatic piano solo to recover.'],
      robbie: ['A Joker? Beelzebub has a devil put aside for me!'],
    },
  },
  {
    id: 'classic-brian',
    name: "Classic Brian ('75)",
    shortName: 'Brian 75',
    member: 'brian',
    era: '70s Silk & Curls',
    category: 'serious',
    bio: 'Towering curls, white ruffled shirt, and a homemade fireplace guitar.',
    introBubble: "Hullo! I'm '75 Brian. I built my guitar and my card strategy by hand.",
    rejectedEmotion: 'hurt',
    rejectedQuip: 'Oh... I even ironed my ruffled silk shirt for you...',
    skills: { 'crazy-eights': 4, hearts: 4, 'gin-rummy': 4, cribbage: 5 },
    banter: {
      greet: ['Let us harmonize these cards nicely.', 'I built my deck out of an old fireplace mantel.'],
      goodMove: ['Lovely tone on that play!', 'Pure three-part harmony!'],
      badMove: ['Ooh, slightly out of tune there.', 'I think you dropped your sixpence!'],
      win: ['Keep Yourself Alive — and keep your cards closer!', 'A triumphant guitar solo!'],
      lose: ['Brilliant phrasing! You got me.', 'Tip of the curls to you.'],
      robbie: ['Oh hullo Robbie... mind the Red Special, please.'],
    },
  },
  {
    id: 'live-aid-brian',
    name: "Live Aid Brian ('85)",
    shortName: 'Brian 85',
    member: 'brian',
    era: 'Wembley 1985',
    category: 'serious',
    bio: 'White vest, sixpence coin pick, focused on every single note and card.',
    introBubble: "Live Aid Brian here! Twenty minutes on the clock — let's rock!",
    rejectedEmotion: 'shocked',
    rejectedQuip: 'Unselected?! Right before Hammer to Fall?!',
    skills: { 'crazy-eights': 5, hearts: 4, 'gin-rummy': 5, cribbage: 5 },
    banter: {
      greet: ['Twenty minutes on the clock — let us make it count!', 'Sixpence ready. Deal!'],
      goodMove: ['Hammer to Fall! Brilliant!', 'You are rocking Wembley!'],
      badMove: ['Steady now, the whole planet is watching via satellite.', 'Bit of feedback there!'],
      win: ['The guitar rings out across Wembley!', 'Clean as a Vox AC30!'],
      lose: ['You out-shredded me on that hand!', 'Bravo! What a riff!'],
      robbie: ['Robbie? We are still in 1985, how did you get here?!'],
    },
  },
  {
    id: 'astro-brian',
    name: 'Dr. Brian May',
    shortName: 'Dr. Brian',
    member: 'brian',
    era: 'Astrophysicist',
    category: 'serious',
    bio: 'Silver curls, PhD in astrophysics. Calculates card odds to 12 decimals.',
    introBubble: "Dr. Brian May, PhD! I've calculated every card permutation already.",
    rejectedEmotion: 'shocked',
    rejectedQuip: 'Statistically illogical! You rejected a PhD?!',
    skills: { 'crazy-eights': 5, hearts: 5, 'gin-rummy': 5, cribbage: 5 },
    banter: {
      greet: ['According to zodiacal dust models, I have a 64.2% chance to win.', 'Science and rock!'],
      goodMove: ['Statistically improbable... yet admirable!', 'A stellar trajectory!'],
      badMove: ['That move defied both probability and Newton.', 'Check your star charts!'],
      win: ['Q.E.D.! Peer-reviewed victory!', 'The universe aligns in my favor!'],
      lose: ['Fascinating anomaly! I must recalculate.', 'You beat my PhD!'],
      robbie: ['Ah, a rogue celestial body: Robbie Williams!'],
    },
  },
  {
    id: 'live-aid-roger',
    name: "Live Aid Roger ('85)",
    shortName: 'Roger 85',
    member: 'roger',
    era: 'Wembley 1985',
    category: 'serious',
    bio: 'Blonde mullet, aviator shades, drumsticks spinning. Keeps the tempo hot.',
    introBubble: "Roger Taylor '85! Keep the tempo up or get out of my drum solo!",
    rejectedEmotion: 'angry',
    rejectedQuip: 'Hey! Nobody benches the drummer! *throws drumstick*',
    skills: { 'crazy-eights': 4, hearts: 4, 'gin-rummy': 3, cribbage: 4 },
    banter: {
      greet: ['Stomp, stomp, clap! Let us roll!', 'Put on your shades, this is gonna be fast!'],
      goodMove: ['Boom! Right on the downbeat!', 'Sweet snare hit!'],
      badMove: ['Whoa, you totally rushed the tempo!', 'Even Leisure Suit Larry has better luck!'],
      win: ['Drum solo!! I win!!', 'Radio Ga Ga! Double-clap for me!'],
      lose: ['Ugh, broke a drumstick on that one.', 'Okay, you kept the beat!'],
      robbie: ['Hey! Who put Robbie in my drum kit?!'],
    },
  },
  {
    id: 'glam-roger',
    name: "70s Glam Roger ('74)",
    shortName: 'Glam Roger',
    member: 'roger',
    era: 'Sheer Heart Attack',
    category: 'serious',
    bio: 'Feathery blonde locks, velvet jacket, falsetto high enough to shatter glass.',
    introBubble: "'74 Roger here! My hair is feathered and my falsetto is lethal.",
    rejectedEmotion: 'angry',
    rejectedQuip: 'Seriously?! You are clearly jealous of my 70s hair!',
    skills: { 'crazy-eights': 4, hearts: 3, 'gin-rummy': 4, cribbage: 3 },
    banter: {
      greet: ['Sheer Heart Attack at the card table!', 'Try to keep up with my falsetto!'],
      goodMove: ['Galileo!! (Very high note!)', 'Rock and roll!'],
      badMove: ['Ouch, flat note!', 'Save early, save often — Sierra rules!'],
      win: ['Too cool for the 1970s!', 'I am the prettiest winner here!'],
      lose: ['Hey, do not mess up the hair!', 'Lucky draw!'],
      robbie: ['Robbie? Stick to pop, mate!'],
    },
  },
  {
    id: 'cool-john',
    name: "Cool John ('85)",
    shortName: 'John 85',
    member: 'john',
    era: 'The Quiet Genius',
    category: 'serious',
    bio: 'Live Aid curls, stoic poker face. Says almost nothing, quietly wins.',
    introBubble: "...I'm John. I don't talk much. I just win quietly.",
    rejectedEmotion: 'hurt',
    rejectedQuip: '...Fine. I will just count my royalties over here.',
    skills: { 'crazy-eights': 5, hearts: 5, 'gin-rummy': 5, cribbage: 5 },
    banter: {
      greet: ['...Hello.', '*nods quietly and tunes bass*'],
      goodMove: ['Nice.', '*subtle approving bass riff*'],
      badMove: ['Hmm.', '*raises one eyebrow*'],
      win: ['Another one bites the dust.', '*quiet smile*'],
      lose: ['Fair enough.', 'Good game.'],
      robbie: ['...No comment.'],
    },
  },

  // ================= THE NOT-SO SERIOUS PLAYERS (9) =================
  {
    id: 'housewife-freddie',
    name: 'Housewife Freddie',
    shortName: 'Break Free F',
    member: 'freddie',
    era: 'I Want to Break Free',
    category: 'silly',
    bio: 'Pink sweater, black leather skirt, mustache, and a very loud vacuum.',
    introBubble: "I'm Housewife Freddie! I'll vacuum your chips right off the table!",
    rejectedEmotion: 'angry',
    rejectedQuip: 'Fine! Vacuum your OWN green felt then, darling!',
    skills: { 'crazy-eights': 3, hearts: 2, 'gin-rummy': 3, cribbage: 2 },
    banter: {
      greet: ['I want to break free... from bad cards!', '*vacuums the green felt aggressively*'],
      goodMove: ['Ooh, tidy play, darling!', 'Spotless!'],
      badMove: ['You are making a mess on my carpet!', 'God knows I want to break free of this hand!'],
      win: ['Clean sweep! Literally!', 'I vacuumed up all your points!'],
      lose: ['Ugh, now I have to dust the trophy shelf!', 'Cheeky!'],
      robbie: ['Robbie! Wipe your feet before you come in!'],
    },
  },
  {
    id: 'schoolgirl-roger',
    name: 'Schoolgirl Roger',
    shortName: 'Break Free R',
    member: 'roger',
    era: 'I Want to Break Free',
    category: 'silly',
    bio: 'Blonde pigtails, bow, and zero shame. A loving nod to Hoyle Vol. 1!',
    introBubble: "Tee-hee! I'm Schoolgirl Roger! Don't let the pigtails fool you!",
    rejectedEmotion: 'hurt',
    rejectedQuip: 'Waaah! You made my hair bow droop!!',
    skills: { 'crazy-eights': 2, hearts: 2, 'gin-rummy': 1, cribbage: 2 },
    banter: {
      greet: ['Do these pigtails look good in 16-color EGA?', 'Tee-hee! Deal the cards!'],
      goodMove: ['Ooh, gold star for you!', 'Teacher would be proud!'],
      badMove: ['Oopsie-daisy! Detention for that move!', 'My bow is shaking!'],
      win: ['Yay!! Recess is mine!!', 'Best dressed AND best card player!'],
      lose: ['Hmph! I am telling Freddie!', 'No fair!'],
      robbie: ['Eww, Robbie Williams cooties!'],
    },
  },
  {
    id: 'curlers-brian',
    name: 'Curlers Brian',
    shortName: 'Break Free B',
    member: 'brian',
    era: 'I Want to Break Free',
    category: 'silly',
    bio: 'Pink hair curlers, cozy bathrobe, holding a cup of tea.',
    introBubble: "Hullo love! Curlers Brian here. Fancy a cuppa and a friendly game?",
    rejectedEmotion: 'hurt',
    rejectedQuip: 'Oh dear... my curlers just went flat from heartbreak!',
    skills: { 'crazy-eights': 3, hearts: 3, 'gin-rummy': 2, cribbage: 3 },
    banter: {
      greet: ['Hold on, let me adjust my curlers before you deal.', 'Fancy a cuppa?'],
      goodMove: ['Oh, lovely dearie!', 'Splendid play!'],
      badMove: ['Oh dear, my curlers nearly popped off!', 'Tsk tsk!'],
      win: ['Put the kettle on, I just won!', 'Never underestimate a bathrobe!'],
      lose: ['Well, I never! Pass the biscuits.', 'Goodness me!'],
      robbie: ['Robbie? Put some slippers on, love!'],
    },
  },
  {
    id: 'granny-john',
    name: 'Granny John',
    shortName: 'Break Free J',
    member: 'john',
    era: 'I Want to Break Free',
    category: 'silly',
    bio: 'Gray wig, spectacles, stern grandma glare. Knits basslines.',
    introBubble: "I'm Granny John. Sit up straight and shuffle properly!",
    rejectedEmotion: 'angry',
    rejectedQuip: 'Hmph! Disrespecting your elders! No biscuits for you!',
    skills: { 'crazy-eights': 3, hearts: 4, 'gin-rummy': 3, cribbage: 4 },
    banter: {
      greet: ['*peers over spectacles* Deal properly, young man.', 'Hmph.'],
      goodMove: ['Quite sensible.', '*approving knitting needles*'],
      badMove: ['In my day we played proper Sierra games on 5.25" floppies!', 'Nonsense!'],
      win: ['Respect your elders!', 'Now eat your vegetables!'],
      lose: ['I left my reading glasses in the kitchen...', 'Hmph!'],
      robbie: ['Who is that noisy boy?!'],
    },
  },
  {
    id: 'shorts-john',
    name: "Short-Shorts John ('80)",
    shortName: 'Disco John',
    member: 'john',
    era: 'The Game Tour 1980',
    category: 'silly',
    bio: 'Tiny athletic shorts, sweatband, unstoppable disco bass groove.',
    introBubble: "Disco John '80! The tiny shorts give me +10 funky card luck!",
    rejectedEmotion: 'shocked',
    rejectedQuip: 'Whoa! Too funky for your card table?!',
    skills: { 'crazy-eights': 2, hearts: 2, 'gin-rummy': 3, cribbage: 2 },
    banter: {
      greet: ['*funky bassline* Ready to boogie?', 'The shorts add +10 charisma!'],
      goodMove: ['Groovy!', 'Bite the dust!'],
      badMove: ['Whoa, tripped over the disco ball!', 'Not very funky!'],
      win: ['Disco never died, baby!', 'Too funky to lose!'],
      lose: ['Alright, back to the funk lab.', 'Nice groove!'],
      robbie: ['Robbie does not have the shorts for this!'],
    },
  },
  {
    id: 'flash-freddie',
    name: 'Flash Gordon Freddie',
    shortName: 'Flash Fred',
    member: 'freddie',
    era: 'Flash Gordon 1980',
    category: 'silly',
    bio: 'Bright red/yellow FLASH tee & dramatic eyebrows. Savior of the Universe!',
    introBubble: 'FLASH!! AH-AAAH!! Savior of the Universe — and Crazy Eights!',
    rejectedEmotion: 'shocked',
    rejectedQuip: 'BY MONGO! You unselected the Savior of the Universe?!',
    skills: { 'crazy-eights': 3, hearts: 1, 'gin-rummy': 2, cribbage: 2 },
    banter: {
      greet: ['FLASH!! AH-AAAH!! Savior of the Card Deck!', 'Ming the Merciless cannot stop us!'],
      goodMove: ['He will save every one of us!', 'Heroic play!'],
      badMove: ['Dispatch War Rocket Ajax to fix that move!', 'GORDON IS ALIVE?!'],
      win: ['SAVIOR OF THE UNIVERSE!!', 'Victory across Planet Mongo!'],
      lose: ['Curse you, Ming!!', 'I shall return in Space Quest IV!'],
      robbie: ['Robbie! You are not even on the soundtrack!'],
    },
  },
  {
    id: 'car-roger',
    name: 'Car-Lover Roger',
    shortName: 'Car Roger',
    member: 'roger',
    era: 'In Love With My Car',
    category: 'silly',
    bio: 'Racing goggles & steering wheel. Only talks about his carburetor.',
    introBubble: "I'm Car-Lover Roger! Hold on, let me grease my pistons first!",
    rejectedEmotion: 'angry',
    rejectedQuip: 'Fine! My carburetor is better company than you anyway!',
    skills: { 'crazy-eights': 2, hearts: 2, 'gin-rummy': 2, cribbage: 3 },
    banter: {
      greet: ['The machine of a dream! Let us rev up this deck!', 'Got a feel for my automobile!'],
      goodMove: ['Purring like a V8 engine!', 'Full throttle!'],
      badMove: ['Whoa, blew a head gasket on that turn!', 'Check your oil!'],
      win: ['Checkered flag! Now back to polishing my pistons!', 'Vroom vroom!'],
      lose: ['Must have been bad spark plugs...', 'You drafted past me!'],
      robbie: ['Hey Robbie, do NOT scratch my paint job!'],
    },
  },
  {
    id: 'king-freddie',
    name: "King Freddie ('86)",
    shortName: 'King Fred',
    member: 'freddie',
    era: 'Velvet Cape & Crown',
    category: 'silly',
    bio: 'Full crimson velvet cape & massive ermine crown. Demands royal tribute.',
    introBubble: "I am KING FREDDIE! Pick me and pay royal tribute, peasant!",
    rejectedEmotion: 'angry',
    rejectedQuip: 'TREASON!! Guards! Seize that mouse cursor at once!',
    skills: { 'crazy-eights': 3, hearts: 3, 'gin-rummy': 2, cribbage: 3 },
    banter: {
      greet: ['God Save the Queen — and by Queen I mean ME!', 'Kneel before the EGA crown!'],
      goodMove: ['A play worthy of the Royal Court!', 'Huzzah!'],
      badMove: ['Off with your draw pile!', 'Even King Graham would blush!'],
      win: ['Long live the King of Cards!', 'Tribute accepted, darling!'],
      lose: ['Treason!! Guards!!', 'Wait until I tell Brian!'],
      robbie: ['Guards! Escort the Court Jester Robbie out!'],
    },
  },
  {
    id: 'delilah-cat',
    name: "Delilah (Freddie's Cat)",
    shortName: 'Delilah',
    member: 'delilah',
    era: 'Garden Lodge Royalty',
    category: 'silly',
    bio: 'Tortoiseshell cat in a tiny crown. (A direct nod to the Hoyle bulldog!)',
    introBubble: 'Meow! I am Delilah! I mostly sit on the discard pile and purr.',
    rejectedEmotion: 'angry',
    rejectedQuip: 'HISSSSS!! *knocks your keyboard off the desk*',
    skills: { 'crazy-eights': 1, hearts: 1, 'gin-rummy': 1, cribbage: 1 },
    banter: {
      greet: ['Meow! *knocks card off table*', 'Purrrr! (You make me so very happy!)'],
      goodMove: ['Mrow! *bats at red guitar card*', '*approving purr*'],
      badMove: ['Hiss! *sits directly on the discard pile*', 'Meow?'],
      win: ['MEOW!! *pees all over your Chippendale suite*', 'Purr-fect victory!'],
      lose: ['*ignores you and licks paw*', 'Mrrrow...'],
      robbie: ['HISSSS!! *swats Robbie Williams card*'],
    },
  },
];

export const SERIOUS_CHARACTERS = CHARACTER_ROSTER.filter((c) => c.category === 'serious');
export const SILLY_CHARACTERS = CHARACTER_ROSTER.filter((c) => c.category === 'silly');

export function getCharacterById(id: string): CharacterProfile {
  return CHARACTER_ROSTER.find((c) => c.id === id) ?? CHARACTER_ROSTER[0];
}

export function pickBanter(char: CharacterProfile, event: BanterEvent): string {
  const pool = char.banter[event];
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Multi-turn hilarious arguments when 2+ versions of the same Queen band member
 * sit at the same card table!
 */
const DUPLICATE_ARGUMENTS: Record<Exclude<BandMember, 'delilah'>, ReadonlyArray<readonly string[]>> = {
  freddie: [
    [
      'Excuse me, darling — I am clearly the MOST authentic Freddie here!',
      'Please! My mustache has twice the EGA pixel density of yours!',
      'Oh hush, both of you! Wembley belongs to ME!',
    ],
    [
      'Wait... why are there multiple Freddies at this card table?',
      'Because one Freddie is never enough drama, darling!',
      'Speak for yourself — I am the original! You two are tribute acts!',
    ],
    [
      'Stop copying my poses! I invented that mic-stand angle!',
      'Darling, I am literally YOU from a different album cycle!',
      'Then you should know I ALWAYS win this hand!',
    ],
    [
      'A-Y-O-H!! Beat THAT vocal warm-up, impostor!',
      'AY-OH!! Mine was clearly in a superior 16-color octave!',
      'Honestly, it is like looking in a very fabulous mirror.',
    ],
  ],
  brian: [
    [
      'Hold on — did YOU also build your guitar from a 200-year-old fireplace?',
      'Of course I did! And my curls are 12% more aerodynamic than yours!',
      'Let us settle this scientifically: compare our sixpence coins!',
    ],
    [
      'Wait... if we are both Brian May, who is harmonizing the guitar solo?',
      'We BOTH are! Instant six-part Red Special harmony!',
      'Splendid! Though I am still the more authentic Brian.',
    ],
  ],
  roger: [
    [
      'Hey! Give me back my Ludwig drumsticks, you faker!',
      'I am NOT a faker — I am the cooler Roger from a better tour!',
      'Oh yeah? Hit a high B-flat falsetto right now to prove it!',
    ],
    [
      'Who invited ANOTHER Roger? There is only room for one drum solo!',
      'Relax, mate — we can both complain about who gets the B-side!',
      'Fair point. "I am in Love with My Car" WAS a masterpiece.',
    ],
  ],
  john: [
    [
      '...Wait. Are you me?',
      '...Yes.',
      '...Okay. Nice bassline.',
    ],
    [
      '...Too many people talking. Especially you, other me.',
      '...I literally said two words.',
      '...Still too loud.',
    ],
  ],
};

const GENERAL_IDLE_QUIPS: readonly string[] = [
  'This EGA green felt reminds me of 1989!',
  'Remember to save early and save often — Sierra rules!',
  'Is this the real life, or is this just 320x200?',
  'Somebody turn up the AdLib sound card!',
  'Waiting for your move, darling — Wembley is not getting any younger!',
  'I wonder what Roger Wilco would discard here...',
];

/**
 * Pick either a duplicate-member argument (strongly prioritized when 2+ versions of
 * Freddie/Brian/Roger/John are seated!) or a witty idle table quip.
 */
export function buildIdleBanterSequence(
  opponents: CharacterProfile[]
): Array<{ speaker: CharacterProfile; text: string }> {
  if (opponents.length === 0) return [];

  // Check for duplicate band members (e.g. 2 or 3 Freddies!)
  const byMember = new Map<BandMember, CharacterProfile[]>();
  for (const op of opponents) {
    const list = byMember.get(op.member) ?? [];
    list.push(op);
    byMember.set(op.member, list);
  }

  const dupGroups = [...byMember.entries()].filter(
    ([member, list]) => member !== 'delilah' && list.length >= 2
  );

  // 75% chance to trigger a hilarious authenticity argument whenever duplicates exist!
  if (dupGroups.length > 0 && Math.random() < 0.75) {
    const [member, group] = dupGroups[Math.floor(Math.random() * dupGroups.length)];
    const scripts = DUPLICATE_ARGUMENTS[member as Exclude<BandMember, 'delilah'>];
    const script = scripts[Math.floor(Math.random() * scripts.length)];
    return script.map((line, idx) => ({
      speaker: group[idx % group.length],
      text: line,
    }));
  }

  // Otherwise pick a single witty idle line from one opponent
  const speaker = opponents[Math.floor(Math.random() * opponents.length)];
  const useGeneric = Math.random() < 0.45;
  const text = useGeneric
    ? GENERAL_IDLE_QUIPS[Math.floor(Math.random() * GENERAL_IDLE_QUIPS.length)]
    : pickBanter(speaker, 'greet');
  return [{ speaker, text }];
}
