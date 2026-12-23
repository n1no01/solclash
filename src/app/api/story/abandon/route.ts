import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { stateResponse } from '@/lib/story';

/** Leaves a running fight. Nothing is lost: only wins give rewards. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  await sql`DELETE FROM story_fights WHERE wallet_address = ${wallet}`;
  return NextResponse.json(await stateResponse(wallet));
}
