import { CardData } from '@/types/game';

export const CARDS_DATABASE: CardData[] = [
  {
    id: 'c01',
    name: 'Inferno Dragon',
    atk: 2400,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/inferno-dragon.webp',
    effect: { type: 'PIERCE', value: 500, description: 'Deals +500 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c02',
    name: 'Abyssal Queen',
    atk: 1900,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/water-queen.webp',
    effect: { type: 'HEAL', value: 800, description: 'Restores 800 LP to you before combat begins.' }
  },
  {
    id: 'c03',
    name: 'Shadow Assassin',
    atk: 1700,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/shadow-assassin.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Destroys the opposing card in the same column before combat!' }
  },
  {
    id: 'c04',
    name: 'Radiant Paladin',
    atk: 1800,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/light-warrior.webp',
    effect: { type: 'BOOST_ALL', value: 400, description: 'Increases ATK of all your active cards on the board by +400.' }
  },
  {
    id: 'c05',
    name: 'Ancient Golem',
    atk: 2100,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/stone-golem.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c06',
    name: 'Crimson Vampire',
    atk: 2000,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/crimson-vampire.webp',
    effect: { type: 'DRAIN', value: 600, description: 'Drains 600 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c07',
    name: 'Gale Falcon',
    atk: 1600,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/gale-falcon.webp',
    effect: { type: 'BOOST_ALL', value: 250, description: 'Grants +250 ATK to all your cards on the field.' }
  },
  {
    id: 'c08',
    name: 'Magma Vanguard',
    atk: 2250,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/magma-vanguard.webp',
    effect: { type: 'NONE', value: 0, description: 'Pure raw power with no special effect.' }
  },
  {
    id: 'c09',
    name: 'Frost Archmage',
    atk: 1500,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/frost-archmage.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Freezes and shatters the opposing card in front of it.' }
  },
  {
    id: 'c10',
    name: 'Solana Champion',
    atk: 2500,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/solana-champion.webp',
    effect: { type: 'BOOST_ALL', value: 500, description: 'Empowers your entire board with +500 ATK.' }
  },
  {
    id: 'c11',
    name: 'Verdant Spirit',
    atk: 1400,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/verdant-spirit.webp',
    effect: { type: 'HEAL', value: 1000, description: 'Heals 1000 LP upon activation.' }
  },
  {
    id: 'c12',
    name: 'Storm Sovereign',
    atk: 2050,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/storm-sovereign.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Deals +400 extra LP damage when breaking through an enemy.' }
  },
  {
    id: 'c13',
    name: 'Hellfire Hound',
    atk: 1850,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/hellfire-hound.webp',
    effect: { type: 'PIERCE', value: 300, description: 'Inflicts +300 bonus LP damage on column victory.' }
  },
  {
    id: 'c14',
    name: 'Tidal Guardian',
    atk: 1950,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/tidal-guardian.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Deploys with a protective Shield.' }
  },
  {
    id: 'c15',
    name: 'Dune Colossus',
    atk: 2300,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/dune-colossus.webp',
    effect: { type: 'NONE', value: 0, description: 'Massive base ATK built to overpower enemy lanes.' }
  },
  {
    id: 'c16',
    name: 'Tempest Striker',
    atk: 1750,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/tempest-striker.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Eliminates the opposing card in this column before clash.' }
  },
  {
    id: 'c17',
    name: 'Seraph of Dawn',
    atk: 2150,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/seraph-of-dawn.webp',
    effect: { type: 'DRAIN', value: 500, description: 'Steals 500 LP from the opponent and restores 500 LP to you.' }
  },
  {
    id: 'c18',
    name: 'Abyssal Overlord',
    atk: 2600,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/abyssal-overlord.webp',
    effect: { type: 'DRAIN', value: 700, description: 'Drains 700 LP from the opponent before combat.' }
  },
  {
    id: 'c19',
    name: 'Ember Imp',
    atk: 1350,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/ember-imp.webp',
    effect: { type: 'BOOST_ALL', value: 300, description: 'Boosts all friendly cards on the board by +300 ATK.' }
  },
  {
    id: 'c20',
    name: 'Crystal Wyrm',
    atk: 2350,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/crystal-wyrm.webp',
    effect: { type: 'SHIELD', value: 1, description: 'High ATK paired with a protective Shield.' }
  }
];

/** A deck may contain at most this many copies of the same card. */
export const MAX_COPIES_PER_DECK = 2;

/**
 * Starting collection of a new player: Commons x2 and Rares x2 (no Epic/Legendary).
 * Epics and Legendaries can only be obtained from booster packs.
 */
export const STARTER_COLLECTION: Record<string, number> = Object.fromEntries(
  CARDS_DATABASE.filter((c) => c.rarity === 'COMMON' || c.rarity === 'RARE').map((c) => [c.id, 2])
);

/** The 20 card ids of the default starter deck (Commons x2 + the first Rares x2). */
export function starterDeckIds(): string[] {
  const commons = CARDS_DATABASE.filter((c) => c.rarity === 'COMMON');
  const rares = CARDS_DATABASE.filter((c) => c.rarity === 'RARE');
  const ids = [...commons, ...rares].flatMap((c) => [c.id, c.id]);
  return ids.slice(0, 20);
}

// Shuffled starter deck, used by guests and by the AI opponent.
export function buildStarterDeck(): CardData[] {
  const deck = starterDeckIds()
    .map((id) => CARDS_DATABASE.find((c) => c.id === id))
    .filter((c): c is CardData => Boolean(c));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
