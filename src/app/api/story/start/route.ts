import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { levelById } from '@/data/story';
import { fightToClient, isUnlocked, loadProgress, newFightState, validDeck } from '@/lib/story';

/** Starts a Story level with the player's active deck. Body: { levelId }. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const body = await req.json().catch(() => null);
  const levelId = typeof body?.levelId === 'string' ? body.levelId : '';
  const found = levelById(levelId);
  if (!found) return NextResponse.json({ error: 'That level does not exist.' }, { status: 404 });

  const progress = await loadProgress(wallet);
  if (!isUnlocked(levelId, progress)) {
    return NextResponse.json({ error: 'Win the level before it first.' }, { status: 403 });
  }

  const deck = await sql`SELECT card_ids FROM decks WHERE wallet_address = ${wallet} AND is_active LIMIT 1`;
  if (deck.length === 0 || !validDeck(deck[0].card_ids)) {
    return NextResponse.json({ error: 'You need a valid active deck of 20 cards.' }, { status: 400 });
  }

  const state = newFightState(deck[0].card_ids as string[], found.level);
  try {
    // A fight that was left unfinished is simply replaced. Only wins pay, so nothing can be farmed.
    await sql`DELETE FROM story_fights WHERE wallet_address = ${wallet}`;
    const rows = await sql`
      INSERT INTO story_fights (wallet_address, level_id, state)
      VALUES (${wallet}, ${levelId}, ${JSON.stringify(state)}::jsonb)
      RETURNING id`;
    const match = await fightToClient({ id: rows[0].id as number, wallet_address: wallet, level_id: levelId }, state);
    return NextResponse.json({ match });
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return NextResponse.json({ error: 'A fight is already starting. Try again.' }, { status: 409 });
    }
    throw err;
  }
}
