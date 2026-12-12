'use client';

import React, { useState, useEffect } from 'react';
import { BattleArena } from '@/components/BattleArena';
import { WalletConnectButton } from '@/components/WalletConnectButton';
import { DeckBuilderModal, SavedDeck } from '@/components/DeckBuilderModal';
import { BoosterPacksModal } from '@/components/BoosterPacksModal';
import { CARDS_DATABASE } from '@/data/cards';
import { CardData } from '@/types/game';
import { Zap, Play, Layers, Swords, Sparkles, Package } from 'lucide-react';

export default function HomePage() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [enteredArena, setEnteredArena] = useState(false);

  const [collection, setCollection] = useState<Array<{ card_id: string; quantity: number }>>([]);
  const [decks, setDecks] = useState<SavedDeck[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [showDeckBuilder, setShowDeckBuilder] = useState(false);
  const [showPacksModal, setShowPacksModal] = useState(false);

  const handleAddressChange = (addr: string | null) => {
    setWalletAddress(addr);
    if (!addr) {
      setCollection([]);
      setDecks([]);
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    if (!walletAddress) return;

    let cancelled = false;

    const syncPlayer = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingProfile(true);
      try {
        const res = await fetch(`/api/player?wallet=${encodeURIComponent(walletAddress)}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setCollection(data.collection ?? []);
          setDecks(data.decks ?? []);
        }
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      }
    };

    syncPlayer();

    return () => {
      cancelled = true;
    };
  }, [walletAddress]);

  const activeDeck = decks.find((d) => d.is_active) ?? decks[0];
  const activeDeckCards: CardData[] | undefined = activeDeck
    ? activeDeck.card_ids
        .map((id) => CARDS_DATABASE.find((c) => c.id === id))
        .filter((c): c is CardData => Boolean(c))
    : undefined;

  if (enteredArena) {
    return (
      <BattleArena
        walletAddress={walletAddress}
        activeDeckCards={activeDeckCards}
        activeDeckName={activeDeck?.name}
        onDisconnectOrExit={() => setEnteredArena(false)}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#07090f] text-zinc-100 flex flex-col justify-between relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[380px] bg-gradient-to-b from-violet-600/20 via-fuchsia-600/10 to-transparent blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      </div>

      {/* Navigation */}
      <nav className="relative z-20 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-emerald-400 flex items-center justify-center text-zinc-950 shadow-lg shadow-emerald-500/20">
            <Zap className="w-5 h-5 fill-zinc-950" />
          </div>
          <span className="font-black text-xl tracking-wider text-white">SOLCLASH</span>
          <span className="ml-2 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-300 border border-emerald-400/25">
            Devnet
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {walletAddress && (
            <>
              <button
                onClick={() => setShowDeckBuilder(true)}
                className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition cursor-pointer"
              >
                <Layers className="w-4 h-4 text-violet-400" />
                My Decks ({decks.length}/5)
              </button>
              <button
                onClick={() => setShowPacksModal(true)}
                className="flex items-center gap-1.5 bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/35 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-300 transition cursor-pointer"
              >
                <Package className="w-4 h-4" />
                Booster Packs
              </button>
            </>
          )}
          <WalletConnectButton/>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-8 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-400/25 text-violet-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              3-Lane Tactical Clashes • Custom Decks & Solana Packs
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.08] text-white">
              Three Lanes.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-400">
                Instant Clashes.
              </span>
            </h1>

            <p className="text-zinc-400 text-base sm:text-lg max-w-xl leading-relaxed">
              Deploy up to 3 cards each round, trigger left-to-right combos, and outsmart your
              opponent. Connect your Solana wallet to build up to 5 custom decks and open SOL
              booster packs.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={() => setEnteredArena(true)}
                className="flex items-center gap-2.5 bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black px-7 py-3.5 rounded-2xl text-sm transition cursor-pointer shadow-[0_0_25px_rgba(52,211,153,0.3)]"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                {walletAddress
                  ? `Enter Arena (${activeDeck?.name ?? 'Starter Deck'})`
                  : 'Play as Guest'}
              </button>

              {walletAddress && (
                <>
                  <button
                    onClick={() => setShowDeckBuilder(true)}
                    className="flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-white font-bold px-5 py-3.5 rounded-2xl text-sm transition cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-violet-400" />
                    Edit Decks ({decks.length}/5)
                  </button>
                  <button
                    onClick={() => setShowPacksModal(true)}
                    className="flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-emerald-400/35 text-emerald-300 font-bold px-5 py-3.5 rounded-2xl text-sm transition cursor-pointer"
                  >
                    <Package className="w-4 h-4" />
                    Open Packs
                  </button>
                </>
              )}
            </div>

            {walletAddress && loadingProfile && (
              <p className="text-xs text-zinc-400">Syncing collection & decks from Neon...</p>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="bg-zinc-900/75 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                  Game Overview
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
                    <h3 className="text-sm font-bold text-white">Up to 5 Custom Decks</h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      Every connected player starts with the 20-card Starter Set and can save up to
                      5 custom 20-card decks in Neon.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                    <Swords className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Left-to-Right Lane Resolution</h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      Deploy 3 cards per round. Card effects fire from Lane 1 to Lane 3 before
                      head-to-head ATK clashes.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Solana Booster Packs</h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      Open Standard Packs (4 Common + 1 Rare+) or Overlord Packs with on-chain SOL
                      verification.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <span>SolClash — Tactical Card Battler</span>
        <span>Powered by Solana Kit & Neon PostgreSQL</span>
      </footer>

      {showDeckBuilder && walletAddress && (
        <DeckBuilderModal
          wallet={walletAddress}
          decks={decks}
          collection={collection}
          onClose={() => setShowDeckBuilder(false)}
          onDecksUpdated={(updated) => setDecks(updated)}
        />
      )}

      {showPacksModal && (
        <BoosterPacksModal
          walletAddress={walletAddress}
          onClose={() => setShowPacksModal(false)}
          onPackOpened={(_, updatedCollection) => setCollection(updatedCollection)}
        />
      )}
    </div>
  );
}