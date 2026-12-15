import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { claimReferral, ipHash, validCode } from '@/lib/referral';

/** A new player enters the code from an invite link. The wallet comes from the session, never the body. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const body = await req.json().catch(() => null);
  const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
  if (!validCode(code)) {
    return NextResponse.json({ error: 'This invite link is not valid.' }, { status: 400 });
  }

  const res = await claimReferral(wallet, code, ipHash(req));
  if (!res.ok) return NextResponse.json({ error: res.reason }, { status: 409 });
  return NextResponse.json({ ok: true });
}
