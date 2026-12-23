import { sql } from '@/lib/db';
import { ACHIEVEMENTS, achievementById, type IconKey, type Metric, type Tier } from '@/data/achievements';
import { CARDS_DATABASE } from '@/data/cards';
import { GAUNTLET_MAX_WINS } from '@/data/gauntlet';
import { PVP_START_LP } from '@/types/pvp';
import type { QuestMatchEvent } from '@/data/quests';
import { CHAPTERS, FINAL_CHAPTER, LEVEL_ORDER } from '@/data/story';

const CARD_INFO = new Map(CARDS_DATABASE.map((c) => [c.id, c]));
const ELEMENTS = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'] as const;

async function ensureStats(wallet: string) {
  await sql`INSERT INTO player_stats (wallet_address) VALUES (${wallet}) ON CONFLICT (wallet_address) DO NOTHING`;
}

/** Called after a ranked match ends normally. Keeps the counters that cannot be worked out later. */
export async function onMatchForAchievements(wallet: string, e: QuestMatchEvent) {
  await ensureStats(wallet);
  const win = e.result === 'win';
  await sql`
    UPDATE player_stats SET
      cur_streak    = ${win ? 1 : 0}::int * (cur_streak + 1),
      best_streak   = GREATEST(best_streak, CASE WHEN ${win} THEN cur_streak + 1 ELSE 0 END),
      flawless_wins = flawless_wins + ${win && e.myLp >= PVP_START_LP ? 1 : 0},
      quick_wins    = quick_wins + ${win && e.rounds <= 3 ? 1 : 0},
      champion_wins = champion_wins + ${win && e.botId === 'champion' ? 1 : 0},
      upset_wins    = upset_wins + ${win && e.opponentRating > e.myRatingBefore ? 1 : 0},
      player_wins   = player_wins + ${win && e.botId === null ? 1 : 0},
      rookie_wins   = rookie_wins + ${win && e.botId === 'rookie' ? 1 : 0},
      veteran_wins  = veteran_wins + ${win && e.botId === 'veteran' ? 1 : 0},
      clutch_wins   = clutch_wins + ${win && e.myLp > 0 && e.myLp <= 2000 ? 1 : 0},
      peak_rating   = GREATEST(peak_rating, COALESCE((SELECT rating FROM players WHERE wallet_address = ${wallet}), 1000))
    WHERE wallet_address = ${wallet}`;
}

/** Adds to a plain counter (packs opened, cards crafted). Never blocks the action that triggered it. */
export async function bumpCounter(wallet: string, counter: 'packs_opened' | 'crafts' | 'legendary_crafts', n = 1) {
  await ensureStats(wallet);
  if (counter === 'packs_opened') await sql`UPDATE player_stats SET packs_opened = packs_opened + ${n} WHERE wallet_address = ${wallet}`;
  else if (counter === 'legendary_crafts') await sql`UPDATE player_stats SET legendary_crafts = legendary_crafts + ${n} WHERE wallet_address = ${wallet}`;
  else await sql`UPDATE player_stats SET crafts = crafts + ${n} WHERE wallet_address = ${wallet}`;
}

/** Story and faction numbers. Each part is safe on its own: a missing table just counts as zero. */
async function readStoryMetrics(wallet: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {
    storyLevels: 0, storyStars: 0, storyThree: 0, storyChapters: 0, endingChosen: 0, endingsSeen: 0,
    end_restore: 0, end_broken: 0, end_free: 0, faction: 0,
  };
  for (const c of CHAPTERS) out[`ch_${c.id}`] = 0;
  try {
    const known = new Set(LEVEL_ORDER.map((l) => l.id));
    const rows = await sql`SELECT level_id, stars FROM story_progress WHERE wallet_address = ${wallet}`;
    for (const r of rows) {
      if (!known.has(String(r.level_id))) continue;
      const stars = Number(r.stars);
      if (stars > 0) out.storyLevels++;
      out.storyStars += Math.min(3, stars);
      if (stars >= 3) out.storyThree++;
    }
    const ch = await sql`SELECT chapter_id FROM story_chapters WHERE wallet_address = ${wallet}`;
    for (const r of ch) {
      const key = `ch_${String(r.chapter_id)}`;
      if (key in out) {
        out[key] = 1;
        out.storyChapters++;
      }
    }
  } catch {
    /* Story tables not created yet */
  }
  try {
    const ids = new Set((FINAL_CHAPTER?.endings ?? []).map((e) => e.id));
    const seen = await sql`SELECT ending FROM story_ending_seen WHERE wallet_address = ${wallet}`;
    for (const r of seen) {
      const id = String(r.ending);
      if (!ids.has(id)) continue;
      out.endingsSeen++;
      out.endingChosen = 1;
      if (`end_${id}` in out) out[`end_${id}`] = 1;
    }
  } catch {
    /* ending table not created yet */
  }
  try {
    const f = await sql`SELECT faction FROM players WHERE wallet_address = ${wallet}`;
    out.faction = f[0]?.faction ? 1 : 0;
  } catch {
    /* faction column not created yet */
  }
  return out;
}

