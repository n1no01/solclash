'use client';

import React, { useState } from 'react';
import { BattleArena } from '@/components/BattleArena';
import {
  Zap,
  Wallet,
  Play,
  Layers,
  Swords,
  Sparkles,
  CheckCircle2,
  Package,
} from 'lucide-react';

interface SolanaProvider {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toString: () => string } }>;
  disconnect?: () => Promise<void>;
}

declare global {
  interface Window {
    solana?: SolanaProvider;
  }
}

export default function HomePage() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [enteredArena, setEnteredArena] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleConnectSolana = async () => {
    setIsConnecting(true);
    setStatusMessage(null);

    try {
      if (typeof window !== 'undefined' && window.solana?.connect) {
        const res = await window.solana.connect();
        const pubKey = res.publicKey.toString();
        setWalletAddress(pubKey);
        setStatusMessage('Solana wallet connected.');
      } else {
        // Fallback ako nema instaliranog Phantom/Solflare walleta u browseru
        const mockAddress = '7xKp9mQ2vR8nL4wT6yH3cB5dF1gJ8sA2eN9uM4kP6vQr';
        setWalletAddress(mockAddress);
        setStatusMessage('No browser wallet detected — connected to Devnet preview wallet.');
      }
    } catch {
      setStatusMessage('Wallet connection cancelled.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      if (typeof window !== 'undefined' && window.solana?.disconnect) {
        await window.solana.disconnect();
      }
    } catch {
      // ignore disconnect error
    }
    setWalletAddress(null);
    setEnteredArena(false);
    setStatusMessage(null);
  };

  if (enteredArena) {
    return (
      <BattleArena
        walletAddress={walletAddress}
        onDisconnectOrExit={() => setEnteredArena(false)}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#07090f] text-zinc-100 flex flex-col justify-between relative overflow-hidden">
      {/* Background Glows */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[380px] bg-gradient-to-b from-violet-600/20 via-fuchsia-600/10 to-transparent blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      </div>

      {/* Top Navigation */}
      <nav className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-emerald-400 flex items-center justify-center text-zinc-950 shadow-lg shadow-emerald-500/20">
            <Zap className="w-5 h-5 fill-zinc-950" />
          </div>
          <span className="font-black text-xl tracking-wider text-white">SOLCLASH</span>
          <span className="ml-2 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-300 border border-emerald-400/25">
            Solana TCG
          </span>
        </div>

        <div className="flex items-center gap-3">
          {walletAddress ? (
            <div className="flex items-center gap-2 bg-zinc-900/90 border border-emerald-400/30 px-3.5 py-2 rounded-xl text-xs font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-zinc-200">
                {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
              </span>
              <button
                onClick={handleDisconnect}
                className="ml-2 text-zinc-400 hover:text-rose-400 font-sans font-semibold cursor-pointer"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={handleConnectSolana}
              disabled={isConnecting}
              className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/15 px-4 py-2 rounded-xl text-xs font-bold text-white transition cursor-pointer"
            >
              <Wallet className="w-4 h-4 text-violet-400" />
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-8 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-400/25 text-violet-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Fast 3-Lane Tactical Card Clashes • Booster Packs on Solana
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.08] text-white">
              Three Lanes.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-400">
                Instant Clashes.
              </span>
            </h1>

            <p className="text-zinc-400 text-base sm:text-lg max-w-xl leading-relaxed">
              Deploy up to 3 cards each round, trigger left-to-right effects, and outsmart your
              opponent in fast-paced tactical duels. Fair starter decks to play immediately, with
              optional Solana card packs.
            </p>

            {/* Primary CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={() => setEnteredArena(true)}
                className="flex items-center gap-2.5 bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black px-7 py-3.5 rounded-2xl text-sm transition cursor-pointer shadow-[0_0_25px_rgba(52,211,153,0.3)]"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                {walletAddress ? 'Enter Duel Arena' : 'Play as Guest'}
              </button>

              {!walletAddress && (
                <button
                  onClick={handleConnectSolana}
                  disabled={isConnecting}
                  className="flex items-center gap-2.5 bg-zinc-900 hover:bg-zinc-800 border border-violet-400/40 text-white font-bold px-6 py-3.5 rounded-2xl text-sm transition cursor-pointer"
                >
                  <Wallet className="w-4 h-4 text-violet-400" />
                  {isConnecting ? 'Connecting...' : 'Login with Solana'}
                </button>
              )}
            </div>

            {statusMessage && (
              <p className="text-xs text-emerald-300/90 font-medium">{statusMessage}</p>
            )}
          </div>

          {/* Right Feature Card */}
          <div className="lg:col-span-5">
            <div className="bg-zinc-900/75 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                  How SolClash Works
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-400/10 px-2.5 py-0.5 rounded-full">
                  6 Rounds Max
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">3 Tactical Lanes</h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      Place up to 3 cards from your hand each round. Effects resolve left-to-right
                      before direct column clashes.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                    <Swords className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Balanced Starter Deck</h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      Both players start with a 20-card deck featuring boosts, heals, drains,
                      shields, and lane destruction.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Solana Booster Packs (Soon)</h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      No wager gambling — collect and unlock new cards via optional SOL booster packs
                      and climb future leaderboards.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <span>SolClash — Tactical Card Battler</span>
        <span>Built with Next.js & TypeScript • Solana Ready</span>
      </footer>
    </div>
  );
}