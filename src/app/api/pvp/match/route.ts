import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { loadActiveMatch, toClientState } from '@/lib/pvp';

/** Resume an unfinished match (after a refresh or leaving the arena). */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const m = await loadActiveMatch(wallet);
  return NextResponse.json({ match: m ? await toClientState(m) : null });
}
