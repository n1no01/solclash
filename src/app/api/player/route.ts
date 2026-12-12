import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { CARDS_DATABASE } from '@/data/cards';

export async function GET(req: NextRequest) {
  const wallet = req.nextUrl.searchParams.get('wallet')?.trim();
  if (!wallet) {
    return NextResponse.json({ error: 'Wallet address is required' }, { status: 400 });
  }

  // Kreiraj igrača ako ne postoji
  await sql`
    INSERT INTO players (wallet_address)
    VALUES (${wallet})
    ON CONFLICT (wallet_address) DO NOTHING
  `;

  // Ako igrač nema nijednu kartu u kolekciji, dodijeli mu Starter Deck (po 1 kopija svake karte)
  const existingCards = await sql`
    SELECT card_id, quantity FROM player_cards WHERE wallet_address = ${wallet}
  `;

  if (existingCards.length === 0) {
    for (const card of CARDS_DATABASE) {
      await sql`
        INSERT INTO player_cards (wallet_address, card_id, quantity)
        VALUES (${wallet}, ${card.id}, 1)
        ON CONFLICT (wallet_address, card_id) DO NOTHING
      `;
    }
  }

  // Ako nema nijedan špil, kreiraj default Starter Deck
  let decks = await sql`
    SELECT id, name, card_ids, is_active, created_at
    FROM decks
    WHERE wallet_address = ${wallet}
    ORDER BY id ASC
  `;

  if (decks.length === 0) {
    const defaultIds = CARDS_DATABASE.slice(0, 20).map((c) => c.id);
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

  return NextResponse.json({ wallet, collection, decks });
}