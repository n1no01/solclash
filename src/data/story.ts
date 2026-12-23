import type { ElementType } from '@/types/game';
import { MORE_CHAPTERS } from './storyChapters';

/**
 * Story mode. Each chapter belongs to one faction and has a fixed list of levels.
 * Every level is a normal fight against a fixed 20 card deck, with an optional rule.
 * To add a chapter: add an entry to CHAPTERS (and nothing else).
 */

export interface StoryRule {
  /** Short name shown on the level card. */
  label: string;
  /** One line that explains it. */
  text: string;
  /** Starting life points (default 8000). */
  myLp?: number;
  foeLp?: number;
  /** ATK change for every card, in percent (10 = +10%). */
  foeAtkPct?: number;
  myAtkPct?: number;
  /** ATK change for the cards of one element only. */
  foeElementPct?: { element: ElementType; pct: number };
  myElementPct?: { element: ElementType; pct: number };
}

export interface StoryLevel {
  /** Unique, never change it once players have progress: `${chapter}-${n}`. */
  id: string;
  name: string;
  foeName: string;
  foeTitle: string;
  /** card id -> copies. Exactly 20 cards, at most 2 copies each. */
  deck: Record<string, number>;
  rule?: StoryRule;
  /** Where the level sits on the world map, in percent of the map image (x from left, y from top). */
  pos: { x: number; y: number };
  /** The same spot on the tall (portrait) map that phones use. */
  posTall: { x: number; y: number };
  /** Win in this many rounds or fewer for the third star. */
  parRounds: number;
  /** Shown before the fight and after the win. Two or three short lines. */
  before: string[];
  after: string[];
  /** Paid on the first win. */
  shards: number;
  pack?: number;
}

/** One way the story can end. The player picks one after the last level of the final chapter. */
export interface StoryEnding {
  id: string;
  name: string;
  /** Title the player carries after choosing it. */
  title: string;
  pitch: string;
  epilogue: string[];
}

export interface StoryChapter {
  id: string;
  number: number;
  name: string;
  realm: string;
  element: ElementType;
  faction: string;
  /** Where the map centres when this chapter is the current one. */
  focus: { x: number; y: number };
  focusTall: { x: number; y: number };
  /** Where the chapter name tag sits on the wide and on the tall map. */
  tag: { x: number; y: number };
  tagTall: { x: number; y: number };
  intro: string[];
  levels: StoryLevel[];
  /** Fixed card for finishing the chapter (every level won at least once). */
  rewardCard: string;
  outro: string[];
  /** Only on the final chapter: the choices offered after its last level. */
  endings?: StoryEnding[];
}

export const STAR_BONUS_SHARDS = 5;
/** Life points both sides start with when a level has no rule for it. */
export const STORY_START_LP = 8000;
/** The second star: win with at least this share of your starting life points left. */
export const STAR2_LP_SHARE = 0.5;

