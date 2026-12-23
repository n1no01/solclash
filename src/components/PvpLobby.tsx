'use client';

import { useMusic } from '@/lib/music';
import React, { useCallback, useEffect, useState } from 'react';
import { PvpArena } from '@/components/PvpArena';
import { FactionBadge } from '@/components/FactionBadge';
import type { LeaderboardRow, PvpClientState, PvpOpponent } from '@/types/pvp';
import { ArrowLeft, Bot, Crown, Gift, Loader2, RefreshCw, Share2, Swords, Trophy } from 'lucide-react';


interface Me {
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}

interface Rewards {
  winProgress: number;
  winsNeeded: number;
  weekCount: number;
  weekLimit: number;
  freePacks: number;
}

export function PvpLobby({
  walletAddress,
  shareHandle,
  challengeName,
  onExit,
  foilIds,
}: {
  walletAddress: string;
  /** Username (or wallet) used in the link people get when I challenge them. */
  shareHandle: string;
  /** Opened from a challenge link: the player who challenged me. */
  challengeName?: string | null;
  onExit: () => void;
  /** Cards the player has made foil, shown with the holographic finish in the arena. */
  foilIds?: ReadonlySet<string>;
}) {
  useMusic('menu');
  const [challenged, setChallenged] = useState<PvpOpponent | null>(null);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [rewards, setRewards] = useState<Rewards | null>(null);
  const [opponents, setOpponents] = useState<PvpOpponent[]>([]);
  const [board, setBoard] = useState<LeaderboardRow[]>([]);
  const [active, setActive] = useState<PvpClientState | null>(null);
  const [playing, setPlaying] = useState<PvpClientState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [o, l, m] = await Promise.all([
        fetch('/api/pvp/opponents', { cache: 'no-store' }),
        fetch('/api/pvp/leaderboard', { cache: 'no-store' }),
        fetch('/api/pvp/match', { cache: 'no-store' }),
      ]);
      if (o.ok) {
        const d = await o.json();
        setMe(d.me);
        setRewards(d.rewards);
        setOpponents(d.opponents);
      } else {
        const d = await o.json().catch(() => ({}));
        setError(d.error ?? 'Could not load opponents.');
      }
      if (l.ok) setBoard((await l.json()).leaderboard);
      if (m.ok) setActive((await m.json()).match);
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (!challengeName) return;
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch(`/api/pvp/challenge?name=${encodeURIComponent(challengeName)}`, { cache: 'no-store' });
        const d = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok) setChallenged(d.opponent);
        else setChallengeError(d.error ?? 'Could not open this challenge.');
      } catch {
        if (!cancelled) setChallengeError('Network error. Try again.');
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [challengeName]);

  const shareLink = () => `${window.location.origin}/challenge/${encodeURIComponent(shareHandle)}`;
  const shareOnX = () => {
    const text = 'Think you can beat my SolClash deck? Accept the challenge:';
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareLink())}`, '_blank', 'noopener,noreferrer');
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const challenge = async (defender: string) => {
    setBusy(defender);
    setError(null);
    try {
      const res = await fetch('/api/pvp/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defender }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not start the match.');
      setPlaying(data.match);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the match.');
    } finally {
      setBusy(null);
    }
  };

  if (playing) {
    return (
      <PvpArena
        initial={playing}
        walletAddress={walletAddress}
        foilIds={foilIds}
        onExit={() => {
          setPlaying(null);
          void load();
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#06070d] text-zinc-100 relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/3 w-[44rem] h-[44rem] bg-violet-600/15 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-[34rem] h-[34rem] bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-5 py-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onExit}
            className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg border border-white/10 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Lobby
          </button>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
            <Swords className="w-6 h-6 text-amber-300" />
            Ranked PvP
          </h1>
          <button
            onClick={() => void load()}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {challengeError && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200" role="alert">
            {challengeError}
          </div>
        )}

        {challenged && (
          <div className="rounded-2xl border border-amber-300/50 bg-gradient-to-r from-amber-300/15 to-fuchsia-400/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-200">Challenge from a link</p>
              <p className="text-xl font-black truncate">{challenged.name} challenged you</p>
              <p className="text-xs text-zinc-300 truncate">
                {challenged.deckName} · Rating {challenged.rating} · {challenged.wins}W / {challenged.losses}L
              </p>
            </div>
            <button
              onClick={() => void challenge(challenged.wallet)}
              disabled={busy !== null}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black px-6 py-3 rounded-xl cursor-pointer shrink-0"
            >
              {busy === challenged.wallet ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
              Accept the challenge
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-sm">Challenge a friend</p>
            <p className="text-xs text-zinc-400">Share a link where anyone can try to beat your active deck.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={shareOnX}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Share on X
            </button>
            <button
              onClick={() => void copyLink()}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
            >
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
        </div>

        {me && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Rating', me.rating],
              ['Wins', me.wins],
              ['Losses', me.losses],
              ['Draws', me.draws],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center">
                <div className="text-[10px] font-bold tracking-widest text-zinc-500 uppercase">{label}</div>
                <div className="text-2xl font-black text-amber-300 tabular-nums">{value}</div>
              </div>
            ))}
          </div>
        )}

        {rewards && (
          <div className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.06] p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
            <div className="flex items-center gap-3 min-w-0">
              <Gift className="w-6 h-6 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-sm">Free pack every {rewards.winsNeeded} ranked wins</div>
                <div className="text-xs text-zinc-400">
                  {rewards.weekCount}/{rewards.weekLimit} earned this week
                  {rewards.freePacks > 0 && ` · ${rewards.freePacks} waiting on the home page`}
                </div>
              </div>
            </div>
            <div className="flex-1 flex items-center gap-1.5" aria-label={`${rewards.winProgress} of ${rewards.winsNeeded} wins`}>
              {Array.from({ length: rewards.winsNeeded }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 flex-1 rounded-full ${i < rewards.winProgress ? 'bg-gradient-to-r from-amber-300 to-orange-400' : 'bg-white/10'}`}
                />
              ))}
            </div>
          </div>
        )}

        <p className="text-sm text-zinc-400 leading-relaxed">
          Challenge another player&apos;s active deck or a practice bot. You play every round yourself, the
          defender&apos;s deck plays automatically. The server resolves each round, so results cannot be changed.
          The defender does not need to be online.
        </p>

        {error && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-200 text-sm px-4 py-3">{error}</div>
        )}

        {active && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 flex items-center justify-between gap-3">
            <div className="text-sm">
              <span className="font-bold text-amber-200">Unfinished match</span> vs {active.defender.name} · round{' '}
              {active.round}
            </div>
            <button
              onClick={() => setPlaying(active)}
              className="bg-amber-300 hover:brightness-110 text-zinc-950 font-black px-4 py-2 rounded-xl text-sm cursor-pointer"
            >
              Resume
            </button>
          </div>
        )}

        <div className="grid lg:grid-cols-5 gap-6">
          <section className="lg:col-span-3 space-y-3">
            <h2 className="font-bold text-zinc-200">Opponents</h2>
            {loading && opponents.length === 0 ? (
              <div className="text-zinc-500 text-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading…
              </div>
            ) : (
              opponents.map((o) => (
                <div
                  key={o.wallet}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.07] transition p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={o.bot ? 'font-bold' : 'font-mono font-bold'}>{o.name}</span>
                      {o.bot && (
                        <span className="flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-cyan-400/10 text-cyan-200 border border-cyan-300/25">
                          <Bot className="w-3 h-3" /> Practice
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {o.deckName}
                      {!o.bot && ` · ${o.wins}W / ${o.losses}L`}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] text-zinc-500 uppercase tracking-widest">Rating</div>
                      <div className="font-black text-amber-300 tabular-nums">{o.rating}</div>
                    </div>
                    <button
                      onClick={() => void challenge(o.wallet)}
                      disabled={busy !== null}
                      className="flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black px-4 py-2 rounded-xl text-sm cursor-pointer"
                    >
                      {busy === o.wallet ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
                      Fight
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="lg:col-span-2 space-y-3">
            <h2 className="font-bold text-zinc-200 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-300" /> Leaderboard
            </h2>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] divide-y divide-white/5">
              {board.length === 0 && <div className="p-4 text-sm text-zinc-500">No ranked matches yet.</div>}
              {board.map((r, i) => (
                <div
                  key={r.wallet}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${r.wallet === walletAddress ? 'bg-emerald-400/10' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-zinc-500 font-bold">
                      {i === 0 ? <Crown className="w-4 h-4 text-amber-300 inline" /> : i + 1}
                    </span>
                    <span className="font-mono truncate">{r.name}</span>
                    <FactionBadge faction={r.faction} className="hidden sm:inline-flex shrink-0" />
                    {r.title && <span className="hidden md:inline truncate text-[11px] font-bold text-amber-300/80">{r.title}</span>}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-black text-amber-300 tabular-nums">{r.rating}</span>
                    <span className="text-xs text-zinc-500 ml-2">
                      {r.wins}-{r.losses}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
