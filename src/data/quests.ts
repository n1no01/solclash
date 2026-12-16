import { PVP_START_LP } from '@/types/pvp';

/** What the server knows about a finished ranked match. */
export interface QuestMatchEvent {
  result: 'win' | 'loss' | 'draw';
  /** Bot id (rookie, veteran, champion) or null when the opponent is a real player. */
  botId: string | null;
  /** The round the match ended in. */
  rounds: number;
  /** The player's LP at the end. */
  myLp: number;
  myRatingBefore: number;
  opponentRating: number;
}

export interface QuestDef {
  id: string;
  /** 0 = easy, 1 = medium, 2 = hard. */
  tier: 0 | 1 | 2;
  title: string;
  target: number;
  /** How much this match adds to the quest (0 or 1 in practice). */
  count: (e: QuestMatchEvent) => number;
}

const won = (e: QuestMatchEvent) => e.result === 'win';

export const QUESTS: QuestDef[] = [
  // Easy
  { id: 'play_2', tier: 0, title: 'Play 2 ranked matches', target: 2, count: () => 1 },
  { id: 'play_3', tier: 0, title: 'Play 3 ranked matches', target: 3, count: () => 1 },
  { id: 'beat_rookie', tier: 0, title: 'Beat Rookie Bot', target: 1, count: (e) => (won(e) && e.botId === 'rookie' ? 1 : 0) },
  // Medium
  { id: 'win_2', tier: 1, title: 'Win 2 matches', target: 2, count: (e) => (won(e) ? 1 : 0) },
  { id: 'beat_veteran', tier: 1, title: 'Beat Veteran Bot', target: 1, count: (e) => (won(e) && e.botId === 'veteran' ? 1 : 0) },
  { id: 'beat_player', tier: 1, title: 'Beat another player', target: 1, count: (e) => (won(e) && e.botId === null ? 1 : 0) },
  { id: 'strong_win', tier: 1, title: 'Win with at least 4,000 LP left', target: 1, count: (e) => (won(e) && e.myLp >= 4000 ? 1 : 0) },
  // Hard
  { id: 'win_3', tier: 2, title: 'Win 3 matches', target: 3, count: (e) => (won(e) ? 1 : 0) },
  { id: 'beat_champion', tier: 2, title: 'Beat Champion Bot', target: 1, count: (e) => (won(e) && e.botId === 'champion' ? 1 : 0) },
  { id: 'quick_win', tier: 2, title: 'Win in 3 rounds or fewer', target: 1, count: (e) => (won(e) && e.rounds <= 3 ? 1 : 0) },
  { id: 'flawless', tier: 2, title: 'Win without losing any LP', target: 1, count: (e) => (won(e) && e.myLp >= PVP_START_LP ? 1 : 0) },
  { id: 'upset', tier: 2, title: 'Beat an opponent rated higher than you', target: 1, count: (e) => (won(e) && e.opponentRating > e.myRatingBefore ? 1 : 0) },
];

/** Shards for collecting one quest, by tier. */
export const QUEST_REWARD_SHARDS = [20, 35, 50] as const;
/** Finishing and collecting all three quests of a day gives one free reward pack. */
export const QUEST_BONUS_PACKS = 1;

export const questById = (id: string) => QUESTS.find((q) => q.id === id);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The three quests of a UTC day (YYYY-MM-DD). The same for every player, no manual work needed. */
export function questsForDay(day: string): QuestDef[] {
  return ([0, 1, 2] as const).map((tier) => {
    const pool = QUESTS.filter((q) => q.tier === tier);
    return pool[hash(`${day}:${tier}`) % pool.length];
  });
}

export function utcDay(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function secondsUntilReset(d = new Date()): number {
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return Math.max(0, Math.floor((next - d.getTime()) / 1000));
}
