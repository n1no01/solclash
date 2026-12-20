'use client';

import { useMusic } from '@/lib/music';
import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Flag, Loader2, Play, Sparkles, Swords, Trophy } from 'lucide-react';
import { DraftPicker, btnPrimary } from '@/components/DraftPicker';
import { PvpArena } from '@/components/PvpArena';
import {
  FOE_NAMES,
  GAUNTLET_DECK_SIZE,
  GAUNTLET_MAX_WINS,
  SHARDS_PER_WIN,
  rewardFor,
} from '@/data/gauntlet';
import type { CardData } from '@/types/game';
import type { GauntletSummary, PvpClientState } from '@/types/pvp';

interface RunClient extends GauntletSummary {
  id: number;
  status: 'draft' | 'battle' | 'between' | 'over';
  picks: string[];
  offer: CardData[];
  deckSize: number;
}
interface GauntletState {
  run: RunClient | null;
  match: PvpClientState | null;
  today: { used: number; limit: number };
  best: number;
}

function Pips({ done, total, tone }: { done: number; total: number; tone: 'win' | 'loss' }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${done} of ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-2.5 ${total > 4 ? 'w-3' : 'w-5'} rounded-full ${
            i < done ? (tone === 'win' ? 'bg-emerald-400' : 'bg-rose-400') : 'bg-white/10'
          }`}
        />
      ))}
    </span>
  );
}

export function GauntletScreen({
  walletAddress,
  onExit,
  onChanged,
}: {
  walletAddress: string;
  onExit: () => void;
  /** Shards or free packs changed (a run was paid out). */
  onChanged: () => void;
}) {
  useMusic('menu');
  const [state, setState] = useState<GauntletState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState<PvpClientState | null>(null);
  const [ended, setEnded] = useState<GauntletSummary | null>(null);

  const apply = useCallback((s: GauntletState) => {
    setState(s);
  }, []);

  const call = useCallback(
    async (url: string, init?: RequestInit) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(url, { cache: 'no-store', ...init });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Try again.');
        apply(data as GauntletState);
        return data as GauntletState;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Network error. Try again.');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [apply]
  );

  useEffect(() => {
    const t = setTimeout(() => void call('/api/gauntlet'), 0);
    return () => clearTimeout(t);
  }, [call]);

  const post = (url: string, body?: unknown) =>
    call(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  /* ---------- a fight is running ---------- */
  if (playing) {
    return (
      <PvpArena
        initial={playing}
        walletAddress={walletAddress}
        playUrl="/api/gauntlet/play"
        matchUrl="/api/gauntlet"
        lobbyLabel="Gauntlet"
        onFinal={(m) => {
          if (m.gauntlet?.over) {
            setEnded(m.gauntlet);
            onChanged();
          }
        }}
        onExit={() => {
          setPlaying(null);
          void call('/api/gauntlet');
        }}
      />
    );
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
            Lobby
          </button>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
            <Flag className="w-6 h-6 text-fuchsia-300" />
            Gauntlet
          </h1>
          <span className="w-16" />
        </div>
        {error && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-200 text-sm px-4 py-3" role="alert">
            {error}
          </div>
        )}
        {children}
      </div>
    </div>
  );

  if (!state) {
    return shell(
      <div className="text-zinc-400 text-sm flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }

  const { run, today } = state;
  const runsLeft = Math.max(0, today.limit - today.used);

  /* ---------- no run: rules, or the result of the run that just ended ---------- */
  if (!run) {
    return shell(
      <>
        {ended && (
          <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-5 text-center space-y-2 banner-in">
            <Trophy className="w-8 h-8 text-amber-300 mx-auto" />
            <h2 className="text-xl font-black text-amber-200">Run complete</h2>
            <p className="text-sm text-zinc-200">
              {ended.wins} {ended.wins === 1 ? 'win' : 'wins'}. You earned{' '}
              <span className="font-black text-amber-200">{ended.shards} shards</span>
              {ended.pack > 0 && (
                <>
                  {' '}and <span className="font-black text-amber-200">a free pack</span> (open it from the home page)
                </>
              )}
              .
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-4">
          <p className="text-sm text-zinc-300 leading-relaxed">
            Build a fresh deck from scratch. You are offered {3} cards at a time, keep one, and repeat {GAUNTLET_DECK_SIZE} times.
            Then fight {GAUNTLET_MAX_WINS} opponents, each a little tougher than the last. The first loss ends the run
            (a draw counts as a loss). It does not change your rating and does not use your collection.
          </p>
          <div className="grid grid-cols-2 gap-2 text-center text-xs">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3">
              <div className="font-black text-amber-300 text-lg">{SHARDS_PER_WIN}</div>shards per win
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3">
              <div className="font-black text-amber-300 text-lg">Free pack</div>for winning all {GAUNTLET_MAX_WINS} fights
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              {runsLeft} of {today.limit} runs left today · Best run: {state.best} {state.best === 1 ? 'win' : 'wins'}
            </p>
            <button onClick={() => void post('/api/gauntlet/start')} disabled={busy || runsLeft === 0} className={btnPrimary}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {runsLeft === 0 ? 'Come back tomorrow' : 'Start a run'}
            </button>
          </div>
        </div>
      </>
    );
  }

  const record = (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs">
      <span className="flex items-center gap-2">
        <span className="text-zinc-400">Wins</span>
        <Pips done={run.wins} total={run.maxWins} tone="win" />
      </span>
      <span className="flex items-center gap-2">
        <span className="text-zinc-400">Losses</span>
        <Pips done={run.losses} total={run.maxLosses} tone="loss" />
      </span>
    </div>
  );

  const giveUp = (
    <button
      onClick={() => {
        if (window.confirm('Give up this run? Your wins so far are paid out, but the run ends.')) void post('/api/gauntlet/abandon').then((s) => s && setEnded(summaryOfAbandon(run)));
      }}
      disabled={busy}
      className="text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-4 cursor-pointer"
    >
      Give up this run
    </button>
  );

  /* ---------- draft ---------- */
  if (run.status === 'draft') {
    return shell(
      <>
        <DraftPicker offer={run.offer} picks={run.picks} busy={busy} onPick={(i) => void post('/api/gauntlet/pick', { index: i })} />
        <div className="text-center">{giveUp}</div>
      </>
    );
  }

  /* ---------- between fights, or a fight waiting to be resumed ---------- */
  const foeName = FOE_NAMES[Math.min(run.stage, FOE_NAMES.length) - 1] ?? 'Challenger';
  const resuming = run.status === 'battle';
  return shell(
    <>
      {record}
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center space-y-3">
        <Swords className="w-8 h-8 text-amber-300 mx-auto" />
        <h2 className="text-xl font-black">
          {resuming ? 'A fight is waiting' : `Next up: ${foeName}`}
        </h2>
        <p className="text-sm text-zinc-400">
          Stage {run.stage} of {run.maxWins}. {run.wins === 0 && run.losses === 0 ? 'Your deck is ready.' : 'Opponents get tougher with every win.'}
        </p>
        <button
          onClick={async () => {
            const s = resuming ? await call('/api/gauntlet') : await post('/api/gauntlet/next');
            if (s?.match) setPlaying(s.match);
          }}
          disabled={busy}
          className={`${btnPrimary} mx-auto`}
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {resuming ? 'Resume the fight' : 'Start the fight'}
        </button>
      </div>
      <div className="text-center">{giveUp}</div>
    </>
  );
}

/** What the player is told after giving up: the same numbers the server paid. */
function summaryOfAbandon(run: RunClient): GauntletSummary {
  const r = rewardFor(run.wins);
  return { ...run, over: true, shards: r.shards, pack: r.pack };
}
