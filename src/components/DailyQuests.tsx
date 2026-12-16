'use client';

import { sfx } from '@/lib/sound';
import React, { useEffect, useState } from 'react';
import { CalendarCheck, Check, Gift } from 'lucide-react';

interface Quest {
  slot: number;
  id: string;
  title: string;
  target: number;
  progress: number;
  reward: number;
  done: boolean;
  claimed: boolean;
}

interface QuestsState {
  quests: Quest[];
  bonus: { packs: number; claimable: boolean; claimed: boolean };
  resetsInSeconds: number;
}

function resetLabel(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** Today's three quests. They are created by the server every day, so there is nothing to update by hand. */
export function DailyQuests({ onCollected }: { onCollected: () => void }) {
  const [state, setState] = useState<QuestsState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const res = await fetch('/api/quests', { cache: 'no-store' });
        if (!res.ok || off) return;
        setState(await res.json());
      } catch {
        /* the next visit will try again */
      }
    })();
    return () => {
      off = true;
    };
  }, []);

  const collect = async (key: string, body: { slot: number } | { bonus: true }) => {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch('/api/quests/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not collect.');
      setState(data);
      sfx('coin');
      onCollected();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not collect.');
    } finally {
      setBusy(null);
    }
  };

  if (!state) return null;
  const readyCount = state.quests.filter((q) => q.done && !q.claimed).length + (state.bonus.claimable ? 1 : 0);

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-3" aria-label="Daily quests">
      <div className="flex items-center justify-between px-1 pb-2">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <CalendarCheck className="w-4 h-4 text-amber-300" />
          Daily quests
          {readyCount > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-amber-300 text-zinc-950 text-xs font-black grid place-items-center">{readyCount}</span>
          )}
        </h2>
        <p className="text-xs text-zinc-400">New quests in {resetLabel(state.resetsInSeconds)}</p>
      </div>

      <ul className="space-y-2">
        {state.quests.map((q) => (
          <li key={q.slot} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className={`text-sm font-bold leading-tight ${q.claimed ? 'text-zinc-500 line-through' : ''}`}>{q.title}</p>
                <p className="text-xs text-zinc-400">{q.reward} shards</p>
              </div>
              {q.claimed ? (
                <Check className="w-5 h-5 text-emerald-300 shrink-0" aria-label="Collected" />
              ) : q.done ? (
                <button
                  onClick={() => void collect(`q${q.slot}`, { slot: q.slot })}
                  disabled={busy !== null}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-300 text-zinc-950 text-xs font-black hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  Collect
                </button>
              ) : (
                <span className="shrink-0 text-xs font-bold text-zinc-300">
                  {q.progress}/{q.target}
                </span>
              )}
            </div>
            {!q.done && (
              <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-violet-400 to-cyan-300" style={{ width: `${(q.progress / q.target) * 100}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2.5">
        <p className="flex items-center gap-2 text-xs text-amber-100">
          <Gift className="w-4 h-4 shrink-0" />
          {state.bonus.claimed ? 'Bonus free pack collected' : 'Collect all 3 for a bonus free pack'}
        </p>
        {state.bonus.claimable && (
          <button
            onClick={() => void collect('bonus', { bonus: true })}
            disabled={busy !== null}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-300 text-zinc-950 text-xs font-black hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            Collect
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-amber-300" role="alert">{error}</p>}
    </section>
  );
}
