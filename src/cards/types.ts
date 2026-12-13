export type Suit = 'guitars' | 'drums' | 'microphones' | 'bass';

export const SUITS: readonly Suit[] = ['guitars', 'drums', 'microphones', 'bass'] as const;

export const SUIT_INFO: Record<
  Suit,
  {
    name: string;
    singular: string;
    instrument: string;
    member: string;
    isRed: boolean;
    hoyleEquivalent: string;
  }
> = {
  guitars: {
    name: 'Guitars',
    singular: 'Guitar',
    instrument: 'Red Special',
    member: 'Brian May',
    isRed: true,
    hoyleEquivalent: 'Hearts',
  },
  drums: {
    name: 'Drums',
    singular: 'Drum',
    instrument: 'Ludwig Kit',
    member: 'Roger Taylor',
    isRed: true,
    hoyleEquivalent: 'Diamonds',
  },
  microphones: {
    name: 'Mics',
    singular: 'Mic',
    instrument: 'Half-Stand Mic',
    member: 'Freddie Mercury',
    isRed: false,
    hoyleEquivalent: 'Spades',
  },
  bass: {
    name: 'Bass',
    singular: 'Bass',
    instrument: 'Fender Precision',
    member: 'John Deacon',
    isRed: false,
    hoyleEquivalent: 'Clubs',
  },
};

// 1 = Ace, 2..10 = pips, 11 = J, 12 = Q, 13 = K, 0 = Robbie Williams Joker
export type Rank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  isJoker?: boolean;
  faceUp?: boolean;
}

export type CardBackId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const CARD_BACKS: ReadonlyArray<{ id: CardBackId; name: string; subtitle: string }> = [
  { id: 0, name: 'Queen Crest', subtitle: 'Royal Heraldry' },
  { id: 1, name: "Live Aid '85", subtitle: 'Wembley Roars' },
  { id: 2, name: 'Bohemian Rhapsody', subtitle: 'Four-Head Diamond' },
  { id: 3, name: 'News of the World', subtitle: 'Frank the Robot' },
  { id: 4, name: "Wembley '86", subtitle: 'Yellow Jacket' },
  { id: 5, name: 'The Red Special', subtitle: "Brian's Guitar" },
  { id: 6, name: 'Break Free', subtitle: 'Vacuum & Checkers' },
  { id: 7, name: 'Fat Bottom Girls', subtitle: 'Rocking World Go Round' },
  { id: 8, name: 'Harlequin Suit', subtitle: "Freddie's Diamonds" },
];

export function rankLabel(rank: Rank): string {
  switch (rank) {
    case 0:
      return 'JK';
    case 1:
      return 'A';
    case 11:
      return 'J';
    case 12:
      return 'Q';
    case 13:
      return 'K';
    default:
      return String(rank);
  }
}

export function isRedSuit(suit: Suit): boolean {
  return SUIT_INFO[suit].isRed;
}

export function createStandardDeck(includeJoker = false): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let r = 1; r <= 13; r++) {
      deck.push({
        id: `${suit}-${r}`,
        suit,
        rank: r as Rank,
        faceUp: false,
      });
    }
  }
  if (includeJoker) {
    deck.push({
      id: 'joker-robbie',
      suit: 'microphones',
      rank: 0,
      isJoker: true,
      faceUp: false,
    });
  }
  return deck;
}

export function shuffleDeck<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
