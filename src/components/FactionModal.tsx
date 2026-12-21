'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { FACTIONS } from '@/data/lore';
import { ELEMENT_COLOR } from '@/lib/elements';
import { FACTION_COOLDOWN_DAYS } from '@/lib/faction';

interface FactionModalProps {
  current: string | null;
  /** Set when the faction cannot change yet (ISO date). */
  lockedUntil: string | null;
  onClose: () => void;
  onSaved: (faction: string) => void;
}

export function FactionModal({ current, lockedUntil, onClose, onSaved }: FactionModalProps) {
  const [picked, setPicked] = useState<string | null>(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = lockedUntil !== null;
  const unchanged = picked === current;

  const save = async () => {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/faction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ faction: picked }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not save the faction.');
      onSaved(data.faction as string);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the faction.');
    } finally {
      setBusy(false);
    }
  };

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-start sm:items-center justify-center z-[200] p-3 sm:p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="faction-title">
      <div className="relative bg-zinc-900 text-zinc-100 border border-white/15 rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl space-y-5 my-auto">
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
        <div className="pr-10">
          <h2 id="faction-title" className="text-2xl font-black tracking-tight">{current ? 'Your faction' : 'Choose your faction'}</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Six factions fight over the shards of the Source. Your banner shows next to your name on the leaderboard. It changes nothing in the game rules, and you can switch once every {FACTION_COOLDOWN_DAYS} days.
          </p>
        </div>

        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FACTIONS.map((f) => {
            const color = ELEMENT_COLOR[f.element];
            const on = picked === f.element;
            return (
              <li key={f.element}>
                <button
                  onClick={() => !locked && setPicked(f.element)}
                  disabled={locked && !on}
                  aria-pressed={on}
                  className="w-full h-full text-left rounded-2xl border p-4 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  style={{ borderColor: on ? color : 'rgba(255,255,255,0.1)', background: on ? `${color}22` : 'rgba(255,255,255,0.03)', boxShadow: on ? `0 0 24px ${color}44` : undefined }}
                >
                  <span className="flex items-center gap-2 font-black">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                    {f.name}
                  </span>
                  <span className="block text-sm italic mt-1" style={{ color }}>“{f.line}”</span>
                  <span className="block text-xs text-zinc-400 leading-relaxed mt-2">{f.text}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={save}
            disabled={busy || !picked || unchanged || locked}
            className="flex items-center justify-center gap-2 font-bold px-6 py-3 rounded-xl bg-cyan-400/20 hover:bg-cyan-400/30 border border-cyan-300/40 text-cyan-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : current ? 'Switch faction' : 'Join faction'}
          </button>
          <a href="/lore" className="text-sm text-zinc-400 hover:text-white underline underline-offset-4">Read the story</a>
          <p className="text-xs text-amber-300 min-h-4" role="status">
            {error ?? (locked ? `You can change your faction again on ${lockedUntil!.slice(0, 10)}.` : '')}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
