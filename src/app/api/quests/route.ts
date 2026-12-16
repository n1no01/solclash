import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { readQuests } from '@/lib/quests';

/** Today's three quests with progress. They are created automatically, nothing to maintain. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  return NextResponse.json(await readQuests(wallet), { headers: { 'Cache-Control': 'no-store' } });
}
