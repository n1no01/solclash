import { sql } from '@/lib/db';
import { getSessionWallet } from '@/lib/auth';
import { buildFoeDeck, makeOffer } from '@/lib/draft';
import { cardsByIds, displayNames, drawToFull, shuffle } from '@/lib/pvp';
import { PVP_HAND_SIZE, PVP_START_LP, type GauntletSummary, type PvpClientState } from '@/types/pvp';
import {
  FOE_NAMES,
  GAUNTLET_DAILY_RUNS,
  GAUNTLET_DECK_SIZE,
  GAUNTLET_MAX_LOSSES,
  GAUNTLET_MAX_WINS,
  rewardFor,
} from '@/data/gauntlet';

export { getSessionWallet, makeOffer, buildFoeDeck };

export interface FightState {
  stage: number;
  round: number;
  myLp: number;
  foeLp: number;
  hand: string[];
  deck: string[];
  foeDeck: string[];
  foeName: string;
}

export interface RunRow {
  id: number | string;
  wallet_address: string;
  status: 'draft' | 'battle' | 'between' | 'over';
  picks: string[];
  offer: string[];
  wins: number;
  losses: number;
  match: FightState | null;
  rev: number;
  reward_shards: number;
  reward_pack: number;
}


export async function loadRun(wallet: string): Promise<RunRow | null> {
  const rows = await sql`
    SELECT id, wallet_address, status, picks, offer, wins, losses, match, rev, reward_shards, reward_pack
    FROM gauntlet_runs WHERE wallet_address = ${wallet} AND status <> 'over' LIMIT 1`;
  return (rows[0] as RunRow | undefined) ?? null;
}

/** Runs started in the last 24 hours. */
export async function runsToday(wallet: string): Promise<number> {
  const r = await sql`
    SELECT count(*)::int AS n FROM gauntlet_runs
    WHERE wallet_address = ${wallet} AND created_at > now() - interval '24 hours'`;
  return Number(r[0]?.n ?? 0);
}

export async function bestWins(wallet: string): Promise<number> {
  const r = await sql`SELECT COALESCE(max(wins), 0)::int AS n FROM gauntlet_runs WHERE wallet_address = ${wallet}`;
  return Number(r[0]?.n ?? 0);
}

export function newFight(picks: string[], stage: number): FightState {
  const mine = shuffle(picks);
  return {
    stage,
    round: 1,
    myLp: PVP_START_LP,
    foeLp: PVP_START_LP,
    hand: mine.slice(0, PVP_HAND_SIZE),
    deck: mine.slice(PVP_HAND_SIZE),
    foeDeck: shuffle(buildFoeDeck(stage)),
    foeName: FOE_NAMES[Math.min(stage, FOE_NAMES.length) - 1] ?? 'Challenger',
  };
}

/** After a fight the player draws back up to a full hand. */
export function drawNext(f: FightState, remainingHand: string[]): Pick<FightState, 'hand' | 'deck'> {
  return drawToFull(remainingHand, f.deck);
}

/* ---------- client views ---------- */

export const stageOf = (r: Pick<RunRow, 'wins'>) => Math.min(r.wins + 1, GAUNTLET_MAX_WINS);

export function summary(r: Pick<RunRow, 'status' | 'wins' | 'losses' | 'reward_shards' | 'reward_pack'>): GauntletSummary {
  return {
    wins: r.wins,
    losses: r.losses,
    maxWins: GAUNTLET_MAX_WINS,
    maxLosses: GAUNTLET_MAX_LOSSES,
    stage: stageOf(r),
    over: r.status === 'over',
    shards: r.reward_shards,
    pack: r.reward_pack,
  };
}

export async function fightToClient(
  r: RunRow,
  f: FightState,
  extra?: { finished?: 'win' | 'loss' | 'draw'; summaryOverride?: GauntletSummary }
): Promise<PvpClientState> {
  const names = await displayNames([r.wallet_address]);
  return {
    meName: names[r.wallet_address],
    matchId: Number(r.id),
    round: f.round,
    attackerLp: f.myLp,
    defenderLp: f.foeLp,
    hand: cardsByIds(f.hand),
    deckCount: f.deck.length,
    defender: {
      wallet: `gauntlet:${f.stage}`,
      name: f.foeName,
      bot: true,
      deckName: `Fight ${r.wins + r.losses + (extra?.finished ? 0 : 1)} · stage ${f.stage}/${GAUNTLET_MAX_WINS}`,
      rating: 0,
    },
    status: extra?.finished ? 'finished' : 'active',
    result: extra?.finished,
    gauntlet: extra?.summaryOverride ?? summary(r),
  };
}

export async function runToClient(r: RunRow) {
  return {
    id: Number(r.id),
    status: r.status,
    picks: r.picks,
    offer: cardsByIds(r.offer),
    ...summary(r),
    deckSize: GAUNTLET_DECK_SIZE,
  };
}

export async function stateResponse(wallet: string) {
  const run = await loadRun(wallet);
  const used = await runsToday(wallet);
  const best = await bestWins(wallet);
  return {
    run: run ? await runToClient(run) : null,
    match: run?.status === 'battle' && run.match ? await fightToClient(run, run.match) : null,
    today: { used, limit: GAUNTLET_DAILY_RUNS },
    best,
  };
}

/* ---------- writes (all guarded by the revision number) ---------- */

/** Ends a run and pays the reward in one atomic statement. Returns false when someone else changed the run first. */
export async function finishRun(r: RunRow, wins: number, losses: number): Promise<{ shards: number; pack: number } | false> {
  const { shards, pack } = rewardFor(wins);
  const out = await sql`
    WITH done AS (
      UPDATE gauntlet_runs
      SET status = 'over', wins = ${wins}, losses = ${losses}, match = NULL, offer = '[]'::jsonb,
          reward_shards = ${shards}, reward_pack = ${pack}, finished_at = now(), rev = rev + 1
      WHERE id = ${r.id} AND rev = ${r.rev} AND status <> 'over'
      RETURNING wallet_address
    ), pay AS (
      UPDATE players SET shards = shards + ${shards}, free_packs = free_packs + ${pack}
      WHERE wallet_address IN (SELECT wallet_address FROM done)
      RETURNING 1
    )
    SELECT (SELECT count(*) FROM done)::int AS n`;
  return Number(out[0]?.n ?? 0) === 1 ? { shards, pack } : false;
}

export async function saveRun(
  r: RunRow,
  patch: { status: RunRow['status']; picks?: string[]; offer?: string[]; wins?: number; losses?: number; match: FightState | null }
): Promise<boolean> {
  const upd = await sql`
    UPDATE gauntlet_runs
    SET status = ${patch.status},
        picks = ${JSON.stringify(patch.picks ?? r.picks)}::jsonb,
        offer = ${JSON.stringify(patch.offer ?? r.offer)}::jsonb,
        wins = ${patch.wins ?? r.wins},
        losses = ${patch.losses ?? r.losses},
        match = ${patch.match ? JSON.stringify(patch.match) : null}::jsonb,
        rev = rev + 1
    WHERE id = ${r.id} AND rev = ${r.rev} AND status <> 'over'
    RETURNING id`;
  return upd.length === 1;
}
