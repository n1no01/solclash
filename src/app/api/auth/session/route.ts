import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, getSessionWallet } from '@/lib/auth';

export async function GET(req: NextRequest) {
  return NextResponse.json({ wallet: getSessionWallet(req) });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