const FIRST_CHAPTER: StoryChapter[] = [
  {
    id: 'cinder',
    number: 1,
    name: 'The Cinderlands',
    realm: 'Home of the Cinder Throne',
    element: 'FIRE',
    faction: 'Cinder Throne',
    focus: { x: 21, y: 76 },
    focusTall: { x: 24, y: 78 },
    tag: { x: 24, y: 94 },
    tagTall: { x: 30, y: 94 },
    intro: [
      'You bind your first shard on a ridge of black glass. It is warm, and it answers when you speak.',
      'The Cinderlands lie ahead: forge-lords, slag markets and a throne that believes the Source broke because it was too weak to burn.',
      'Win your way to the throne. Somebody there knows what really happened.',
    ],
    rewardCard: 'c174',
    outro: [
      'Kaelen Ashforge kneels in the ash and holds out the scorched seal. It is the same mark you found at Ashgate.',
      '"The water remembers everything," he says. "Ask the Tide Courts what they forgot."',
      'The shard in your hand cools, and for a moment you feel the sea.',
    ],
    levels: [
      {
        id: 'cinder-1',
        name: 'Ashgate Road',
        foeName: 'Ruk',
        foeTitle: 'Cinder Scavenger',
        deck: { c19: 2, c44: 2, c172: 2, c93: 2, c137: 2, c109: 2, c38: 2, c13: 2, c28: 2, c101: 2 },
        rule: { label: 'Wounded prey', text: 'Ruk starts with 6000 life points.', foeLp: 6000 },
        pos: { x: 31, y: 87 },
        posTall: { x: 37, y: 77 },
        parRounds: 3,
        before: [
          'The road into the Cinderlands is paved with melted shards that nobody dared to pick up.',
          'A scavenger blocks the gate. He wants your shard.',
        ],
        after: [
          'Ruk drops his torch. Behind him, burned into the gate stones, is a seal you have never seen.',
          'It does not belong to any throne.',
        ],
        shards: 10,
      },
      {
        id: 'cinder-2',
        name: 'The Slag Market',
        foeName: 'Dovan Slagtooth',
        foeTitle: 'Slag Broker',
        deck: { c13: 2, c38: 2, c44: 2, c28: 2, c89: 2, c113: 2, c101: 2, c05: 1, c45: 1, c94: 1, c24: 1, c68: 2 },
        pos: { x: 25, y: 82 },
        posTall: { x: 33, y: 83 },
        parRounds: 4,
        before: [
          'Brokers sell cooling shard dust by the handful. Everyone here is cheating someone.',
          'Dovan will tell you about the seal, but only if you beat him at his own table.',
        ],
        after: [
          '"That mark is cold fire," Dovan mutters. "Nothing we forge makes it. Go ask the Court."',
        ],
        shards: 10,
        pack: 1,
      },
      {
        id: 'cinder-3',
        name: 'Burning Ground',
        foeName: 'Sera Cindermark',
        foeTitle: 'Ashen Duelist',
        deck: { c94: 1, c139: 1, c62: 1, c40: 1, c08: 1, c45: 1, c13: 2, c38: 2, c44: 2, c172: 2, c19: 2, c93: 2, c137: 2 },
        rule: { label: 'Burning ground', text: 'Sera\'s Fire cards get +5% ATK. Water beats Fire.', foeElementPct: { element: 'FIRE', pct: 5 } },
        pos: { x: 20, y: 88 },
        posTall: { x: 28, y: 89 },
        parRounds: 5,
        before: [
          'The duelling pits burn day and night. Fire here hits harder than it should.',
          'Sera smiles. "Bring something wet."',
        ],
        after: [
          'Sera salutes with her blade. "The Smelter is next. Brann does not lose his temper. He loses his patience."',
        ],
        shards: 15,
      },
      {
        id: 'cinder-4',
        name: 'The Smelter',
        foeName: 'Brann Ironvein',
        foeTitle: 'Forgemaster',
        deck: { c52: 1, c26: 1, c88: 1, c91: 2, c123: 2, c157: 2, c94: 1, c45: 2, c05: 2, c13: 2, c38: 2, c44: 2 },
        rule: { label: 'Banked furnace', text: 'Brann starts with 10000 life points.', foeLp: 10000 },
        pos: { x: 15, y: 81 },
        posTall: { x: 20, y: 85 },
        parRounds: 5,
        before: [
          'The Smelter has not gone cold in a hundred years. Brann feeds it with broken oaths.',
          '"Every shard I melt makes the Throne stronger," he says. "Why would I stop?"',
        ],
        after: [
          'Brann wipes his hands. "You fight like someone who is looking for something. So is the Throne."',
        ],
        shards: 20,
        pack: 1,
      },
      {
        id: 'cinder-5',
        name: 'Ashwind Pass',
        foeName: 'Talia Windrook',
        foeTitle: 'Skyborne Mercenary',
        deck: { c35: 2, c12: 2, c167: 2, c82: 1, c29: 1, c63: 1, c16: 2, c26: 1, c94: 2, c13: 1, c44: 1, c103: 2, c95: 1, c142: 1 },
        rule: { label: 'Choking ash', text: 'You start with 7000 life points.', myLp: 7000 },
        pos: { x: 23, y: 75 },
        posTall: { x: 30, y: 76 },
        parRounds: 5,
        before: [
          'The Throne pays the Skyborne to guard its only open pass. Ash hangs in the air like fog.',
          'Talia works for coin and nothing else. For her, this is only a job.',
        ],
        after: [
          'Talia flicks you the coin she was paid. "Whoever hired me did not use Throne silver. Look at the mint."',
          'The coin carries the same seal.',
        ],
        shards: 20,
      },
      {
        id: 'cinder-6',
        name: 'The Cinder Court',
        foeName: 'Marshal Ysolde Vane',
        foeTitle: 'Court Enforcer',
        deck: { c133: 2, c62: 2, c100: 1, c49: 1, c118: 1, c40: 2, c08: 2, c114: 1, c77: 1, c139: 2, c94: 2, c176: 1, c26: 1, c45: 1 },
        pos: { x: 16, y: 71 },
        posTall: { x: 23, y: 77 },
        parRounds: 5,
        before: [
          'The court is silent when you enter. Ysolde has made certain nobody speaks without leave.',
          'Her cards are quiet too. They silence yours before you can use them.',
        ],
        after: [
          'The court exhales. Ysolde lowers her blade. "The Gate is shut by order of the Warlord himself. You will not like what is behind it."',
        ],
        shards: 25,
      },
      {
        id: 'cinder-7',
        name: 'The Obsidian Gate',
        foeName: 'Ossa Blackglass',
        foeTitle: 'Gatewarden',
        deck: { c176: 2, c114: 2, c94: 1, c175: 2, c52: 2, c77: 2, c26: 2, c139: 2, c133: 1, c166: 1, c174: 2, c45: 1 },
        pos: { x: 11, y: 67 },
        posTall: { x: 13, y: 76 },
        parRounds: 5,
        before: [
          'Nobody has opened the gate in a generation. Ossa was born at its foot and has never left.',
          '"Strong enough to reach the throne? Then you are strong enough to be tested."',
        ],
        after: [
          'The gate splits with a sound like a throat clearing. Beyond it, on a throne of fused weapons, a figure waits.',
        ],
        shards: 30,
      },
      {
        id: 'cinder-8',
        name: 'The Ember Throne',
        foeName: 'Kaelen Ashforge',
        foeTitle: 'Warlord of the Cinder Throne',
        deck: { c148: 2, c94: 2, c01: 1, c110: 1, c92: 1, c176: 2, c114: 2, c26: 2, c52: 2, c77: 2, c174: 1, c166: 1, c133: 1 },
        rule: { label: 'Forge fury', text: 'Kaelen starts with 10000 life points and his cards get +5% ATK.', foeLp: 10000, foeAtkPct: 5 },
        pos: { x: 9, y: 61.5 },
        posTall: { x: 16, y: 69 },
        parRounds: 5,
        before: [
          'Kaelen Ashforge has ruled the Cinderlands for thirty years and has never been beaten in his own hall.',
          '"I know why you came," he says. "You carry the mark of the one who really broke the Source. So do I."',
        ],
        after: [
          'The hall goes quiet. Kaelen looks at the ash on his hands as if he is seeing it for the first time.',
        ],
        shards: 60,
        pack: 1,
      },
    ],
  },
];

