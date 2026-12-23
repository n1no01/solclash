import { sql } from '@/lib/db';
import { MAX_COPIES_PER_DECK } from '@/data/cards';
import { CHAPTERS, levelById, previousLevelId, STORY_START_LP, type StoryLevel } from '@/data/story';
import { cardById, cardsByIds, displayNames, drawToFull, shuffle } from '@/lib/pvp';
import { PVP_HAND_SIZE, type PvpClientState, type StorySummary } from '@/types/pvp';

/** Server side state of one Story fight. Lives in story_fights.state. */
export interface StoryFightState {
  round: number;
  myLp: number;
  foeLp: number;
  hand: string[];
  deck: string[];
  foeDeck: string[];
}

export interface FightRow {
  id: number | string;
  wallet_address: string;
  level_id: string;
  state: StoryFightState;
  rev: number;
}

export type Progress = Record<string, { stars: number; bestRounds: number | null }>;

export const flatDeck = (deck: Record<string, number>): string[] =>
  Object.entries(deck).flatMap(([id, n]) => Array(n).fill(id) as string[]);

export function validDeck(ids: unknown): ids is string[] {
  if (!Array.isArray(ids) || ids.length !== 20) return false;
  const count = new Map<string, number>();
  for (const id of ids) {
    if (typeof id !== 'string' || !cardById(id)) return false;
    const n = (count.get(id) ?? 0) + 1;
    if (n > MAX_COPIES_PER_DECK) return false;
    count.set(id, n);
  }
  return true;
}

export async function loadFight(wallet: string): Promise<FightRow | null> {
  const rows = await sql`
    SELECT id, wallet_address, level_id, state, rev FROM story_fights WHERE wallet_address = ${wallet} LIMIT 1`;
  return (rows[0] as FightRow | undefined) ?? null;
}

export async function loadProgress(wallet: string): Promise<Progress> {
  const rows = await sql`SELECT level_id, stars, best_rounds FROM story_progress WHERE wallet_address = ${wallet}`;
  return Object.fromEntries(
    rows.map((r) => [String(r.level_id), { stars: Number(r.stars), bestRounds: r.best_rounds === null ? null : Number(r.best_rounds) }])
  );
}

/** A level is open when the one before it has been won. */
export function isUnlocked(levelId: string, progress: Progress): boolean {
  const found = levelById(levelId);
  if (!found) return false;
  const prev = previousLevelId(found.chapter, found.index);
  return prev === null || (progress[prev]?.stars ?? 0) > 0;
}

export async function loadRewardedChapters(wallet: string): Promise<string[]> {
  const rows = await sql`SELECT chapter_id FROM story_chapters WHERE wallet_address = ${wallet}`;
  return rows.map((r) => String(r.chapter_id));
}

export function newFightState(myDeck: string[], level: StoryLevel): StoryFightState {
  const mine = shuffle(myDeck);
  return {
    round: 1,
    myLp: level.rule?.myLp ?? STORY_START_LP,
    foeLp: level.rule?.foeLp ?? STORY_START_LP,
    hand: mine.slice(0, PVP_HAND_SIZE),
    deck: mine.slice(PVP_HAND_SIZE),
    foeDeck: shuffle(flatDeck(level.deck)),
  };
}

export const drawNext = (hand: string[], deck: string[]) => drawToFull(hand, deck);

export async function fightToClient(
  row: Pick<FightRow, 'id' | 'wallet_address' | 'level_id'>,
  s: StoryFightState,
  extra?: { finished?: 'win' | 'loss' | 'draw'; story?: StorySummary }
): Promise<PvpClientState> {
  const found = levelById(row.level_id);
  const names = await displayNames([row.wallet_address]);
  const level = found?.level;
  return {
    meName: names[row.wallet_address],
    matchId: Number(row.id),
    round: s.round,
    attackerLp: s.myLp,
    defenderLp: s.foeLp,
    hand: cardsByIds(s.hand),
    deckCount: s.deck.length,
    defender: {
      wallet: `story:${row.level_id}`,
      name: level?.foeName ?? 'Opponent',
      bot: true,
      deckName: found
        ? `Chapter ${found.chapter.number} · Level ${found.index + 1}${level?.rule ? ` · ${level.rule.label}` : ''}`
        : 'Story',
      rating: 0,
    },
    status: extra?.finished ? 'finished' : 'active',
    result: extra?.finished,
    story: extra?.story,
  };
}

/** The ending the player chose, or null. Safe before the story_endings table exists. */
export async function loadEnding(wallet: string): Promise<string | null> {
  try {
    const rows = await sql`SELECT ending FROM story_endings WHERE wallet_address = ${wallet} LIMIT 1`;
    return rows[0] ? String(rows[0].ending) : null;
  } catch {
    return null;
  }
}

export async function stateResponse(wallet: string) {
  const [progress, fight, rewarded, ending] = await Promise.all([
    loadProgress(wallet),
    loadFight(wallet),
    loadRewardedChapters(wallet),
    loadEnding(wallet),
  ]);
  return {
    progress,
    rewarded,
    ending,
    match: fight ? await fightToClient(fight, fight.state) : null,
    activeLevelId: fight?.level_id ?? null,
  };
}

/** All levels of a chapter won at least once? */
export function chapterDone(chapterId: string, progress: Progress): boolean {
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  return Boolean(ch) && ch!.levels.every((l) => (progress[l.id]?.stars ?? 0) > 0);
}