async function readMetrics(wallet: string): Promise<Record<Metric, number>> {
  const [pl, st, gr, cards, dk, qc, qb, story] = await Promise.all([
    sql`SELECT wins, losses, draws, defense_wins, rating, username FROM players WHERE wallet_address = ${wallet}`,
    sql`SELECT * FROM player_stats WHERE wallet_address = ${wallet}`,
    sql`SELECT count(*) FILTER (WHERE wins >= ${GAUNTLET_MAX_WINS})::int AS clears,
               count(*) FILTER (WHERE wins >= ${GAUNTLET_MAX_WINS} AND losses = 0)::int AS perfect,
               COALESCE(sum(wins), 0)::int AS total
        FROM gauntlet_runs WHERE wallet_address = ${wallet} AND status = 'over'`,
    sql`SELECT card_id, quantity, foil FROM player_cards WHERE wallet_address = ${wallet} AND quantity > 0`,
    sql`SELECT count(*)::int AS n FROM decks WHERE wallet_address = ${wallet}`,
    sql`SELECT count(*)::int AS n FROM daily_quests WHERE wallet_address = ${wallet} AND claimed`,
    sql`SELECT count(*)::int AS n FROM quest_bonus WHERE wallet_address = ${wallet}`,
    readStoryMetrics(wallet),
  ]);
  const p = pl[0] ?? {};
  const s = st[0] ?? {};
  const g = gr[0] ?? {};
  const perElement: Record<string, number> = Object.fromEntries(ELEMENTS.map((x) => [x, 0]));
  let owned = 0, epic = 0, legendary = 0, foils = 0, foilLegendary = 0, playsets = 0;
  for (const r of cards) {
    const info = CARD_INFO.get(String(r.card_id));
    if (!info) continue;
    owned++;
    perElement[info.element] = (perElement[info.element] ?? 0) + 1;
    if (info.rarity === 'EPIC') epic++;
    if (info.rarity === 'LEGENDARY') legendary++;
    if (Number(r.quantity) >= 2) playsets++;
    if (r.foil) {
      foils++;
      if (info.rarity === 'LEGENDARY') foilLegendary++;
    }
  }
  const wins = Number(p.wins ?? 0);
  const losses = Number(p.losses ?? 0);
  const draws = Number(p.draws ?? 0);
  return {
    ...story,
    wins,
    played: wins + losses + draws,
    losses,
    draws,
    bestStreak: Number(s.best_streak ?? 0),
    flawless: Number(s.flawless_wins ?? 0),
    quick: Number(s.quick_wins ?? 0),
    clutch: Number(s.clutch_wins ?? 0),
    upset: Number(s.upset_wins ?? 0),
    rookie: Number(s.rookie_wins ?? 0),
    veteran: Number(s.veteran_wins ?? 0),
    champion: Number(s.champion_wins ?? 0),
    playerWins: Number(s.player_wins ?? 0),
    defenseWins: Number(p.defense_wins ?? 0),
    peakRating: Math.max(Number(s.peak_rating ?? 0), Number(p.rating ?? 0)),
    gauntlet: Number(g.clears ?? 0),
    gauntletPerfect: Number(g.perfect ?? 0),
    gauntletWins: Number(g.total ?? 0),
    owned,
    epic,
    legendary,
    playsets,
    elements: Math.min(...ELEMENTS.map((x) => perElement[x])),
    packs: Number(s.packs_opened ?? 0),
    crafts: Number(s.crafts ?? 0),
    craftLegendary: Number(s.legendary_crafts ?? 0),
    foils,
    foilLegendary,
    questsClaimed: Number(qc[0]?.n ?? 0),
    bonusDays: Number(qb[0]?.n ?? 0),
    decks: Number(dk[0]?.n ?? 0),
    named: p.username ? 1 : 0,
    el_FIRE: perElement.FIRE,
    el_WATER: perElement.WATER,
    el_EARTH: perElement.EARTH,
    el_WIND: perElement.WIND,
    el_LIGHT: perElement.LIGHT,
    el_DARK: perElement.DARK,
  } as Record<Metric, number>;
}

