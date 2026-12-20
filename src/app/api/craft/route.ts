import { bumpCounter } from '@/lib/achievements';
import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { CRAFT_COST, MAX_COPIES_OWNED } from '@/data/economy';
import { cardById } from '@/lib/pvp';
import { readCollection, readEconomy } from '@/lib/collection';

/** Spend shards to craft one copy of a card you are missing (Legendary cards cost the most). */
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

  const cost = CRAFT_COST[card.rarity];
  if (cost === null) {
    return NextResponse.json({ error: 'This card cannot be crafted. Find it in packs.' }, { status: 400 });
  }

  // Pay and add the copy in one statement: it succeeds only if there are enough shards
  // and fewer than MAX_COPIES_OWNED copies are owned.
  const done = await sql`
    WITH pay AS (
      UPDATE players SET shards = shards - ${cost}
      WHERE wallet_address = ${wallet}
        AND shards >= ${cost}
        AND COALESCE((SELECT quantity FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${card.id}), 0) < ${MAX_COPIES_OWNED}
      RETURNING shards
    ), add AS (
      INSERT INTO player_cards (wallet_address, card_id, quantity)
      SELECT ${wallet}, ${card.id}, 1 FROM pay
      ON CONFLICT (wallet_address, card_id) DO UPDATE SET quantity = player_cards.quantity + 1
      RETURNING quantity
    )
    SELECT (SELECT quantity FROM add) AS quantity`;

  if (done.length === 0 || done[0].quantity === null) {
    const eco = await readEconomy(wallet);
    const owned = await sql`SELECT quantity FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${card.id}`;
    const have = Number(owned[0]?.quantity ?? 0);
    const msg =
      have >= MAX_COPIES_OWNED
        ? `You already own ${MAX_COPIES_OWNED} copies of ${card.name}.`
        : `Not enough shards: ${card.name} costs ${cost}, you have ${eco.shards}.`;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  await bumpCounter(wallet, 'crafts').catch((e) => console.error('achievement counter failed', e));
  if (card.rarity === 'LEGENDARY') await bumpCounter(wallet, 'legendary_crafts').catch((e) => console.error('achievement counter failed', e));
  const collection = await readCollection(wallet);
  return NextResponse.json({ crafted: card, collection, economy: await readEconomy(wallet) });
}
