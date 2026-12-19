import { sql } from '@/lib/db';
import { SHARD_VALUE, MAX_COPIES_OWNED } from '@/data/economy';
import { cardById } from '@/lib/pvp';

/**
 * SQL statements (for sql.transaction) that give a player cards.
 * Up to MAX_COPIES_OWNED copies are added; every copy beyond that is turned into shards.
 * Statements run one after another, so duplicates inside one pack are handled correctly.
 */
export function grantCardStatements(wallet: string, cardIds: string[]) {
  return cardIds.map((cardId) => {
    const card = cardById(cardId);
    const value = card ? SHARD_VALUE[card.rarity] : 0;
    return sql`
      WITH cur AS (
        SELECT COALESCE((SELECT quantity FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${cardId}), 0) AS q
      ), added AS (
        INSERT INTO player_cards (wallet_address, card_id, quantity)
        SELECT ${wallet}, ${cardId}, 1 FROM cur WHERE q < ${MAX_COPIES_OWNED}
        ON CONFLICT (wallet_address, card_id) DO UPDATE SET quantity = player_cards.quantity + 1
        RETURNING 1
      )
      UPDATE players SET shards = shards + ${value}
      WHERE wallet_address = ${wallet} AND (SELECT q FROM cur) >= ${MAX_COPIES_OWNED}`;
  });
}

export async function readEconomy(wallet: string) {
  const rows = await sql`
    SELECT shards, free_packs, overlord_packs, win_progress,
           CASE WHEN free_week < date_trunc('week', now()) THEN 0 ELSE free_week_count END AS week_count
    FROM players WHERE wallet_address = ${wallet}`;
  const r = rows[0];
  return {
    shards: Number(r?.shards ?? 0),
    freePacks: Number(r?.free_packs ?? 0),
    overlordPacks: Number(r?.overlord_packs ?? 0),
    winProgress: Number(r?.win_progress ?? 0),
    weekCount: Number(r?.week_count ?? 0),
  };
}

/** The player's cards with the number of copies and whether the card is foil. */
export async function readCollection(wallet: string) {
  const rows = await sql`SELECT card_id, quantity, foil FROM player_cards WHERE wallet_address = ${wallet}`;
  return rows.map((r) => ({ card_id: String(r.card_id), quantity: Number(r.quantity), foil: Boolean(r.foil) }));
}
