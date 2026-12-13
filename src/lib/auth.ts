import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export const SESSION_COOKIE = 'sc_session';
export const SESSION_DAYS = 7;
/** A login signature is only accepted for this long after it was issued. */
export const LOGIN_WINDOW_MS = 5 * 60 * 1000;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    throw new Error('Missing AUTH_SECRET environment variable (use a random string of 32+ characters).');
  }
  return s;
}

function mac(data: string): string {
  return createHmac('sha256', secret()).update(data).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** The exact text the wallet signs. The server rebuilds it, so the client cannot choose it. */
export function loginMessage(wallet: string, issuedAtMs: number): string {
  return [
    'SolClash sign-in',
    '',
    'Sign this message to prove you own this wallet.',
    'It is free and does not send a transaction.',
    '',
    `Wallet: ${wallet}`,
    `Issued at: ${new Date(issuedAtMs).toISOString()}`,
  ].join('\n');
}

export function createSessionToken(wallet: string): string {
  const exp = Date.now() + SESSION_DAYS * 24 * 3600 * 1000;
  const payload = `${wallet}.${exp}`;
  return `${payload}.${mac(payload)}`;
}

export function readSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [wallet, exp, sig] = parts;
  if (!safeEqual(sig, mac(`${wallet}.${exp}`))) return null;
  if (!Number.isFinite(Number(exp)) || Number(exp) < Date.now()) return null;
  return wallet;
}

/** The wallet of the signed-in player, or null. Never trust a wallet sent in the request body. */
export function getSessionWallet(req: NextRequest): string | null {
  return readSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: 'Sign in with your wallet first.' }, { status: 401 });
}

export function setSessionCookie(res: NextResponse, wallet: string): void {
  res.cookies.set({
    name: SESSION_COOKIE,
    value: createSessionToken(wallet),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({ name: SESSION_COOKIE, value: '', path: '/', maxAge: 0 });
}
