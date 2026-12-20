import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { readAchievements } from '@/lib/achievements';

/** The player's achievements with progress. Progress is worked out on the server, never sent by the browser. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  return NextResponse.json(await readAchievements(wallet), { headers: { 'Cache-Control': 'no-store' } });
}
