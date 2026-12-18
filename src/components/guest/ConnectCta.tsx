'use client';

import React from 'react';
import { KeyRound } from 'lucide-react';
import { WalletConnectButton } from '@/components/WalletConnectButton';

/** Connect a wallet, then sign in. Used inside the guest screens so nobody has to go back to the start page. */
export function ConnectCta({
  walletAddress,
  signing,
  signInReady,
  signInError,
  onSignIn,
}: {
  walletAddress: string | null;
  signing: boolean;
  signInReady: boolean;
  signInError: string | null;
  onSignIn: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <WalletConnectButton />
        {walletAddress && (
          <button
            onClick={onSignIn}
            disabled={signing || !signInReady}
            className="flex items-center gap-2 bg-gradient-to-r from-violet-400 via-fuchsia-300 to-cyan-300 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black px-5 py-2.5 rounded-xl text-sm transition cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            {signing ? 'Check your wallet…' : 'Sign in (free)'}
          </button>
        )}
      </div>
      <p className="text-xs text-zinc-400">
        {walletAddress
          ? (signInError ?? 'Sign a free message in your wallet. It is not a payment.')
          : 'Free on devnet. Signing in costs nothing and sends no transaction.'}
      </p>
    </div>
  );
}
