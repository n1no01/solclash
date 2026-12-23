import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { FINAL_CHAPTER } from '@/data/story';
import type { LeaderboardRow } from '@/types/pvp';

const TITLES = new Map((FINAL_CHAPTER?.endings ?? []).map((e) => [e.id, e.title]));

export async function GET() {
  // The title comes from the ending a player chose in Story. Without that table the board still works.
  let rows;
  try {
    rows = await sql`
      SELECT p.wallet_address, p.username, p.faction, p.rating, p.wins, p.losses, p.draws, e.ending
      FROM players p
      LEFT JOIN story_endings e ON e.wallet_address = p.wallet_address
      WHERE p.wins + p.losses + p.draws > 0
      ORDER BY p.rating DESC, p.wins DESC
      LIMIT 20`;
  } catch {
    rows = await sql`
      SELECT wallet_address, username, faction, rating, wins, losses, draws
      FROM players
      WHERE wins + losses + draws > 0
      ORDER BY rating DESC, wins DESC
      LIMIT 20`;
  }
  const leaderboard: LeaderboardRow[] = rows.map((r) => ({
    wallet: r.wallet_address as string,
    name: (r.username as string | null) ?? `${(r.wallet_address as string).slice(0, 4)}…${(r.wallet_address as string).slice(-4)}`,
    faction: (r.faction as string | null) ?? null,
    title: TITLES.get(String(r.ending ?? '')) ?? null,
    rating: Number(r.rating),
    wins: Number(r.wins),
    losses: Number(r.losses),
    draws: Number(r.draws),
  }));
  return NextResponse.json({ leaderboard });
}
