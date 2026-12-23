"use client";

import { useMusic } from '@/lib/music';
import React from "react";
import { Heart, Shield, Skull, TrendingUp, TrendingDown, Link2, Crosshair, Droplets, Flame, KeyRound, Play, HelpCircle } from "lucide-react";
import { Card } from "@/components/Card";
import { CardFan, pickShowcase } from "./CardFan";
import { ElementWheel, MATCHUPS } from "./ElementWheel";
import { ELEMENT_COLOR } from "@/lib/elements";
import { ELEMENT_BONUS } from "@/lib/BattleEngine";
import { CARDS_DATABASE } from "@/data/cards";
import type { CardData } from "@/types/game";
import { LORE_TAGLINE, FACTIONS } from "@/data/lore";
import Link from "next/link";

const PRIMARY_BTN =
  "group flex items-center gap-2.5 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 hover:brightness-110 text-zinc-950 font-black px-8 py-4 rounded-2xl text-base transition cursor-pointer shadow-[0_0_44px_rgba(245,158,11,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300";

const stats = [
  { value: CARDS_DATABASE.length, label: "cards to collect" },
  { value: 6, label: "elements" },
  { value: 6, label: "rounds per match" },
];

const elements: Array<[string, string]> = [
  ["Fire", "bg-orange-400"],
  ["Water", "bg-sky-400"],
  ["Earth", "bg-amber-600"],
  ["Wind", "bg-emerald-400"],
  ["Light", "bg-yellow-200"],
  ["Dark", "bg-violet-500"],
];

const effects = [
  { icon: Crosshair, name: "Pierce", text: "Winning a lane also hits the opponent for bonus life points." },
  { icon: Heart, name: "Heal", text: "Restores your life points before combat." },
  { icon: Droplets, name: "Drain", text: "Takes life points from the opponent and gives them to you." },
  { icon: Shield, name: "Shield", text: "Blocks one destruction or one lost clash." },
  { icon: TrendingUp, name: "Boost", text: "Adds ATK to every card you have on the board." },
  { icon: Skull, name: "Destroy", text: "Removes the card in front of it before the clash." },
  { icon: TrendingDown, name: "Weaken", text: "Lowers the ATK of the card in front of it." },
  { icon: Link2, name: "Synergy", text: "Gains ATK for every other card of its element on your side." },
  { icon: Shield, name: "Reflect", text: "If this card loses its clash, the winner's owner takes extra damage." },
  { icon: TrendingUp, name: "Rally", text: "Cards in the lanes next to it gain ATK." },
  { icon: Skull, name: "Silence", text: "Cancels the effect of the card in front of it for the round." },
  { icon: Flame, name: "Comeback", text: "Gains ATK while you have fewer life points than your opponent." },
];

const steps = [
  { title: "Build your deck", text: "You start with 12 different cards (10 Common, 2 Rare). Save up to 5 decks of 20, with at most 2 copies of any card." },
  { title: "Place cards in three lanes", text: "Effects fire left to right, then each lane clashes on ATK. The higher ATK wins the lane and the difference hits life points." },
  { title: "Open packs", text: "Pay in devnet SOL. The server checks the transaction on-chain and the cards land in your collection. Epic and Legendary cards come only from packs." },
  { title: "Climb the ranked ladder", text: "Challenge other players’ decks while they are offline. Every win raises your rating and moves you up the leaderboard." },
];

interface LandingProps {
  /** Connected wallet that has not signed in yet, or null. */
  signedInWallet: string | null;
  signingIn: boolean;
  signInReady: boolean;
  signInError: string | null;
  challenge: string | null;
  onPlayGuest: () => void;
  onSignIn: () => void;
  onTutorial: () => void;
}

