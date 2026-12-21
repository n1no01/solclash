/** Story text for SolClash. Keep it short in the UI and long only on /lore. */
export const LORE_TAGLINE =
  'The Source shattered, and its shards of the six elements scattered across the world. Claim yours, summon the cards bound to them, and clash.';

export const SHARD_TOOLTIP = 'Shards: fragments of the shattered Source. Spend them to craft and upgrade cards.';

export const INTRO_SLIDES: Array<{ title: string; text: string }> = [
  { title: 'The Source', text: 'Once, one Source held the six elements in balance.' },
  { title: 'The Shattering', text: 'It shattered. Its shards still carry the power of fire, water, earth, wind, light and dark.' },
  { title: 'The Clash', text: 'Those who bind with a shard can summon cards. You are one of them.' },
];

export interface Faction {
  element: 'FIRE' | 'WATER' | 'EARTH' | 'WIND' | 'LIGHT' | 'DARK';
  name: string;
  line: string;
  text: string;
  realm: string;
}

export const FACTIONS: Faction[] = [
  { element: 'FIRE', name: 'Cinder Throne', realm: 'The Cinderlands', line: 'Rule by flame, rise from ash.', text: 'Forge-lords who believe the Source broke because it was too weak to burn. They fight fast and hit hard, and they never retreat from a lane.' },
  { element: 'WATER', name: 'Tide Courts', realm: 'The Hollow Deep', line: 'Patience drowns every empire.', text: 'Drifting courts of tide-speakers who keep the memory of the world. They heal, outlast and wait for the moment the current turns.' },
  { element: 'EARTH', name: 'Stone Covenant', realm: 'The First Crag', line: 'What stands, endures.', text: 'Mountain clans who swore to hold the ground where the first shard fell. Slow to move, impossible to break.' },
  { element: 'WIND', name: 'Skyborne', realm: 'The Skyreach', line: 'No border holds the sky.', text: 'Nomads of the high currents who chase shards across the clouds. They strike from the side and are gone before the dust settles.' },
  { element: 'LIGHT', name: 'Dawn Order', realm: 'The Sunspire', line: 'Gather the pieces, restore the whole.', text: 'Wardens who want to reforge the Source. They believe every shard belongs in one hand, and that hand should be theirs.' },
  { element: 'DARK', name: 'Hollow Crown', realm: 'The Eclipse Veil', line: 'The break was a gift.', text: 'A secret court that thinks the Source was a cage. They drain, deceive and feed on the cracks the Shattering left behind.' },
];

export const STORY: string[] = [
  'Before the Clash there was the Source: one living heart of power, holding fire, water, earth, wind, light and dark in perfect balance. Every spring, river and flame in the world drew from it.',
  'No one remembers who first tried to take it. The Source cracked, then it shattered. Its pieces fell across the world as shards, and each one kept a single element.',
  'The world did not end. It split. Wherever a shard landed, the land took on its nature: embers drifting over the Cinderlands, black tides in the Hollow Deep, floating stone in the Skyreach.',
  'Anyone who holds a shard long enough can bind with it. A bound shard answers with cards: creatures, relics and spirits of its element, summoned into three lanes to fight for their keeper.',
  'Six factions now fight over the pieces. Some want to heal the Source, some want to rule through it, and some want it to stay broken.',
  'You are a new keeper. Choose the element you swear to — a bond held for thirty days before the shards allow you to turn. Your first pieces are small, but they grow when you win, and every duel decides who shapes what comes after the Shattering.',
];