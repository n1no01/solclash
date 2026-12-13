import { NextRequest, NextResponse } from 'next/server';
import {
  address,
  getPublicKeyFromAddress,
  isAddress,
  verifySignature,
  type SignatureBytes,
} from '@solana/kit';
import { LOGIN_WINDOW_MS, loginMessage, setSessionCookie } from '@/lib/auth';

export async function POST(req: NextRequest) {
  let body: { wallet?: string; issuedAt?: number; signature?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const { wallet, issuedAt, signature } = body;
  if (!wallet || !isAddress(wallet) || typeof issuedAt !== 'number' || !signature) {
    return NextResponse.json({ error: 'Missing or invalid fields' }, { status: 400 });
  }
  if (Math.abs(Date.now() - issuedAt) > LOGIN_WINDOW_MS) {
    return NextResponse.json({ error: 'The sign-in request expired. Try again.' }, { status: 400 });
  }

  const sigBytes = new Uint8Array(Buffer.from(signature, 'base64'));
  if (sigBytes.length !== 64) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const key = await getPublicKeyFromAddress(address(wallet));
    const message = new TextEncoder().encode(loginMessage(wallet, issuedAt));
    const ok = await verifySignature(key, sigBytes as SignatureBytes, message);
    if (!ok) {
      return NextResponse.json({ error: 'Signature does not match this wallet.' }, { status: 401 });
    }
  } catch (err) {
    console.error('auth/login verify failed', err);
    return NextResponse.json({ error: 'Could not verify the signature.' }, { status: 400 });
  }

  const res = NextResponse.json({ wallet });
  setSessionCookie(res, wallet);
  return res;
}