/** The front page for guests and for wallets that have not signed in yet. */
export function Landing({ signedInWallet, signingIn, signInReady, signInError, challenge, onPlayGuest, onSignIn, onTutorial }: LandingProps) {
  useMusic('menu');
  // One legendary per lane for the showcase: different elements, so the lanes look different.
  const legends: CardData[] = [];
  for (const c of CARDS_DATABASE) {
    if (c.rarity === "LEGENDARY" && !legends.some((l) => l.element === c.element)) legends.push(c);
    if (legends.length === 3) break;
  }
  const fan = pickShowcase(CARDS_DATABASE.filter((c) => c.rarity === "LEGENDARY" || c.rarity === "EPIC"), 5);

  return (
    <>
        {/* Hero */}
        <section className="grid lg:grid-cols-12 gap-10 items-center min-h-[64vh]">
          <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
            <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-none -skew-x-3">
              Six elements.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-orange-400">
                 One shattered Cradle.
              </span>
            </h1>
            <p className="text-zinc-200 text-base max-w-md leading-relaxed italic">
              {LORE_TAGLINE}{" "}
              <Link href="/lore" className="not-italic text-amber-300 underline underline-offset-4 whitespace-nowrap">Read the story</Link>
            </p>
            <p className="text-zinc-300/90 text-lg max-w-md leading-relaxed">
              A three-lane card battler on Solana. Win the lanes and drain your opponent&apos;s life points before round six.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button onClick={onPlayGuest} className={PRIMARY_BTN}>
                <Play className="w-5 h-5 fill-zinc-950 group-hover:scale-110 transition" />
                {signedInWallet ? "Enter arena" : "Play as guest"}
              </button>
              {signedInWallet && (
                <button
                  onClick={onSignIn}
                  disabled={signingIn || !signInReady}
                  className="flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/25 text-zinc-50 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  {signingIn ? "Waiting for signature…" : "Sign in with wallet"}
                </button>
              )}
              <button
                onClick={onTutorial}
                className="flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white underline-offset-4 hover:underline px-2 py-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <HelpCircle className="w-4 h-4" />
                How to play
              </button>
            </div>

            {challenge && (
              <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 max-w-md text-sm" role="status">
                <p className="font-bold text-amber-200">You have been challenged!</p>
                <p className="text-zinc-300 mt-1">
                  Connect your wallet and sign in to fight {challenge.length > 20 ? `${challenge.slice(0, 4)}…${challenge.slice(-4)}` : challenge}.
                </p>
              </div>
            )}

            <p className="text-xs text-zinc-400 min-h-4" aria-live="polite">
              {signedInWallet
                ? (signInError ?? "Sign the free message in your wallet to load your collection.")
                : "Connect a wallet (top right) to save decks, open packs and play ranked."}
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

          <div className="lg:col-span-6 order-1 lg:order-2">
            <CardFan cards={fan} />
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
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 space-y-2 hover:border-amber-300/40 transition-colors"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-zinc-950 font-black">
                  {i + 1}
                </span>
                <h3 className="font-bold pt-1">{s.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Element circle */}
        {/* The world */}
        <section className="mt-20 relative overflow-hidden rounded-3xl border border-white/10" aria-labelledby="world-title">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/story-map.webp" alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#05050d] via-[#05050d]/80 to-transparent" />
          <div className="relative p-8 sm:p-12 max-w-xl space-y-4">
            <h2 id="world-title" className="text-2xl sm:text-3xl font-black tracking-tight">A world to cross</h2>
            <p className="text-zinc-300 leading-relaxed">
              Play the Story solo: seven chapters, six realms, a boss in each, and an ending that is yours to choose.
            </p>
            <Link href="/lore#world" className="inline-block text-sm font-bold text-amber-300 underline underline-offset-4">Explore the world</Link>
          </div>
        </section>

        <section className="mt-20 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center" aria-labelledby="wheel-title">
          <div className="lg:col-span-5 space-y-4">
            <h2 id="wheel-title" className="text-2xl sm:text-3xl font-black tracking-tight">
              Every element beats one and loses to one
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              Put a card in front of the element it beats and it fights with +{Math.round(ELEMENT_BONUS * 100)}% ATK in that lane.
              The round log says when an edge decided a clash, so you can plan your lanes around it.
            </p>
            <ul className="grid grid-cols-2 gap-2 pt-1">
              {MATCHUPS.map(({ winner, loser }) => (
                <li key={winner} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: ELEMENT_COLOR[winner] }} />
                  <span>
                    {winner.charAt(0) + winner.slice(1).toLowerCase()}
                    <span className="text-zinc-500"> beats </span>
                    {loser.charAt(0) + loser.slice(1).toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-zinc-500">A direct strike into an empty lane gets no bonus.</p>
          </div>
          <div className="lg:col-span-7">
            <ElementWheel className="w-full max-w-[36rem] mx-auto" />
          </div>
        </section>

        {/* Elements and effects */}
        <section className="mt-20 grid lg:grid-cols-12 gap-10" aria-labelledby="effects-title">
          <div className="lg:col-span-4">
            <h2 id="effects-title" className="text-2xl sm:text-3xl font-black tracking-tight">
              Read a card in a glance
            </h2>
            <p className="text-zinc-400 mt-2 leading-relaxed">
              Every card has one element and one effect. Elements matter twice: the right matchup adds ATK in a lane, and stacking one element powers up Synergy cards.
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
                <span className="shrink-0 w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-300/25 text-amber-200 flex items-center justify-center">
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

        {/* Factions */}
        <section className="mt-20" aria-labelledby="factions-title">
          <h2 id="factions-title" className="text-2xl sm:text-3xl font-black tracking-tight">Six factions fight over the shards</h2>
          <ul className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FACTIONS.map((f) => (
              <li key={f.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" style={{ borderLeftColor: ELEMENT_COLOR[f.element], borderLeftWidth: 3 }}>
                <h3 className="font-bold">{f.name}</h3>
                <p className="text-sm text-zinc-400 mt-1">{f.line}</p>
              </li>
            ))}
          </ul>
          <Link href="/lore" className="inline-block mt-4 text-sm text-amber-300 underline underline-offset-4">Read the full story</Link>
        </section>

        {/* Closing call to action */}
        <section className="mt-20 rounded-3xl border border-amber-300/25 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-300/10 p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Your first match takes two minutes</h2>
            <p className="text-zinc-300/80 mt-1">No wallet needed to try it. Connect one to save decks and open packs.</p>
          </div>
          <button onClick={onPlayGuest} className={PRIMARY_BTN}>
            <Play className="w-5 h-5 fill-zinc-950 group-hover:scale-110 transition" />
            {signedInWallet ? 'Enter arena' : 'Play as guest'}
          </button>
        </section>
    </>
  );
}