export const CHAPTERS: StoryChapter[] = [...FIRST_CHAPTER, ...MORE_CHAPTERS];

/** Every level in play order: the road on the map follows it, chapter after chapter. */
export const LEVEL_ORDER: StoryLevel[] = CHAPTERS.flatMap((c) => c.levels);

/** The chapter that ends the story and offers the endings. */
export const FINAL_CHAPTER: StoryChapter | undefined = CHAPTERS.find((c) => c.endings && c.endings.length > 0);

export const levelById = (id: string): { level: StoryLevel; chapter: StoryChapter; index: number } | null => {
  for (const chapter of CHAPTERS) {
    const index = chapter.levels.findIndex((l) => l.id === id);
    if (index >= 0) return { level: chapter.levels[index], chapter, index };
  }
  return null;
};

/** Chapters unlock in order: the first level of a chapter needs the last level of the one before. */
export function previousLevelId(chapter: StoryChapter, index: number): string | null {
  if (index > 0) return chapter.levels[index - 1].id;
  const ci = CHAPTERS.indexOf(chapter);
  if (ci <= 0) return null;
  const prev = CHAPTERS[ci - 1];
  return prev.levels[prev.levels.length - 1].id;
}

/** The star count for a won fight. */
export function starsFor(level: StoryLevel, finishedRound: number, myLp: number): number {
  const start = level.rule?.myLp ?? STORY_START_LP;
  let s = 1;
  if (myLp >= start * STAR2_LP_SHARE) s = 2;
  if (s === 2 && finishedRound <= level.parRounds) s = 3;
  return s;
}