export interface AchievementView {
  id: string;
  group: string;
  title: string;
  description: string;
  tier: Tier;
  icon: IconKey;
  secret: boolean;
  target: number;
  progress: number;
  reward: { shards: number; packs: number };
  done: boolean;
  claimed: boolean;
}

export interface AchievementsState {
  achievements: AchievementView[];
  claimable: number;
  /** Shards and free packs already collected, and what is still waiting. */
  earned: { shards: number; packs: number };
  waiting: { shards: number; packs: number };
}

export async function readAchievements(wallet: string): Promise<AchievementsState> {
  const [metrics, claimedRows] = await Promise.all([
    readMetrics(wallet),
    sql`SELECT achievement_id FROM player_achievements WHERE wallet_address = ${wallet}`,
  ]);
  const claimed = new Set(claimedRows.map((r) => String(r.achievement_id)));
  const earned = { shards: 0, packs: 0 };
  const waiting = { shards: 0, packs: 0 };
  const achievements = ACHIEVEMENTS.map((a) => {
    const progress = Math.min(metrics[a.metric], a.target);
    const done = progress >= a.target;
    const isClaimed = claimed.has(a.id);
    const reward = { shards: a.reward.shards, packs: a.reward.packs ?? 0 };
    const bucket = isClaimed ? earned : done ? waiting : null;
    if (bucket) {
      bucket.shards += reward.shards;
      bucket.packs += reward.packs;
    }
    // Secret goals stay hidden until finished, so players find them by playing.
    const hidden = a.secret === true && !done && !isClaimed;
    return {
      id: a.id,
      group: a.group,
      title: hidden ? '???' : a.title,
      description: hidden ? 'A secret achievement. Keep playing to find it.' : a.description,
      tier: a.tier,
      icon: hidden ? ('target' as IconKey) : a.icon,
      secret: hidden,
      target: hidden ? 1 : a.target,
      progress: hidden ? 0 : progress,
      reward,
      done,
      claimed: isClaimed,
    };
  });
  return { achievements, claimable: achievements.filter((a) => a.done && !a.claimed).length, earned, waiting };
}

/** Collects every finished achievement, one by one (each one is still a single atomic statement). */
export async function claimAllAchievements(wallet: string): Promise<number> {
  const metrics = await readMetrics(wallet);
  let n = 0;
  for (const a of ACHIEVEMENTS) {
    if (metrics[a.metric] < a.target) continue;
    if (await payAchievement(wallet, a.id)) n++;
  }
  return n;
}

async function payAchievement(wallet: string, id: string): Promise<boolean> {
  const def = achievementById(id);
  if (!def) return false;
  const r = await sql`
    WITH c AS (
      INSERT INTO player_achievements (wallet_address, achievement_id) VALUES (${wallet}, ${def.id})
      ON CONFLICT DO NOTHING RETURNING 1
    )
    UPDATE players SET shards = shards + ${def.reward.shards}, free_packs = free_packs + ${def.reward.packs ?? 0}
    WHERE wallet_address = ${wallet} AND EXISTS (SELECT 1 FROM c)
    RETURNING shards`;
  return r.length > 0;
}

/** Collects one finished achievement. One statement, so a double click can never pay twice. */
export async function claimAchievement(wallet: string, id: string): Promise<boolean> {
  const def = achievementById(id);
  if (!def) return false;
  const metrics = await readMetrics(wallet);
  if (metrics[def.metric] < def.target) return false;
  return payAchievement(wallet, id);
}
