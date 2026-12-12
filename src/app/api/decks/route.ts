import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

const MAX_DECKS = 5;
const DECK_SIZE = 20;

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { wallet, deckId, name, cardIds, setActive } = body as {
    wallet: string;
    deckId?: number;
    name: string;
    cardIds: string[];
    setActive?: boolean;
  };

  if (!wallet || !name?.trim() || !Array.isArray(cardIds)) {
    return NextResponse.json({ error: 'Invalid deck payload' }, { status: 400 });
  }

  if (cardIds.length !== DECK_SIZE) {
    return NextResponse.json(
      { error: `A deck must contain exactly ${DECK_SIZE} cards.` },
      { status: 400 }
    );
  }

  // Provjeri da li igrač posjeduje dovoljan broj kopija svake karte u kolekciji
  const ownedRows = await sql`
    SELECT card_id, quantity FROM player_cards WHERE wallet_address = ${wallet}
  `;
  const ownedMap = new Map<string, number>();
  for (const row of ownedRows) {
    ownedMap.set(row.card_id, Number(row.quantity));
  }

  const neededCount = new Map<string, number>();
  for (const id of cardIds) {
    neededCount.set(id, (neededCount.get(id) ?? 0) + 1);
  }

  for (const [cardId, qty] of neededCount.entries()) {
    if ((ownedMap.get(cardId) ?? 0) < qty) {
      return NextResponse.json(
        { error: `You do not own enough copies of card ${cardId}.` },
        { status: 400 }
      );
    }
  }

  if (deckId) {
    if (setActive) {
      await sql`UPDATE decks SET is_active = FALSE WHERE wallet_address = ${wallet}`;
    }
    await sql`
      UPDATE decks
      SET name = ${name.trim().slice(0, 32)},
          card_ids = ${cardIds},
          is_active = ${Boolean(setActive)}
      WHERE id = ${deckId} AND wallet_address = ${wallet}
    `;
  } else {
    const existing = await sql`
      SELECT id FROM decks WHERE wallet_address = ${wallet}
    `;
    if (existing.length >= MAX_DECKS) {
      return NextResponse.json(
        { error: `Maximum limit is ${MAX_DECKS} decks per player.` },
        { status: 400 }
      );
    }

    if (setActive) {
      await sql`UPDATE decks SET is_active = FALSE WHERE wallet_address = ${wallet}`;
    }

    await sql`
      INSERT INTO decks (wallet_address, name, card_ids, is_active)
      VALUES (${wallet}, ${name.trim().slice(0, 32)}, ${cardIds}, ${Boolean(setActive)})
    `;
  }

  const decks = await sql`
    SELECT id, name, card_ids, is_active, created_at
    FROM decks
    WHERE wallet_address = ${wallet}
    ORDER BY id ASC
  `;

  return NextResponse.json({ decks });
}