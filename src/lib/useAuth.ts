'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSignMessage } from '@solana/kit-plugin-wallet/react';
import { useClient } from '@solana/react';
import type { AppClient } from '@/providers/providers';

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function loginMessage(wallet: string, issuedAt: number): string {
  // Must match loginMessage() in src/lib/auth.ts exactly.
  return [
    'SolClash sign-in',
    '',
    'Sign this message to prove you own this wallet.',
    'It is free and does not send a transaction.',
    '',
    `Wallet: ${wallet}`,
    `Issued at: ${new Date(issuedAt).toISOString()}`,
  ].join('\n');
}

/**
 * Wallet sign-in. `authed` is true only when the server session cookie belongs to the connected wallet.
 * The wallet prompt opens once automatically per wallet; `signIn` retries it manually.
 */
export function useAuth(walletAddress: string | null) {
  const client = useClient<AppClient>();
  const { dispatchAsync: signMessage } = useSignMessage(client);
  const [sessionWallet, setSessionWallet] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const triedFor = useRef<string | null>(null);

  // Which wallet does the cookie belong to?
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled) setSessionWallet(data.wallet ?? null);
      } catch {
        if (!cancelled) setSessionWallet(null);
      } finally {
        if (!cancelled) setChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [walletAddress]);

  const signIn = useCallback(async () => {
    if (!walletAddress) return;
    setSigning(true);
    setError(null);
    try {
      const issuedAt = Date.now();
      const message = new TextEncoder().encode(loginMessage(walletAddress, issuedAt));
      const signature = await signMessage(message);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: walletAddress, issuedAt, signature: toBase64(signature) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Sign-in failed');
      setSessionWallet(data.wallet);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in was cancelled.');
    } finally {
      setSigning(false);
    }
  }, [walletAddress, signMessage]);

  const authed = Boolean(walletAddress) && sessionWallet === walletAddress;

  // Prompt once automatically after connecting.
  useEffect(() => {
    if (!walletAddress || !checked || authed || triedFor.current === walletAddress) return;
    triedFor.current = walletAddress;
    const t = setTimeout(() => void signIn(), 0);
    return () => clearTimeout(t);
  }, [walletAddress, checked, authed, signIn]);

  return { authed, checked, signing, error, signIn };
}
