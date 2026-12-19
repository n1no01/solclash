import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { FOIL_COST } from '@/data/economy';
import { cardById } from '@/lib/pvp';
import { readCollection, readEconomy } from '@/lib/collection';

/** Spend shards to turn a card you own into a foil card. One time per card, a look only. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { cardId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const card = body.cardId ? cardById(body.cardId) : undefined;
  if (!card) return NextResponse.json({ error: 'Unknown card.' }, { status: 400 });
  const cost = FOIL_COST[card.rarity];

  // Pay and mark the card in one statement: it succeeds only if the card is owned, not foil yet, and the shards suffice.
  const done = await sql`
    WITH pay AS (
      UPDATE players SET shards = shards - ${cost}
      WHERE wallet_address = ${wallet}
        AND shards >= ${cost}
        AND EXISTS (
          SELECT 1 FROM player_cards
          WHERE wallet_address = ${wallet} AND card_id = ${card.id} AND quantity > 0 AND NOT foil
        )
      RETURNING shards
    ), mark AS (
      UPDATE player_cards SET foil = TRUE
      WHERE wallet_address = ${wallet} AND card_id = ${card.id} AND EXISTS (SELECT 1 FROM pay)
      RETURNING 1
    )
    SELECT (SELECT COUNT(*) FROM mark) AS marked`;

  if (Number(done[0]?.marked ?? 0) === 0) {
    const row = await sql`SELECT quantity, foil FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${card.id}`;
    const eco = await readEconomy(wallet);
    const msg = !row[0] || Number(row[0].quantity) === 0
      ? `You need to own ${card.name} first.`
      : row[0].foil
        ? `${card.name} is already foil.`
        : `Not enough shards: a foil ${card.name} costs ${cost}, you have ${eco.shards}.`;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({ foiled: card, collection: await readCollection(wallet), economy: await readEconomy(wallet) });
}
