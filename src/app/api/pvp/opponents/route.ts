import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import type { PvpOpponent } from '@/types/pvp';
import { BOTS, botDeckIds, botWallet } from '@/data/bots';
import { readEconomy } from '@/lib/collection';
import { shortWallet } from '@/lib/pvp';
import { FREE_PACK_WINS, FREE_PACKS_PER_WEEK } from '@/data/economy';

/** A few players close to my rating, each with their active 20-card deck. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const me = await sql`SELECT rating, wins, losses, draws FROM players WHERE wallet_address = ${wallet}`;
  const rating = Number(me[0]?.rating ?? 1000);

  const rows = await sql`
    SELECT p.wallet_address, p.username, p.rating, p.wins, p.losses, d.name AS deck_name
    FROM players p
    JOIN decks d ON d.wallet_address = p.wallet_address AND d.is_active
    WHERE p.wallet_address <> ${wallet} AND cardinality(d.card_ids) = 20
    ORDER BY abs(p.rating - ${rating}), random()
    LIMIT 4`;

  const players: PvpOpponent[] = rows.map((r) => ({
    wallet: r.wallet_address as string,
    name: (r.username as string | null) ?? shortWallet(r.wallet_address as string),
    bot: false,
    deckName: r.deck_name as string,
    rating: Number(r.rating),
    wins: Number(r.wins),
    losses: Number(r.losses),
  }));

  const bots: PvpOpponent[] = BOTS.filter((b) => botDeckIds(b) !== null).map((b) => ({
    wallet: botWallet(b.id),
    name: b.name,
    bot: true,
    deckName: b.deckName,
    rating: b.rating,
    wins: 0,
    losses: 0,
  }));
  const opponents = [...players, ...bots];
  const eco = await readEconomy(wallet);

  return NextResponse.json({
    rewards: {
      winProgress: eco.winProgress,
      winsNeeded: FREE_PACK_WINS,
      weekCount: eco.weekCount,
      weekLimit: FREE_PACKS_PER_WEEK,
      freePacks: eco.freePacks,
    },
    me: {
      rating,
      wins: Number(me[0]?.wins ?? 0),
      losses: Number(me[0]?.losses ?? 0),
      draws: Number(me[0]?.draws ?? 0),
    },
    opponents,
  });
}
