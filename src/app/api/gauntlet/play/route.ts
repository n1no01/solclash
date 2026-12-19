import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { resolveBattleRound, toBoardCard } from '@/lib/BattleEngine';
import type { BoardCard } from '@/types/game';
import { PVP_MAX_ROUNDS } from '@/types/pvp';
import { GAUNTLET_MAX_LOSSES, GAUNTLET_MAX_WINS } from '@/data/gauntlet';
import { cardById } from '@/lib/pvp';
import {
  drawNext,
  finishRun,
  fightToClient,
  loadRun,
  saveRun,
  summary,
  type FightState,
} from '@/lib/gauntlet';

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

  const run = await loadRun(wallet);
  if (!run || run.status !== 'battle' || !run.match || Number(run.id) !== Number(body.matchId)) {
    return NextResponse.json({ error: 'No active fight.' }, { status: 404 });
  }
  const f = run.match;

  // Placement: three lanes, every card must really be in the player's hand.
  const slots = body.slots;
  if (!Array.isArray(slots) || slots.length !== 3) {
    return NextResponse.json({ error: 'Invalid placement.' }, { status: 400 });
  }
  const remaining = [...f.hand];
  const myBoard: Board = [null, null, null];
  for (let i = 0; i < 3; i++) {
    const id = slots[i];
    if (id === null) continue;
    if (typeof id !== 'string') return NextResponse.json({ error: 'Invalid placement.' }, { status: 400 });
    const at = remaining.indexOf(id);
    const card = cardById(id);
    if (at === -1 || !card) return NextResponse.json({ error: 'That card is not in your hand.' }, { status: 400 });
    remaining.splice(at, 1);
    myBoard[i] = toBoardCard(card);
  }
  if (myBoard.every((c) => c === null) && f.hand.length > 0) {
    return NextResponse.json({ error: 'Place at least one card.' }, { status: 400 });
  }

  // The opponent plays its deck top-down into random lanes.
  const foeBoard: Board = [null, null, null];
  const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
  const foeCount = Math.min(3, f.foeDeck.length);
  for (let i = 0; i < foeCount; i++) {
    const card = cardById(f.foeDeck[i]);
    if (card) foeBoard[lanes[i]] = toBoardCard(card);
  }

  const result = resolveBattleRound(myBoard, foeBoard, f.myLp, f.foeLp);
  const myLp = Math.max(0, f.myLp + result.playerLpDelta);
  const foeLp = Math.max(0, f.foeLp + result.aiLpDelta);

  let outcome: 'win' | 'loss' | 'draw' | null = null;
  if (myLp <= 0 && foeLp <= 0) outcome = 'draw';
  else if (foeLp <= 0) outcome = 'win';
  else if (myLp <= 0) outcome = 'loss';
  else if (f.round >= PVP_MAX_ROUNDS) outcome = myLp > foeLp ? 'win' : myLp < foeLp ? 'loss' : 'draw';

  const drawn = drawNext(f, remaining);
  const next: FightState = {
    ...f,
    round: outcome ? f.round : f.round + 1,
    myLp,
    foeLp,
    hand: drawn.hand,
    deck: drawn.deck,
    foeDeck: f.foeDeck.slice(foeCount),
  };

  if (!outcome) {
    const ok = await saveRun(run, { status: 'battle', match: next });
    if (!ok) return NextResponse.json({ error: 'This round was already played.' }, { status: 409 });
    return NextResponse.json({
      steps: result.steps,
      defenderBoard: foeBoard,
      match: await fightToClient({ ...run, match: next }, next),
    });
  }

  // The fight is over. A draw counts as a loss, so it cannot be used to stall.
  const wins = run.wins + (outcome === 'win' ? 1 : 0);
  const losses = run.losses + (outcome === 'win' ? 0 : 1);
  const runOver = wins >= GAUNTLET_MAX_WINS || losses >= GAUNTLET_MAX_LOSSES;

  if (runOver) {
    const paid = await finishRun(run, wins, losses);
    if (paid === false) return NextResponse.json({ error: 'The fight was already finished.' }, { status: 409 });
    const done = { ...run, status: 'over' as const, wins, losses, reward_shards: paid.shards, reward_pack: paid.pack };
    return NextResponse.json({
      steps: result.steps,
      defenderBoard: foeBoard,
      match: await fightToClient(done, next, { finished: outcome, summaryOverride: summary(done) }),
    });
  }

  const ok = await saveRun(run, { status: 'between', wins, losses, match: null });
  if (!ok) return NextResponse.json({ error: 'The fight was already finished.' }, { status: 409 });
  const after = { ...run, status: 'between' as const, wins, losses };
  return NextResponse.json({
    steps: result.steps,
    defenderBoard: foeBoard,
    match: await fightToClient(after, next, { finished: outcome, summaryOverride: summary(after) }),
  });
}
