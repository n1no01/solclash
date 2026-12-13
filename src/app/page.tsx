"use client";

import React, { useState, useEffect } from "react";
import { BattleArena } from "@/components/BattleArena";
import { WalletConnectButton } from "@/components/WalletConnectButton";
import { DeckBuilderModal, SavedDeck } from "@/components/DeckBuilderModal";
import { BoosterPacksModal } from "@/components/BoosterPacksModal";
import { useClient } from "@solana/react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import type { AppClient } from "@/providers/providers";
import { Card } from '@/components/Card';
import { SocialLinks } from '@/components/SocialLinks';
import { CARDS_DATABASE } from "@/data/cards";
import { CardData } from "@/types/game";
import { Zap, Play, Layers, Swords, Sparkles, Package } from "lucide-react";

export default function HomePage() {
  const client = useClient<AppClient>();
  const connectedWallet = useConnectedWallet(client);
  const walletAddress = connectedWallet
    ? String(connectedWallet.account.address)
    : null;
  const [enteredArena, setEnteredArena] = useState(false);

  type Collection = Array<{ card_id: string; quantity: number }>;
  // Profile data is tagged with the wallet it belongs to, so it is ignored (not shown)
  // as soon as another wallet is connected or the wallet disconnects.
  const [profile, setProfile] = useState<{
    wallet: string;
    collection: Collection;
    decks: SavedDeck[];
  } | null>(null);
  const own = profile && profile.wallet === walletAddress ? profile : null;
  const collection: Collection = own?.collection ?? [];
  const decks: SavedDeck[] = own?.decks ?? [];
  const setCollection = (c: Collection) =>
    walletAddress &&
    setProfile((p) => ({
      wallet: walletAddress,
      decks: p?.wallet === walletAddress ? p.decks : [],
      collection: c,
    }));
  const setDecks = (d: SavedDeck[]) =>
    walletAddress &&
    setProfile((p) => ({
      wallet: walletAddress,
      collection: p?.wallet === walletAddress ? p.collection : [],
      decks: d,
    }));
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [showDeckBuilder, setShowDeckBuilder] = useState(false);
  const [showPacksModal, setShowPacksModal] = useState(false);

  useEffect(() => {
    if (!walletAddress) return;

    let cancelled = false;

    const syncPlayer = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingProfile(true);
      try {
        const res = await fetch(
          `/api/player?wallet=${encodeURIComponent(walletAddress)}`,
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          setProfile({
            wallet: walletAddress,
            collection: data.collection ?? [],
            decks: data.decks ?? [],
          });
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

  const fan = ['c03', 'c01', 'c04']
    .map((id) => CARDS_DATABASE.find((c) => c.id === id))
    .filter((c): c is CardData => Boolean(c));
  const fanStyle = [
    { '--r': '-9deg', animationDelay: '0s' },
    { '--r': '0deg', animationDelay: '0.8s' },
    { '--r': '9deg', animationDelay: '1.6s' },
  ] as unknown as React.CSSProperties[];

  return (
    <div className="min-h-dvh w-full bg-[#06070d] text-zinc-100 flex flex-col relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/3 w-[44rem] h-[44rem] bg-violet-600/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-[34rem] h-[34rem] bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      </div>

      <nav className="relative z-20 max-w-6xl w-full mx-auto px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Zap className="w-5 h-5 fill-zinc-950 text-zinc-950" />
          </div>
          <span className="font-black text-lg tracking-[0.2em]">SOLCLASH</span>
          <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-300 border border-emerald-400/25">
            Devnet
          </span>
        </div>
        <div className="flex items-center gap-2">
          <SocialLinks />
          {walletAddress && (
            <button
              onClick={() => setShowDeckBuilder(true)}
              className="hidden sm:flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-violet-400" />
              Decks {decks.length}/5
            </button>
          )}
          <WalletConnectButton />
        </div>
      </nav>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-5 pt-6 pb-12 flex-1">
        <section className="grid lg:grid-cols-12 gap-12 items-center min-h-[62vh]">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-400/25 text-violet-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Free to play · Collect on Solana
            </div>
            <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-[1.02]">
              Three lanes.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-300">
                One clash.
              </span>
            </h1>
            <p className="text-zinc-400 text-lg max-w-xl leading-relaxed">
              Place up to three cards, watch every lane resolve step by step, and drain your
              opponent&apos;s life points before round six.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => setEnteredArena(true)}
                className="group flex items-center gap-2.5 bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black px-8 py-4 rounded-2xl text-base transition cursor-pointer shadow-[0_0_40px_rgba(52,211,153,0.35)]"
              >
                <Play className="w-5 h-5 fill-zinc-950 group-hover:scale-110 transition" />
                {walletAddress ? 'Enter arena' : 'Play as guest'}
              </button>
              {walletAddress && (
                <>
                  <button
                    onClick={() => setShowDeckBuilder(true)}
                    className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/15 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-violet-400" />
                    My decks
                  </button>
                  <button
                    onClick={() => setShowPacksModal(true)}
                    className="flex items-center gap-2 bg-emerald-400/10 hover:bg-emerald-400/20 border border-emerald-400/35 text-emerald-300 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer"
                  >
                    <Package className="w-4 h-4" />
                    Booster packs
                  </button>
                </>
              )}
            </div>

            <SocialLinks variant="buttons" />

            <p className="text-xs text-zinc-500 h-4">
              {walletAddress
                ? loadingProfile
                  ? 'Syncing your collection…'
                  : `Active deck: ${activeDeck?.name ?? 'Starter Deck'}`
                : 'Connect a wallet (top right) to save decks and open packs.'}
            </p>
          </div>

          {/* Floating card fan */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative flex items-center justify-center h-[22rem] w-full max-w-md">
              <div className="absolute inset-x-8 inset-y-10 rounded-full bg-gradient-to-tr from-violet-600/30 to-emerald-400/20 blur-3xl" />
              {fan.map((c, i) => (
                <div
                  key={c.id}
                  className="float-slow absolute"
                  style={{
                    ...fanStyle[i],
                    left: `${8 + i * 26}%`,
                    top: i === 1 ? '0%' : '12%',
                    zIndex: i === 1 ? 3 : 1,
                  }}
                >
                  <Card card={c} size="md" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mt-14 grid md:grid-cols-3 gap-4">
          {[
            {
              icon: Layers,
              color: 'violet',
              title: '1 · Build your deck',
              text: 'Start with all 20 starter cards and save up to 5 decks of 20.',
            },
            {
              icon: Swords,
              color: 'amber',
              title: '2 · Deploy & battle',
              text: 'Place cards in 3 lanes. Effects fire left to right, then each lane clashes on ATK.',
            },
            {
              icon: Package,
              color: 'emerald',
              title: '3 · Open packs',
              text: 'Pay in devnet SOL, the server verifies the transaction on-chain, cards land in your collection.',
            },
          ].map(({ icon: Icon, color, title, text }) => (
            <div
              key={title}
              className="rounded-3xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] transition p-6 space-y-3"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                  color === 'violet'
                    ? 'bg-violet-500/15 border-violet-400/30 text-violet-300'
                    : color === 'amber'
                      ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                      : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-5 py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <span>SolClash · Tactical card battler</span>
        <div className="flex items-center gap-3">
          <SocialLinks />
          <span>Solana Kit · Neon Postgres</span>
        </div>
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
          onPackOpened={(_, updatedCollection) =>
            setCollection(updatedCollection)
          }
        />
      )}
    </div>
  );
}
