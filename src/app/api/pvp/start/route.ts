import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { MAX_COPIES_PER_DECK } from '@/data/cards';
import { getBot, botDeckIds } from '@/data/bots';
import { PVP_HAND_SIZE, PVP_START_LP } from '@/types/pvp';
import {
  PVP_DAILY_LIMIT,
  PVP_PER_OPPONENT_DAILY_LIMIT,
  cardById,
  finishMatch,
  loadActiveMatch,
  shuffle,
  toClientState,
  type MatchRow,
  type PvpServerState,
} from '@/lib/pvp';

const DECK_SIZE = 20;

function validDeck(ids: unknown): ids is string[] {
  if (!Array.isArray(ids) || ids.length !== DECK_SIZE) return false;
  const count = new Map<string, number>();
  for (const id of ids) {
    if (typeof id !== 'string' || !cardById(id)) return false;
    const n = (count.get(id) ?? 0) + 1;
    if (n > MAX_COPIES_PER_DECK) return false;
    count.set(id, n);
  }
  return true;
}

export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { defender?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const defender = body.defender?.trim();
  if (!defender || defender === wallet) {
    return NextResponse.json({ error: 'Pick another player to challenge.' }, { status: 400 });
  }

  const mine = await sql`SELECT card_ids, name FROM decks WHERE wallet_address = ${wallet} AND is_active LIMIT 1`;
  if (mine.length === 0 || !validDeck(mine[0].card_ids)) {
    return NextResponse.json({ error: 'You need a valid active deck of 20 cards.' }, { status: 400 });
  }

  let theirDeck: string[];
  let theirName: string;
  let theirRating: number;
  const bot = getBot(defender);
  if (bot) {
    const ids = botDeckIds(bot);
    if (!ids) return NextResponse.json({ error: 'That bot is not available right now.' }, { status: 400 });
    theirDeck = ids;
    theirName = bot.deckName;
    theirRating = bot.rating;
  } else {
    const theirs = await sql`
      SELECT d.card_ids, d.name, p.rating
      FROM decks d JOIN players p ON p.wallet_address = d.wallet_address
      WHERE d.wallet_address = ${defender} AND d.is_active LIMIT 1`;
    if (theirs.length === 0 || !validDeck(theirs[0].card_ids)) {
      return NextResponse.json({ error: 'That player has no valid active deck.' }, { status: 400 });
    }
    theirDeck = theirs[0].card_ids as string[];
    theirName = theirs[0].name as string;
    theirRating = Number(theirs[0].rating);
  }

  // Abandoning a running match counts as a loss, so it cannot be used to re-roll a bad start.
  const old = await loadActiveMatch(wallet);
  if (old) await finishMatch(old, 'loss', old.state);

  const day = await sql`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE defender = ${defender})::int AS vs
    FROM pvp_matches
    WHERE attacker = ${wallet} AND created_at > now() - interval '24 hours'`;
  if (Number(day[0].total) >= PVP_DAILY_LIMIT) {
    return NextResponse.json({ error: `Daily limit of ${PVP_DAILY_LIMIT} ranked matches reached.` }, { status: 429 });
  }
  if (Number(day[0].vs) >= PVP_PER_OPPONENT_DAILY_LIMIT) {
    return NextResponse.json(
      { error: `You can fight the same player only ${PVP_PER_OPPONENT_DAILY_LIMIT} times per day.` },
      { status: 429 }
    );
  }

  const myDeck = shuffle(mine[0].card_ids as string[]);
  const state: PvpServerState = {
    round: 1,
    attackerLp: PVP_START_LP,
    defenderLp: PVP_START_LP,
    hand: myDeck.slice(0, PVP_HAND_SIZE),
    deck: myDeck.slice(PVP_HAND_SIZE),
    defDeck: shuffle(theirDeck),
  };

  try {
    const inserted = await sql`
      INSERT INTO pvp_matches (attacker, defender, defender_deck_name, defender_rating, state)
      VALUES (${wallet}, ${defender}, ${theirName}, ${theirRating}, ${JSON.stringify(state)}::jsonb)
      RETURNING id`;
    const match: MatchRow = {
      id: inserted[0].id as number,
      attacker: wallet,
      defender,
      defender_deck_name: theirName,
      defender_rating: theirRating,
      status: 'active',
      result: null,
      rating_delta: null,
      state,
    };
    return NextResponse.json({ match: await toClientState(match) });
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return NextResponse.json({ error: 'A match is already running. Try again.' }, { status: 409 });
    }
    throw err;
  }
}
