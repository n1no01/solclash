import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { releaseReservations } from '../_shared';
import { readCollection } from '@/lib/collection';

/** Gives the card back if the player backed out before paying. Body: { id }. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== 'string' || body.id.length > 60) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  await releaseReservations(wallet, body.id);
  return NextResponse.json({ collection: await readCollection(wallet) });
}
