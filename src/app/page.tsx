"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { BattleArena } from "@/components/BattleArena";
import { WalletConnectButton } from "@/components/WalletConnectButton";
import { DeckBuilderModal, SavedDeck } from "@/components/DeckBuilderModal";
import { BoosterPacksModal } from "@/components/BoosterPacksModal";
import { FreePackModal } from "@/components/FreePackModal";
import { CollectionModal } from "@/components/CollectionModal";
import { TutorialModal } from "@/components/TutorialModal";
import { UsernameModal } from "@/components/UsernameModal";
import { ReferralModal } from "@/components/ReferralModal";
import { PvpLobby } from "@/components/PvpLobby";
import { useAuth } from "@/lib/useAuth";
import { useClient } from "@solana/react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import type { AppClient } from "@/providers/providers";
import { Card } from '@/components/Card';
import { SocialLinks } from '@/components/SocialLinks';
import { CARDS_DATABASE } from "@/data/cards";
import { CardData } from "@/types/game";
import { Play, Layers, Package, Trophy, KeyRound, Gift, BookOpen, HelpCircle, Pencil, UserPlus, Heart, Shield, Skull, TrendingUp, TrendingDown, Link2, Crosshair, Droplets } from "lucide-react";

export default function HomePage() {
  const client = useClient<AppClient>();
  const connectedWallet = useConnectedWallet(client);
  // The wallet plugin restores a connected wallet only on the client. Rendering wallet UI
  // before mount would not match the server HTML (hydration error), so we wait for mount.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const walletAddress =
    mounted && connectedWallet ? String(connectedWallet.account.address) : null;
  const [enteredArena, setEnteredArena] = useState(false);
  const [enteredPvp, setEnteredPvp] = useState(false);
  const auth = useAuth(walletAddress);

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
  const [economy, setEconomy] = useState<{
    wallet: string;
    shards: number;
    freePacks: number;
    overlordPacks: number;
    username: string | null;
  } | null>(null);
  const shards = economy && economy.wallet === walletAddress ? economy.shards : 0;
  const freePacks = economy && economy.wallet === walletAddress ? economy.freePacks : 0;
  const overlordPacks = economy && economy.wallet === walletAddress ? economy.overlordPacks : 0;
  const username = economy && economy.wallet === walletAddress ? economy.username : null;
  const [challenge, setChallenge] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [nameSkipped, setNameSkipped] = useState(false);
  const [showFreePack, setShowFreePack] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  // Re-reads collection, decks, shards and free packs (after a pack, a craft or a ranked match).
  const refreshProfile = async () => {
    try {
      const res = await fetch("/api/player", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!walletAddress) return;
      setProfile({ wallet: walletAddress, collection: data.collection ?? [], decks: data.decks ?? [] });
      setEconomy({ wallet: walletAddress, shards: data.economy?.shards ?? 0, freePacks: data.economy?.freePacks ?? 0, overlordPacks: data.economy?.overlordPacks ?? 0, username: data.username ?? null });
    } catch {
      /* the next refresh will try again */
    }
  };

  // First visit: show the short tutorial once (remembered in this browser).
  useEffect(() => {
    const t = setTimeout(() => {
      // Opened from a shared challenge link or blink: /?challenge=<username or wallet>
      const c = new URLSearchParams(window.location.search).get("challenge");
      if (c) setChallenge(c.slice(0, 64));
      // Invite link: /?ref=<code>. Kept until the player has signed in, then sent to the server once.
      const ref = new URLSearchParams(window.location.search).get("ref")?.toUpperCase();
      try {
        if (ref && /^[A-Z2-9]{8}$/.test(ref)) localStorage.setItem("solclash_ref", ref);
      } catch {
        /* storage unavailable: the invite cannot be remembered */
      }
      try {
        if (!localStorage.getItem("solclash_tutorial_seen") && !c) setShowTutorial(true);
        if (localStorage.getItem("solclash_name_skipped")) setNameSkipped(true);
      } catch {
        /* storage unavailable: skip the automatic tutorial */
      }
    }, 600);
    return () => clearTimeout(t);
  }, []);

  const skipName = () => {
    setNameSkipped(true);
    try {
      localStorage.setItem("solclash_name_skipped", "1");
    } catch {
      /* ignore */
    }
  };

  // First sign-in without a name: ask once (after the tutorial), unless the player chose "Later".
  const askName = Boolean(walletAddress) && auth.authed && economy?.wallet === walletAddress && username === null && !showTutorial && !nameSkipped;

  const closeTutorial = () => {
    setShowTutorial(false);
    try {
      localStorage.setItem("solclash_tutorial_seen", "1");
    } catch {
      /* ignore */
    }
  };

  const [showDeckBuilder, setShowDeckBuilder] = useState(false);
  const [showPacksModal, setShowPacksModal] = useState(false);

  useEffect(() => {
    if (!walletAddress || !auth.authed) return;

    let cancelled = false;

    const syncPlayer = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingProfile(true);
      try {
        const res = await fetch("/api/player", { cache: "no-store" });
        // A saved invite code is claimed once, right after the account exists.
        let ref: string | null = null;
        try {
          ref = localStorage.getItem("solclash_ref");
        } catch {
          /* ignore */
        }
        if (res.ok && ref) {
          try {
            await fetch("/api/referral/claim", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: ref }),
            });
          } catch {
            /* network error: the code stays saved for the next visit */
          }
          try {
            localStorage.removeItem("solclash_ref");
          } catch {
            /* ignore */
          }
        }
        if (res.ok && !cancelled) {
          const data = await res.json();
          setProfile({
            wallet: walletAddress,
            collection: data.collection ?? [],
            decks: data.decks ?? [],
          });
          setEconomy({
            wallet: walletAddress,
            shards: data.economy?.shards ?? 0,
            freePacks: data.economy?.freePacks ?? 0,
            overlordPacks: data.economy?.overlordPacks ?? 0,
            username: data.username ?? null,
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
  }, [walletAddress, auth.authed]);

  const activeDeck = decks.find((d) => d.is_active) ?? decks[0];
  const activeDeckCards: CardData[] | undefined = activeDeck
    ? activeDeck.card_ids
        .map((id) => CARDS_DATABASE.find((c) => c.id === id))
        .filter((c): c is CardData => Boolean(c))
    : undefined;

  if ((enteredPvp || challenge) && walletAddress && auth.authed) {
    return (
      <PvpLobby
        walletAddress={walletAddress}
        shareHandle={username ?? walletAddress}
        challengeName={challenge}
        onExit={() => {
          setEnteredPvp(false);
          if (challenge) {
            setChallenge(null);
            window.history.replaceState({}, "", "/");
          }
          void refreshProfile();
        }}
      />
    );
  }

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

  // One legendary per lane for the showcase: different elements, so the lanes look different.
  const legends: CardData[] = [];
  for (const c of CARDS_DATABASE) {
    if (c.rarity === 'LEGENDARY' && !legends.some((l) => l.element === c.element)) legends.push(c);
    if (legends.length === 3) break;
  }

  const stats = [
    { value: CARDS_DATABASE.length, label: 'cards to collect' },
    { value: 6, label: 'elements' },
    { value: 6, label: 'rounds per match' },
  ];

  const elements: Array<[string, string]> = [
    ['Fire', 'bg-orange-400'],
    ['Water', 'bg-sky-400'],
    ['Earth', 'bg-amber-600'],
    ['Wind', 'bg-emerald-400'],
    ['Light', 'bg-yellow-200'],
    ['Dark', 'bg-violet-500'],
  ];

  const effects = [
    { icon: Crosshair, name: 'Pierce', text: 'Winning a lane also hits the opponent for bonus life points.' },
    { icon: Heart, name: 'Heal', text: 'Restores your life points before combat.' },
    { icon: Droplets, name: 'Drain', text: 'Takes life points from the opponent and gives them to you.' },
    { icon: Shield, name: 'Shield', text: 'Blocks one destruction or one lost clash.' },
    { icon: TrendingUp, name: 'Boost', text: 'Adds ATK to every card you have on the board.' },
    { icon: Skull, name: 'Destroy', text: 'Removes the card in front of it before the clash.' },
    { icon: TrendingDown, name: 'Weaken', text: 'Lowers the ATK of the card in front of it.' },
    { icon: Link2, name: 'Synergy', text: 'Gains ATK for every other card of its element on your side.' },
  ];

  const steps = [
    { title: 'Build your deck', text: 'You start with 12 different cards (10 Common, 2 Rare). Save up to 5 decks of 20, with at most 2 copies of any card.' },
    { title: 'Place cards in three lanes', text: 'Effects fire left to right, then each lane clashes on ATK. The higher ATK wins the lane and the difference hits life points.' },
    { title: 'Open packs', text: 'Pay in devnet SOL. The server checks the transaction on-chain and the cards land in your collection. Epic and Legendary cards come only from packs.' },
    { title: 'Climb the ranked ladder', text: 'Challenge other players’ decks while they are offline. Every win raises your rating and moves you up the leaderboard.' },
  ];

  const primaryBtn =
    'group flex items-center gap-2.5 bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-300 hover:brightness-110 text-zinc-950 font-black px-8 py-4 rounded-2xl text-base transition cursor-pointer shadow-[0_0_44px_rgba(139,92,246,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300';
  const statusLine = walletAddress
    ? !auth.authed
      ? (auth.error ?? 'Sign the free message in your wallet to load your collection.')
      : loadingProfile
        ? 'Syncing your collection…'
        : `Active deck: ${activeDeck?.name ?? 'Starter Deck'}`
    : 'Connect a wallet (top right) to save decks, open packs and play ranked.';

  return (
    <div className="min-h-dvh w-full bg-[#05050d] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Backdrop: violet and cyan glow from the logo, plus three faint lanes */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-48 -left-24 w-[46rem] h-[46rem] bg-violet-600/25 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-48 w-[40rem] h-[40rem] bg-cyan-400/15 rounded-full blur-3xl" />
        <div className="absolute inset-0 hidden md:grid grid-cols-3 max-w-6xl mx-auto px-5 opacity-60">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`border-white/[0.05] ${i < 2 ? 'border-r' : ''}`} />
          ))}
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(5,5,13,0.75))]" />
      </div>

      <nav className="relative z-20 max-w-6xl w-full mx-auto px-5 py-4 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SolClash home">
          <span className="font-black text-lg tracking-[0.18em] bg-gradient-to-r from-white via-violet-200 to-cyan-200 bg-clip-text text-transparent">
            SOLCLASH
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-400/10 text-cyan-200 border border-cyan-300/25">
            Devnet
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <SocialLinks />
          {walletAddress && auth.authed && (
            <button
              onClick={() => setShowDeckBuilder(true)}
              className="hidden sm:flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-violet-300" />
              Decks {decks.length}/5
            </button>
          )}
          <WalletConnectButton />
        </div>
      </nav>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-5 pt-4 pb-14 flex-1">
        {/* Hero */}
        <section className="grid lg:grid-cols-12 gap-10 items-center min-h-[64vh]">
          <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
            <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-[1.0] -skew-x-3">
              Three lanes.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-cyan-300">
                Instant clashes.
              </span>
            </h1>
            <p className="text-zinc-300/90 text-lg max-w-md leading-relaxed">
              A card battler on Solana. Place up to three cards, watch every lane resolve, and drain your
              opponent&apos;s life points before round six.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button onClick={() => setEnteredArena(true)} className={primaryBtn}>
                <Play className="w-5 h-5 fill-zinc-950 group-hover:scale-110 transition" />
                {walletAddress ? 'Enter arena' : 'Play as guest'}
              </button>
              {walletAddress && !auth.authed && (
                <button
                  onClick={() => void auth.signIn()}
                  disabled={auth.signing || !auth.checked}
                  className="flex items-center gap-2 bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/45 text-cyan-100 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  {auth.signing ? 'Waiting for signature…' : 'Sign in with wallet'}
                </button>
              )}
              {walletAddress && auth.authed && (
                <button
                  onClick={() => setEnteredPvp(true)}
                  className="flex items-center gap-2 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-300/50 text-amber-200 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <Trophy className="w-4 h-4" />
                  Ranked PvP
                </button>
              )}
              <button
                onClick={() => setShowTutorial(true)}
                className="flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white underline-offset-4 hover:underline px-2 py-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <HelpCircle className="w-4 h-4" />
                How to play
              </button>
            </div>

            {challenge && !(walletAddress && auth.authed) && (
              <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 max-w-md text-sm" role="status">
                <p className="font-bold text-amber-200">You have been challenged!</p>
                <p className="text-zinc-300 mt-1">
                  Connect your wallet and sign in to fight {challenge.length > 20 ? `${challenge.slice(0, 4)}…${challenge.slice(-4)}` : challenge}.
                </p>
              </div>
            )}

            {walletAddress && auth.authed && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2 max-w-md">
                <div className="flex items-center justify-between gap-2 px-3 pt-2 pb-1">
                  <p className="text-xs text-zinc-400">Your collection</p>
                  <button
                    onClick={() => setNameOpen(true)}
                    className="flex items-center gap-1.5 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300 rounded"
                    aria-label={username ? `Playing as ${username}. Change name` : 'Choose a name'}
                  >
                    {username ?? 'Choose a name'}
                    <Pencil className="w-3 h-3 text-zinc-400" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { icon: Layers, tint: 'text-violet-300', title: 'Decks', meta: `${decks.length}/5 saved`, onClick: () => setShowDeckBuilder(true), badge: 0 },
                    { icon: Package, tint: 'text-cyan-300', title: 'Booster packs', meta: 'Buy with SOL', onClick: () => setShowPacksModal(true), badge: 0 },
                    { icon: Gift, tint: 'text-amber-300', title: 'Free packs', meta: freePacks + overlordPacks > 0 ? `${freePacks + overlordPacks} ready to open` : 'Win ranked matches', onClick: () => setShowFreePack(true), badge: freePacks + overlordPacks },
                    { icon: BookOpen, tint: 'text-fuchsia-300', title: 'Collection', meta: `${new Set(collection.filter((c) => c.quantity > 0).map((c) => c.card_id)).size}/${CARDS_DATABASE.length} · ${shards} shards`, onClick: () => setShowCollection(true), badge: 0 },
                    { icon: UserPlus, tint: 'text-emerald-300', title: 'Invite friends', meta: 'Earn free packs and Overlord packs', onClick: () => setShowInvite(true), badge: 0, wide: true },
                  ].map((t) => (
                    <button
                      key={t.title}
                      onClick={t.onClick}
                      className={`relative flex items-center gap-3 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300${"wide" in t && t.wide ? " col-span-2" : ""}`}
                    >
                      <t.icon className={`w-5 h-5 shrink-0 ${t.tint}`} />
                      <span className="min-w-0">
                        <span className="block text-sm font-bold leading-tight">{t.title}</span>
                        <span className="block text-xs text-zinc-400 truncate">{t.meta}</span>
                      </span>
                      {t.badge > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-amber-300 text-zinc-950 text-xs font-black grid place-items-center">
                          {t.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <SocialLinks variant="buttons" />

            <p className="text-xs text-zinc-400 min-h-4" aria-live="polite">
              {statusLine}
            </p>

            <dl className="flex flex-wrap gap-x-8 gap-y-3 pt-2 border-t border-white/10">
              {stats.map((s) => (
                <div key={s.label} className="pt-3">
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="flex items-baseline gap-2">
                    <span className="text-3xl font-black tabular-nums text-amber-300">{s.value}</span>
                    <span className="text-sm text-zinc-400">{s.label}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* The logo is the hero art; its dark edges fade into the page */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex justify-center">
            <div className="relative w-full max-w-[34rem] aspect-square float-slow">
              <div className="absolute inset-10 rounded-full bg-gradient-to-tr from-violet-600/40 to-cyan-400/30 blur-3xl" />
              <Image
                src="/solclash-logo.webp"
                alt="SolClash: three lanes, instant clashes"
                fill
                priority
                sizes="(min-width: 1024px) 34rem, 90vw"
                className="object-contain [mask-image:radial-gradient(closest-side,black_72%,transparent)]"
              />
            </div>
          </div>
        </section>

        {/* Lane showcase */}
        {legends.length === 3 && (
          <section className="mt-16" aria-labelledby="legends-title">
            <h2 id="legends-title" className="text-2xl sm:text-3xl font-black tracking-tight">
              Legends hold the lanes
            </h2>
            <p className="text-zinc-400 mt-2 max-w-xl">
              Legendary cards come only from booster packs. Each one changes how a lane plays out.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
              {legends.map((c, i) => (
                <article
                  key={c.id}
                  className="rounded-3xl border-2 border-dashed border-white/15 bg-white/[0.03] p-5 flex flex-col items-center gap-4 text-center"
                >
                  <div className={i === 1 ? 'float-slow' : ''}>
                    <Card card={c} size="md" />
                  </div>
                  <div>
                    <h3 className="font-bold">{c.name}</h3>
                    <p className="text-sm text-zinc-400 leading-relaxed mt-1 max-w-[16rem]">{c.effect.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* How it works */}
        <section className="mt-20" aria-labelledby="how-title">
          <h2 id="how-title" className="text-2xl sm:text-3xl font-black tracking-tight">
            How a match works
          </h2>
          <ol className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 space-y-2 hover:border-violet-300/40 transition-colors"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 text-zinc-950 font-black">
                  {i + 1}
                </span>
                <h3 className="font-bold pt-1">{s.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Elements and effects */}
        <section className="mt-20 grid lg:grid-cols-12 gap-10" aria-labelledby="effects-title">
          <div className="lg:col-span-4">
            <h2 id="effects-title" className="text-2xl sm:text-3xl font-black tracking-tight">
              Read a card in a glance
            </h2>
            <p className="text-zinc-400 mt-2 leading-relaxed">
              Every card has one element and one effect. Elements matter when you stack the same one on your board.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {elements.map(([name, dot]) => (
                <li
                  key={name}
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm"
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />
                  {name}
                </li>
              ))}
            </ul>
          </div>
          <ul className="lg:col-span-8 grid sm:grid-cols-2 gap-3">
            {effects.map(({ icon: Icon, name, text }) => (
              <li key={name} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <span className="shrink-0 w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-300/25 text-violet-200 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-bold text-sm">{name}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Closing call to action */}
        <section className="mt-20 rounded-3xl border border-violet-300/25 bg-gradient-to-r from-violet-600/20 via-fuchsia-500/10 to-cyan-400/20 p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Your first match takes two minutes</h2>
            <p className="text-zinc-300/80 mt-1">No wallet needed to try it. Connect one to save decks and open packs.</p>
          </div>
          <button onClick={() => setEnteredArena(true)} className={primaryBtn}>
            <Play className="w-5 h-5 fill-zinc-950 group-hover:scale-110 transition" />
            {walletAddress ? 'Enter arena' : 'Play as guest'}
          </button>
        </section>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-5 py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <span>© 2026 SolClash · Devnet beta</span>
        <nav className="flex items-center gap-4" aria-label="Legal">
          <Link href="/terms" className="hover:text-zinc-300 underline-offset-4 hover:underline">Terms</Link>
          <Link href="/privacy" className="hover:text-zinc-300 underline-offset-4 hover:underline">Privacy</Link>
        </nav>
        <SocialLinks />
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
          onPackOpened={(_, updatedCollection) => {
            setCollection(updatedCollection);
            void refreshProfile();
          }}
        />
      )}

      {showFreePack && walletAddress && (
        <FreePackModal
          freePacks={freePacks}
          overlordPacks={overlordPacks}
          onClose={() => setShowFreePack(false)}
          onOpened={() => void refreshProfile()}
        />
      )}

      {showInvite && walletAddress && <ReferralModal onClose={() => setShowInvite(false)} />}

      {showCollection && walletAddress && (
        <CollectionModal
          collection={collection}
          shards={shards}
          onClose={() => setShowCollection(false)}
          onChanged={() => void refreshProfile()}
        />
      )}

      {showTutorial && <TutorialModal onClose={closeTutorial} />}

      {(nameOpen || askName) && (
        <UsernameModal
          current={username}
          onClose={() => setNameOpen(false)}
          onSkip={askName && !nameOpen ? skipName : undefined}
          onSaved={(name) => {
            if (walletAddress) setEconomy((e) => (e ? { ...e, username: name } : e));
          }}
        />
      )}
    </div>
  );
}