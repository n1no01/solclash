import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { STARTER_COLLECTION, starterDeckIds } from '@/data/cards';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { readEconomy } from '@/lib/collection';
import { FREE_PACK_WINS, FREE_PACKS_PER_WEEK } from '@/data/economy';

export async function GET(req: NextRequest) {
  // The wallet comes from the signed session cookie, never from the query string.
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  await sql`
    INSERT INTO players (wallet_address)
    VALUES (${wallet})
    ON CONFLICT (wallet_address) DO NOTHING
  `;

  const existingCards = await sql`
    SELECT card_id, quantity FROM player_cards WHERE wallet_address = ${wallet}
  `;

  if (existingCards.length === 0) {
    await sql.transaction(
      Object.entries(STARTER_COLLECTION).map(
        ([cardId, qty]) => sql`
          INSERT INTO player_cards (wallet_address, card_id, quantity)
          VALUES (${wallet}, ${cardId}, ${qty})
          ON CONFLICT (wallet_address, card_id) DO NOTHING`
      )
    );
  }

  let decks = await sql`
    SELECT id, name, card_ids, is_active, created_at
    FROM decks
    WHERE wallet_address = ${wallet}
    ORDER BY id ASC
  `;

  if (decks.length === 0) {
    const defaultIds = starterDeckIds();
    await sql`
      INSERT INTO decks (wallet_address, name, card_ids, is_active)
      VALUES (${wallet}, 'Starter Deck', ${defaultIds}, TRUE)
    `;
    decks = await sql`
      SELECT id, name, card_ids, is_active, created_at
      FROM decks
      WHERE wallet_address = ${wallet}
      ORDER BY id ASC
    `;
  }

  const collection = await sql`
    SELECT card_id, quantity FROM player_cards WHERE wallet_address = ${wallet}
  `;

  const eco = await readEconomy(wallet);
  const prof = await sql`SELECT username, username_changed_at FROM players WHERE wallet_address = ${wallet}`;
  return NextResponse.json({
    wallet,
    username: (prof[0]?.username as string | null) ?? null,
    collection,
    decks,
    economy: { ...eco, winsNeeded: FREE_PACK_WINS, weekLimit: FREE_PACKS_PER_WEEK },
  });
}