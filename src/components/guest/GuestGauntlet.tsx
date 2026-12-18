'use client';

import React, { useState } from 'react';
import { ArrowLeft, Flag, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { BattleArena } from '@/components/BattleArena';
import { DraftPicker, btnPrimary } from '@/components/DraftPicker';
import { CARDS_DATABASE } from '@/data/cards';
import { FOE_NAMES, GAUNTLET_DECK_SIZE, GAUNTLET_MAX_WINS, SHARDS_PER_WIN, rewardFor } from '@/data/gauntlet';
import { buildFoeDeck, makeOffer } from '@/lib/draft';
import type { CardData } from '@/types/game';
import { ConnectCta } from './ConnectCta';

type CtaProps = React.ComponentProps<typeof ConnectCta>;

const toCards = (ids: string[]): CardData[] =>
  ids.map((id) => CARDS_DATABASE.find((c) => c.id === id)).filter((c): c is CardData => Boolean(c));

/**
 * The Gauntlet for people without a wallet. Everything lives in this browser tab: no rewards,
 * but the same draft and the same chain of fights as the real one.
 */
export function GuestGauntlet({ onExit, cta }: { onExit: () => void; cta: CtaProps }) {
  type Phase = 'draft' | 'between' | 'fight' | 'over';
  const [phase, setPhase] = useState<Phase>('draft');
  const [picks, setPicks] = useState<string[]>([]);
  const [offer, setOffer] = useState<CardData[]>(() => toCards(makeOffer([])));
  const [deck, setDeck] = useState<CardData[] | undefined>(undefined);
  const [foe, setFoe] = useState<CardData[] | undefined>(undefined);
  const [wins, setWins] = useState(0);
  const [lost, setLost] = useState(false);

  const stage = Math.min(wins + 1, GAUNTLET_MAX_WINS);
  const foeName = FOE_NAMES[stage - 1] ?? 'Challenger';

  const restart = () => {
    setPhase('draft');
    setPicks([]);
    setOffer(toCards(makeOffer([])));
    setDeck(undefined);
    setFoe(undefined);
    setWins(0);
    setLost(false);
  };

  const pick = (i: number) => {
    const id = offer[i]?.id;
    if (!id) return;
    const next = [...picks, id];
    setPicks(next);
    if (next.length >= GAUNTLET_DECK_SIZE) {
      setDeck(toCards(next));
      setPhase('between');
    } else {
      setOffer(toCards(makeOffer(next)));
    }
  };

  if (phase === 'fight' && deck && foe) {
    return (
      <BattleArena
        key={`fight-${stage}`}
        walletAddress={null}
        activeDeckCards={deck}
        foeDeck={foe}
        foeName={foeName}
        locked
        finishLabel="Continue"
        onFinish={(result) => {
          if (result === 'win') {
            const w = wins + 1;
            setWins(w);
            if (w >= GAUNTLET_MAX_WINS) setPhase('over');
            else setPhase('between');
          } else {
            setLost(true);
            setPhase('over');
          }
        }}
        onDisconnectOrExit={() => {
          setLost(true);
          setPhase('over');
        }}
      />
    );
  }

  const earned = rewardFor(wins);
  const shell = (children: React.ReactNode) => (
    <div className="min-h-dvh w-full bg-[#06070d] text-zinc-100 relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/3 w-[44rem] h-[44rem] bg-violet-600/15 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-[34rem] h-[34rem] bg-amber-500/10 rounded-full blur-3xl" />
      </div>
      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-5 py-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onExit}
            className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg border border-white/10 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Menu
          </button>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
            <Flag className="w-6 h-6 text-fuchsia-300" />
            Gauntlet
          </h1>
          <span className="w-16" />
        </div>
        {children}
      </div>
    </div>
  );

  if (phase === 'draft') {
    return shell(
      <>
        <p className="text-sm text-zinc-300">
          Build a deck from scratch: keep one card out of three, {GAUNTLET_DECK_SIZE} times. Then fight {GAUNTLET_MAX_WINS} opponents.
          The first loss ends the run.
        </p>
        <DraftPicker offer={offer} picks={picks} onPick={pick} />
      </>
    );
  }

  if (phase === 'between') {
    return shell(
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center space-y-3">
        <Sparkles className="w-8 h-8 text-amber-300 mx-auto" />
        <h2 className="text-xl font-black">{wins === 0 ? 'Your deck is ready' : `Win ${wins} of ${GAUNTLET_MAX_WINS}`}</h2>
        <p className="text-sm text-zinc-400">
          Next up: {foeName}. Fight {stage} of {GAUNTLET_MAX_WINS}.
        </p>
        <button
          onClick={() => {
            setFoe(toCards(buildFoeDeck(stage)));
            setPhase('fight');
          }}
          className={`${btnPrimary} mx-auto`}
        >
          <Play className="w-4 h-4" />
          Start the fight
        </button>
      </div>
    );
  }

  // over
  return shell(
    <>
      <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-6 text-center space-y-2 banner-in">
        <Trophy className="w-8 h-8 text-amber-300 mx-auto" />
        <h2 className="text-xl font-black text-amber-200">
          {wins >= GAUNTLET_MAX_WINS ? 'Perfect run!' : lost ? 'Run over' : 'Run complete'}
        </h2>
        <p className="text-sm text-zinc-200">
          {wins} of {GAUNTLET_MAX_WINS} fights won.
        </p>
        <p className="text-sm text-amber-100">
          With a wallet this run would have paid <span className="font-black">{earned.shards} shards</span>
          {earned.pack > 0 && <> and <span className="font-black">a free pack</span></>}
          {earned.shards === 0 && ` (${SHARDS_PER_WIN} per win)`}.
        </p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-3">
        <p className="text-sm font-bold">Keep your wins next time</p>
        <ConnectCta {...cta} />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button onClick={restart} className={btnPrimary}>
          <RotateCcw className="w-4 h-4" />
          Try another run
        </button>
        <button
          onClick={onExit}
          className="px-5 py-3 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
        >
          Back to the menu
        </button>
      </div>
    </>
  );
}
