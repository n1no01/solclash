import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { rollFreePack } from '@/data/freePack';
import { grantCardStatements, readEconomy } from '@/lib/collection';

/** Opens one free reward pack (earned from ranked wins). Common and Rare cards only. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const before = await readEconomy(wallet);

  // Take the pack first: the conditional UPDATE guarantees a pack can be opened only once.
  const taken = await sql`
    UPDATE players SET free_packs = free_packs - 1
    WHERE wallet_address = ${wallet} AND free_packs > 0
    RETURNING free_packs`;
  if (taken.length === 0) {
    return NextResponse.json({ error: 'You have no free packs. Win ranked matches to earn them.' }, { status: 400 });
  }

  const pulledCards = rollFreePack();
  try {
    await sql.transaction(grantCardStatements(wallet, pulledCards.map((c) => c.id)));
  } catch (err) {
    // Give the pack back if the cards could not be granted.
    await sql`UPDATE players SET free_packs = free_packs + 1 WHERE wallet_address = ${wallet}`;
    console.error('packs/free failed', err);
    return NextResponse.json({ error: 'Could not open the pack. Try again.' }, { status: 502 });
  }

  const collection = await sql`SELECT card_id, quantity FROM player_cards WHERE wallet_address = ${wallet}`;
  const eco = await readEconomy(wallet);
  return NextResponse.json({
    pulledCards,
    collection,
    economy: eco,
    shardsGained: Math.max(0, eco.shards - before.shards),
  });
}
