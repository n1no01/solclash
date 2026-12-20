import { NextRequest, NextResponse } from 'next/server';
import { onRankedMatchFinished } from '@/lib/referral';
import { onMatchForQuests } from '@/lib/quests';
import { onMatchForAchievements } from '@/lib/achievements';
import { getBot } from '@/data/bots';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { resolveBattleRound, toBoardCard } from '@/lib/BattleEngine';
import type { BoardCard } from '@/types/game';
import { PVP_MAX_ROUNDS } from '@/types/pvp';
import {
  cardById,
  drawToFull,
  finishMatch,
  loadActiveMatch,
  toClientState,
  type PvpServerState,
} from '@/lib/pvp';

type Board = (BoardCard | null)[];

export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { matchId?: number; slots?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const match = await loadActiveMatch(wallet);
  if (!match || Number(match.id) !== Number(body.matchId)) {
    return NextResponse.json({ error: 'No active match.' }, { status: 404 });
  }
  const st = match.state;

  // Validate the placement: three lanes, every card must really be in the player's hand.
  const slots = body.slots;
  if (!Array.isArray(slots) || slots.length !== 3) {
    return NextResponse.json({ error: 'Invalid placement.' }, { status: 400 });
  }
  const remaining = [...st.hand];
  const attackerBoard: Board = [null, null, null];
  for (let i = 0; i < 3; i++) {
    const id = slots[i];
    if (id === null) continue;
    if (typeof id !== 'string') {
      return NextResponse.json({ error: 'Invalid placement.' }, { status: 400 });
    }
    const at = remaining.indexOf(id);
    const card = cardById(id);
    if (at === -1 || !card) {
      return NextResponse.json({ error: 'That card is not in your hand.' }, { status: 400 });
    }
    remaining.splice(at, 1);
    attackerBoard[i] = toBoardCard(card);
  }
  const placed = attackerBoard.filter(Boolean).length;
  if (placed === 0 && st.hand.length > 0) {
    return NextResponse.json({ error: 'Place at least one card.' }, { status: 400 });
  }

  // The defender's deck is played top-down into random lanes (same policy as the AI opponent).
  const defenderBoard: Board = [null, null, null];
  const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
  const defCount = Math.min(3, st.defDeck.length);
  for (let i = 0; i < defCount; i++) {
    const card = cardById(st.defDeck[i]);
    if (card) defenderBoard[lanes[i]] = toBoardCard(card);
  }

  const result = resolveBattleRound(attackerBoard, defenderBoard, st.attackerLp, st.defenderLp);
  const attackerLp = Math.max(0, st.attackerLp + result.playerLpDelta);
  const defenderLp = Math.max(0, st.defenderLp + result.aiLpDelta);

  let outcome: 'win' | 'loss' | 'draw' | null = null;
  if (attackerLp <= 0 && defenderLp <= 0) outcome = 'draw';
  else if (defenderLp <= 0) outcome = 'win';
  else if (attackerLp <= 0) outcome = 'loss';
  else if (st.round >= PVP_MAX_ROUNDS) {
    outcome = attackerLp > defenderLp ? 'win' : attackerLp < defenderLp ? 'loss' : 'draw';
  }

  const drawn = drawToFull(remaining, st.deck);
  const next: PvpServerState = {
    round: outcome ? st.round : st.round + 1,
    attackerLp,
    defenderLp,
    hand: drawn.hand,
    deck: drawn.deck,
    defDeck: st.defDeck.slice(defCount),
  };

  if (outcome) {
    const fin = await finishMatch(match, outcome, next);
    if (!fin) return NextResponse.json({ error: 'The match was already finished.' }, { status: 409 });
    // Counts toward the invite reward of whoever invited this player (never blocks the result).
    try {
      await onRankedMatchFinished(match.attacker);
    } catch (err) {
      console.error('referral hook failed', err);
    }
    // Daily quest progress (never blocks the result).
    try {
      await onMatchForQuests(match.attacker, {
        result: outcome,
        botId: getBot(match.defender)?.id ?? null,
        rounds: st.round,
        myLp: attackerLp,
        myRatingBefore: fin.newRating - fin.delta,
        opponentRating: Number(match.defender_rating),
      });
    } catch (err) {
      console.error('quest hook failed', err);
    }
    // Achievement counters (never block the result).
    try {
      await onMatchForAchievements(match.attacker, {
        result: outcome,
        botId: getBot(match.defender)?.id ?? null,
        rounds: st.round,
        myLp: attackerLp,
        myRatingBefore: fin.newRating - fin.delta,
        opponentRating: Number(match.defender_rating),
      });
    } catch (err) {
      console.error('achievement hook failed', err);
    }
    return NextResponse.json({
      steps: result.steps,
      defenderBoard,
      match: await toClientState(
        { ...match, state: next, status: 'finished', result: outcome, rating_delta: fin.delta },
        { newRating: fin.newRating, freePackEarned: fin.freePack }
      ),
    });
  }

  // Optimistic lock on the round number: a double submit cannot resolve the same round twice.
  const upd = await sql`
    UPDATE pvp_matches SET state = ${JSON.stringify(next)}::jsonb
    WHERE id = ${match.id} AND status = 'active' AND (state->>'round')::int = ${st.round}
    RETURNING id`;
  if (upd.length === 0) {
    return NextResponse.json({ error: 'This round was already played.' }, { status: 409 });
  }

  return NextResponse.json({
    steps: result.steps,
    defenderBoard,
    match: await toClientState({ ...match, state: next }),
  });
}
