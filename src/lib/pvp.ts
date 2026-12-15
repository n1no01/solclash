import { sql } from '@/lib/db';
import { CARDS_DATABASE } from '@/data/cards';
import { FREE_PACK_WINS, FREE_PACKS_PER_WEEK } from '@/data/economy';
import { getBot } from '@/data/bots';
import type { CardData } from '@/types/game';
import {
  PVP_HAND_SIZE,
  type PvpClientState,
} from '@/types/pvp';

export const PVP_DAILY_LIMIT = 30;
export const PVP_PER_OPPONENT_DAILY_LIMIT = 3;
const K_FACTOR = 24;

/** Server-side match state. Lives in pvp_matches.state and is never sent to the browser as is. */
export interface PvpServerState {
  round: number;
  attackerLp: number;
  defenderLp: number;
  hand: string[];
  deck: string[];
  defDeck: string[];
}

export interface MatchRow {
  id: number | string;
  attacker: string;
  defender: string;
  defender_deck_name: string;
  defender_rating: number;
  status: 'active' | 'finished';
  result: 'win' | 'loss' | 'draw' | null;
  rating_delta: number | null;
  state: PvpServerState;
}

export function cardById(id: string): CardData | undefined {
  return CARDS_DATABASE.find((c) => c.id === id);
}

export function cardsByIds(ids: string[]): CardData[] {
  return ids.map(cardById).filter((c): c is CardData => Boolean(c));
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function drawToFull(hand: string[], deck: string[]): { hand: string[]; deck: string[] } {
  const need = Math.max(0, PVP_HAND_SIZE - hand.length);
  return { hand: [...hand, ...deck.slice(0, need)], deck: deck.slice(need) };
}

/** Elo for the attacker only. Defenders are ghosts, their rating does not move. */
export function ratingDelta(
  attackerRating: number,
  defenderRating: number,
  result: 'win' | 'loss' | 'draw'
): number {
  const expected = 1 / (1 + Math.pow(10, (defenderRating - attackerRating) / 400));
  const score = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  return Math.round(K_FACTOR * (score - expected));
}

export const shortWallet = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`;

/** Display name of a player: the username if there is one, otherwise the shortened wallet. */
export async function displayNames(wallets: string[]): Promise<Record<string, string>> {
  const real = wallets.filter((w) => !getBot(w));
  const rows = real.length
    ? await sql`SELECT wallet_address, username FROM players WHERE wallet_address = ANY(${real})`
    : [];
  const byWallet = new Map(rows.map((r) => [r.wallet_address as string, r.username as string | null]));
  return Object.fromEntries(wallets.map((w) => [w, byWallet.get(w) ?? shortWallet(w)]));
}

export async function toClientState(
  m: MatchRow,
  extra?: { newRating?: number; freePackEarned?: boolean }
): Promise<PvpClientState> {
  const bot = getBot(m.defender);
  const names = await displayNames([m.attacker, m.defender]);
  return {
    meName: names[m.attacker],
    matchId: Number(m.id),
    round: m.state.round,
    attackerLp: m.state.attackerLp,
    defenderLp: m.state.defenderLp,
    hand: cardsByIds(m.state.hand),
    deckCount: m.state.deck.length,
    defender: {
      wallet: m.defender,
      name: bot ? bot.name : names[m.defender],
      bot: Boolean(bot),
      deckName: m.defender_deck_name,
      rating: m.defender_rating,
    },
    status: m.status,
    result: m.result ?? undefined,
    ratingDelta: m.rating_delta ?? undefined,
    newRating: extra?.newRating,
    freePackEarned: extra?.freePackEarned,
  };
}

/**
 * Closes a match and applies the rating change in one atomic batch.
 * Returns the attacker's new rating and the delta. Does nothing if the match is no longer active.
 */
export async function finishMatch(
  m: MatchRow,
  result: 'win' | 'loss' | 'draw',
  state: PvpServerState
): Promise<{ delta: number; newRating: number; freePack: boolean } | null> {
  const me = await sql`SELECT rating FROM players WHERE wallet_address = ${m.attacker}`;
  const before = Number(me[0]?.rating ?? 1000);
  const delta = ratingDelta(before, m.defender_rating, result);

  const winCol = result === 'win' ? 1 : 0;
  const lossCol = result === 'loss' ? 1 : 0;
  const drawCol = result === 'draw' ? 1 : 0;

  // One atomic statement: the match is closed, both players are updated and a free pack is
  // granted together, or (if a parallel request already finished it) nothing happens.
  // Free pack: every FREE_PACK_WINS ranked wins, at most FREE_PACKS_PER_WEEK per week (UTC, Monday start).
  const out = await sql`
    WITH done AS (
      UPDATE pvp_matches
      SET status = 'finished', result = ${result}, rating_delta = ${delta},
          state = ${JSON.stringify(state)}::jsonb, finished_at = now()
      WHERE id = ${m.id} AND status = 'active'
      RETURNING attacker, defender
    ), cur AS (
      SELECT wallet_address, win_progress,
             CASE WHEN free_week < date_trunc('week', now()) THEN 0 ELSE free_week_count END AS wk
      FROM players WHERE wallet_address IN (SELECT attacker FROM done)
    ), calc AS (
      SELECT wallet_address, wk,
             CASE WHEN ${winCol} = 1 AND win_progress + 1 >= ${FREE_PACK_WINS} AND wk < ${FREE_PACKS_PER_WEEK}
                  THEN 1 ELSE 0 END AS gp,
             LEAST(win_progress + ${winCol}, ${FREE_PACK_WINS}) AS prog
      FROM cur
    ), atk AS (
      UPDATE players p
      SET rating = GREATEST(0, p.rating + ${delta}),
          wins = p.wins + ${winCol}, losses = p.losses + ${lossCol}, draws = p.draws + ${drawCol},
          free_packs = p.free_packs + calc.gp,
          free_week = date_trunc('week', now()),
          free_week_count = calc.wk + calc.gp,
          win_progress = CASE WHEN calc.gp = 1 THEN 0 ELSE calc.prog END
      FROM calc
      WHERE p.wallet_address = calc.wallet_address
      RETURNING p.rating, calc.gp
    ), def AS (
      UPDATE players
      SET defense_wins = defense_wins + ${lossCol}, defense_losses = defense_losses + ${winCol}
      WHERE wallet_address IN (SELECT defender FROM done)
      RETURNING 1
    )
    SELECT (SELECT count(*) FROM done)::int AS n,
           (SELECT rating FROM atk) AS rating,
           (SELECT gp FROM atk)::int AS gp`;
  if (Number(out[0]?.n ?? 0) === 0) return null;
  return {
    delta,
    newRating: Number(out[0]?.rating ?? Math.max(0, before + delta)),
    freePack: Number(out[0]?.gp ?? 0) === 1,
  };
}

export async function loadActiveMatch(wallet: string): Promise<MatchRow | null> {
  const rows = await sql`
    SELECT id, attacker, defender, defender_deck_name, defender_rating, status, result, rating_delta, state
    FROM pvp_matches WHERE attacker = ${wallet} AND status = 'active' LIMIT 1`;
  return (rows[0] as MatchRow | undefined) ?? null;
}
