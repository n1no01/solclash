import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';

/** One free pack for a new player, claimed once after the first sign-in. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const rows = await sql`
    UPDATE players SET free_packs = free_packs + 1, welcome_claimed = true
    WHERE wallet_address = ${wallet} AND welcome_claimed = false
    RETURNING free_packs`;
  return NextResponse.json({ granted: rows.length === 1 });
}
