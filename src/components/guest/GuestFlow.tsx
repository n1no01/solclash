'use client';

import { useMusic } from '@/lib/music';
import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Flag, Gift, Lock, Package, Play, ScrollText, Settings, Swords, Trophy } from 'lucide-react';
import { SettingsModal } from '@/components/SettingsModal';
import { BattleArena } from '@/components/BattleArena';
import { buildGuidedScript } from '@/data/guided';
import { ConnectCta } from './ConnectCta';
import { GuestGauntlet } from './GuestGauntlet';
import { RewardReveal } from './RewardReveal';

type View = 'guided' | 'reward' | 'menu' | 'gauntlet' | 'quick';
const FLAG = 'solclash_guest_done';

function seenIntro(): boolean {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}

const LOCKED = [
  { icon: Trophy, title: 'Ranked PvP', text: 'Climb the ladder against real decks.' },
  { icon: Package, title: 'Booster packs', text: 'Open packs and craft the cards you want.' },
  { icon: BookOpen, title: 'Your own decks', text: 'Build and save up to 5 decks of 20.' },
  { icon: ScrollText, title: 'Daily quests', text: 'Earn shards and free packs every day.' },
];

/**
 * What someone sees when they press "Play as guest": a menu to choose from (a short guided match, the Gauntlet,
 * a quick match), a taste of a pack after the guided match, and a clear, honest reason to connect a wallet.
 */
export function GuestFlow({
  walletAddress,
  signing,
  signInReady,
  signInError,
  onSignIn,
  onExit,
}: {
  walletAddress: string | null;
  signing: boolean;
  signInReady: boolean;
  signInError: string | null;
  onSignIn: () => void;
  onExit: () => void;
}) {
  useMusic('menu');
  const [view, setView] = useState<View>('menu');
  // Has the guided match been won on this device? It decides which mode the menu recommends.
  const [done, setDone] = useState(seenIntro);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [script] = useState(() => buildGuidedScript());
  const cta = { walletAddress, signing, signInReady, signInError, onSignIn };

  if (view === 'guided') {
    return (
      <BattleArena
        walletAddress={null}
        script={script}
        finishLabel="Claim your reward"
        onFinish={() => {
          try {
            localStorage.setItem(FLAG, '1');
          } catch {
            /* storage unavailable: the welcome pack cannot be remembered */
          }
          setDone(true);
          setView('reward');
        }}
        onDisconnectOrExit={() => setView('menu')}
      />
    );
  }
  if (view === 'quick') {
    return <BattleArena walletAddress={null} onDisconnectOrExit={() => setView('menu')} />;
  }
  if (view === 'gauntlet') {
    return <GuestGauntlet onExit={() => setView('menu')} cta={cta} />;
  }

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
            Home
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-zinc-300">Guest</span>
          </div>
        </div>
        {children}
      </div>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );

  if (view === 'reward') {
    return shell(
      <>
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-black tracking-tight text-amber-200">Victory!</h1>
          <p className="text-sm text-zinc-300">You won your first match. Here is a reward pack.</p>
        </div>
        <RewardReveal />
        <div className="rounded-2xl border border-emerald-300/30 bg-emerald-400/[0.07] p-5 space-y-3">
          <div className="flex items-start gap-3">
            <Gift className="w-6 h-6 text-emerald-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Connect a wallet and a free pack is added to your account.</p>
              <p className="text-sm text-zinc-300">
                You also get your own decks, ranked PvP, daily quests and crafting. It is free on devnet.
              </p>
            </div>
          </div>
          <ConnectCta {...cta} />
        </div>
        <div className="text-center">
          <button onClick={() => setView('menu')} className="text-sm text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer">
            Keep playing as a guest
          </button>
        </div>
      </>
    );
  }

  // menu: the mode to try first is the large card. New players are pointed to the guided match, which also earns the welcome pack.
  const guided = {
    view: 'guided' as const,
    icon: Play,
    tint: 'text-cyan-300',
    title: done ? 'Replay the guided match' : 'Guided match',
    text: done
      ? 'A 3 round walkthrough of lanes, elements and effects.'
      : 'Learn lanes, elements and effects in 3 short rounds. Win it to earn a free pack.',
  };
  const gauntlet = {
    view: 'gauntlet' as const,
    icon: Flag,
    tint: 'text-fuchsia-300',
    title: 'Gauntlet',
    text: 'Draft a fresh deck, one card out of three, then beat 5 opponents. About 10 minutes.',
  };
  const quick = {
    view: 'quick' as const,
    icon: Swords,
    tint: 'text-amber-300',
    title: 'Quick match',
    text: 'One match with the starter deck against a bot.',
  };
  const modes = done ? [gauntlet, quick, guided] : [guided, gauntlet, quick];

  return shell(
    <>
      <div className="space-y-1">
        <h1 className="text-3xl font-black tracking-tight">Pick a mode</h1>
        <p className="text-sm text-zinc-400">No wallet needed for these. Nothing is saved.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {modes.map((m, i) => (
          <button
            key={m.view}
            onClick={() => setView(m.view)}
            className={
              i === 0
                ? 'text-left rounded-2xl border border-fuchsia-300/40 bg-gradient-to-br from-fuchsia-500/15 to-violet-500/10 hover:from-fuchsia-500/25 p-5 transition cursor-pointer sm:col-span-2'
                : 'text-left rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.07] p-4 transition cursor-pointer'
            }
          >
            <span className={`flex items-center gap-2 ${i === 0 ? 'font-black text-lg' : 'font-bold'}`}>
              <m.icon className={`w-5 h-5 ${m.tint}`} /> {m.title}
              {i === 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-300/20 text-fuchsia-100 border border-fuchsia-300/30">
                  {done ? 'Best next pick' : 'Start here'}
                </span>
              )}
            </span>
            <span className={`block text-sm mt-1 ${i === 0 ? 'text-zinc-300' : 'text-zinc-400'}`}>{m.text}</span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
        <p className="text-sm font-bold">With a wallet you also get</p>
        <ul className="grid sm:grid-cols-2 gap-2">
          {LOCKED.map((l) => (
            <li key={l.title} className="flex items-start gap-2.5 rounded-xl bg-white/[0.04] border border-white/10 p-3">
              <l.icon className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <span className="text-sm">
                <span className="flex items-center gap-1.5 font-bold">
                  {l.title} <Lock className="w-3 h-3 text-zinc-500" />
                </span>
                <span className="text-zinc-400 text-xs">{l.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-emerald-300/30 bg-emerald-400/[0.07] p-5 space-y-3">
        <p className="font-bold">Save your progress</p>
        <p className="text-sm text-zinc-300">Connect a wallet to start collecting. A free pack is waiting for you.</p>
        <ConnectCta {...cta} />
      </div>
    </>
  );
}
