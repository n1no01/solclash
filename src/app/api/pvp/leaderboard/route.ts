import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import type { LeaderboardRow } from '@/types/pvp';

export async function GET() {
  const rows = await sql`
    SELECT wallet_address, username, faction, rating, wins, losses, draws
    FROM players
    WHERE wins + losses + draws > 0
    ORDER BY rating DESC, wins DESC
    LIMIT 20`;
  const leaderboard: LeaderboardRow[] = rows.map((r) => ({
    wallet: r.wallet_address as string,
    name: (r.username as string | null) ?? `${(r.wallet_address as string).slice(0, 4)}…${(r.wallet_address as string).slice(-4)}`,
    faction: (r.faction as string | null) ?? null,
    rating: Number(r.rating),
    wins: Number(r.wins),
    losses: Number(r.losses),
    draws: Number(r.draws),
  }));
  return NextResponse.json({ leaderboard });
}
