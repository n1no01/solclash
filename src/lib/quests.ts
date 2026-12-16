import { sql } from '@/lib/db';
import {
  QUEST_BONUS_PACKS,
  QUEST_REWARD_SHARDS,
  questById,
  questsForDay,
  secondsUntilReset,
  utcDay,
  type QuestMatchEvent,
} from '@/data/quests';

/** Creates today's three quest rows for the player if they do not exist yet. */
export async function ensureToday(wallet: string, day = utcDay()) {
  const q = questsForDay(day);
  await sql`
    INSERT INTO daily_quests (wallet_address, day, slot, quest_id)
    SELECT ${wallet}, ${day}::date, t.slot, t.qid
    FROM unnest(${[0, 1, 2]}::int[], ${q.map((x) => x.id)}::text[]) AS t(slot, qid)
    ON CONFLICT (wallet_address, day, slot) DO NOTHING`;
}

/** Called after a ranked match ends normally. Adds progress to today's quests. */
export async function onMatchForQuests(wallet: string, e: QuestMatchEvent, day = utcDay()) {
  await ensureToday(wallet, day);
  const rows = await sql`SELECT slot, quest_id FROM daily_quests WHERE wallet_address = ${wallet} AND day = ${day}::date`;
  const ids: string[] = [];
  const adds: number[] = [];
  const targets: number[] = [];
  for (const r of rows) {
    const def = questById(r.quest_id as string);
    if (!def) continue;
    const add = def.count(e);
    if (add <= 0) continue;
    ids.push(def.id);
    adds.push(add);
    targets.push(def.target);
  }
  if (ids.length === 0) return;
  await sql`
    UPDATE daily_quests dq
    SET progress = LEAST(t.target, dq.progress + t.add)
    FROM unnest(${ids}::text[], ${adds}::int[], ${targets}::int[]) AS t(qid, add, target)
    WHERE dq.wallet_address = ${wallet} AND dq.day = ${day}::date AND dq.quest_id = t.qid AND NOT dq.claimed`;
}

export async function readQuests(wallet: string, day = utcDay()) {
  await ensureToday(wallet, day);
  const rows = await sql`
    SELECT slot, quest_id, progress, claimed FROM daily_quests
    WHERE wallet_address = ${wallet} AND day = ${day}::date ORDER BY slot`;
  const bonus = await sql`SELECT 1 FROM quest_bonus WHERE wallet_address = ${wallet} AND day = ${day}::date`;
  const quests = rows.flatMap((r) => {
    const def = questById(r.quest_id as string);
    if (!def) return [];
    const progress = Math.min(Number(r.progress), def.target);
    return [
      {
        slot: Number(r.slot),
        id: def.id,
        title: def.title,
        target: def.target,
        progress,
        reward: QUEST_REWARD_SHARDS[def.tier],
        done: progress >= def.target,
        claimed: Boolean(r.claimed),
      },
    ];
  });
  const allClaimed = quests.length === 3 && quests.every((q) => q.claimed);
  return {
    quests,
    bonus: { packs: QUEST_BONUS_PACKS, claimable: allClaimed && bonus.length === 0, claimed: bonus.length > 0 },
    resetsInSeconds: secondsUntilReset(),
  };
}

/** Collects one finished quest. One statement, so a double click can never pay twice. */
export async function claimQuest(wallet: string, slot: number, day = utcDay()): Promise<boolean> {
  const cur = await sql`SELECT quest_id FROM daily_quests WHERE wallet_address = ${wallet} AND day = ${day}::date AND slot = ${slot}`;
  const def = cur[0] ? questById(cur[0].quest_id as string) : undefined;
  if (!def) return false;
  const reward = QUEST_REWARD_SHARDS[def.tier];
  const r = await sql`
    WITH c AS (
      UPDATE daily_quests SET claimed = true
      WHERE wallet_address = ${wallet} AND day = ${day}::date AND slot = ${slot} AND progress >= ${def.target} AND NOT claimed
      RETURNING 1
    )
    UPDATE players SET shards = shards + ${reward}
    WHERE wallet_address = ${wallet} AND EXISTS (SELECT 1 FROM c)
    RETURNING shards`;
  return r.length > 0;
}

/** Collects the bonus free pack once all three quests of the day are collected. */
export async function claimBonus(wallet: string, day = utcDay()): Promise<boolean> {
  const r = await sql`
    WITH b AS (
      INSERT INTO quest_bonus (wallet_address, day)
      SELECT ${wallet}, ${day}::date
      WHERE (SELECT count(*) FROM daily_quests WHERE wallet_address = ${wallet} AND day = ${day}::date AND claimed) = 3
      ON CONFLICT DO NOTHING
      RETURNING 1
    )
    UPDATE players SET free_packs = free_packs + ${QUEST_BONUS_PACKS}
    WHERE wallet_address = ${wallet} AND EXISTS (SELECT 1 FROM b)
    RETURNING free_packs`;
  return r.length > 0;
}
