import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import type { PvpOpponent } from '@/types/pvp';

/** A few players close to my rating, each with their active 20-card deck. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const me = await sql`SELECT rating, wins, losses, draws FROM players WHERE wallet_address = ${wallet}`;
  const rating = Number(me[0]?.rating ?? 1000);

  const rows = await sql`
    SELECT p.wallet_address, p.rating, p.wins, p.losses, d.name AS deck_name
    FROM players p
    JOIN decks d ON d.wallet_address = p.wallet_address AND d.is_active
    WHERE p.wallet_address <> ${wallet} AND cardinality(d.card_ids) = 20
    ORDER BY abs(p.rating - ${rating}), random()
    LIMIT 6`;

  const opponents: PvpOpponent[] = rows.map((r) => ({
    wallet: r.wallet_address as string,
    deckName: r.deck_name as string,
    rating: Number(r.rating),
    wins: Number(r.wins),
    losses: Number(r.losses),
  }));

  return NextResponse.json({
    me: {
      rating,
      wins: Number(me[0]?.wins ?? 0),
      losses: Number(me[0]?.losses ?? 0),
      draws: Number(me[0]?.draws ?? 0),
    },
    opponents,
  });
}
