'use client';

import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Card } from '@/components/Card';
import { CardInspector } from '@/components/arena/ArenaShell';
import { CARDS_DATABASE } from '@/data/cards';
import { GAUNTLET_DECK_SIZE } from '@/data/gauntlet';
import type { CardData } from '@/types/game';

const ELEMENT_DOT: Record<string, string> = {
  FIRE: 'bg-rose-400',
  WATER: 'bg-cyan-400',
  EARTH: 'bg-emerald-400',
  WIND: 'bg-teal-300',
  LIGHT: 'bg-amber-300',
  DARK: 'bg-purple-400',
};

export const btnPrimary =
  'flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:brightness-110 disabled:opacity-40 text-zinc-950 font-black px-6 py-3 rounded-xl text-sm transition cursor-pointer';

/**
 * Draft step shared by the Gauntlet (server) and the guest Gauntlet (browser):
 * three offered cards, details of the selected one, a take button and the deck so far.
 */
export function DraftPicker({
  offer,
  picks,
  busy = false,
  onPick,
}: {
  offer: CardData[];
  /** Card ids taken so far. */
  picks: string[];
  busy?: boolean;
  onPick: (index: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [showDeck, setShowDeck] = useState(false);
  const sel = selected !== null ? offer[selected] : null;
  const grouped = new Map<string, number>();
  for (const id of picks) grouped.set(id, (grouped.get(id) ?? 0) + 1);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold">
          Pick a card <span className="text-amber-300 tabular-nums">{picks.length + 1}</span>
          <span className="text-zinc-500">/{GAUNTLET_DECK_SIZE}</span>
        </p>
        <div className="h-2 flex-1 max-w-48 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-fuchsia-400 to-amber-300" style={{ width: `${(picks.length / GAUNTLET_DECK_SIZE) * 100}%` }} />
        </div>
      </div>

      <div className="flex flex-col short:flex-row gap-4 short:items-start">
        <div className="grid grid-cols-3 gap-2 sm:gap-4 justify-items-center short:shrink-0">
          {offer.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setSelected(i)}
              className={`rounded-2xl p-1 transition cursor-pointer ${selected === i ? 'bg-amber-300/15 ring-2 ring-amber-300' : 'hover:bg-white/5'}`}
              aria-label={`Select ${c.name}`}
              aria-pressed={selected === i}
            >
              <Card card={c} size="sm" className="!w-[27vw] !h-auto aspect-[28/40] sm:!w-28 short:!w-24" />
            </button>
          ))}
        </div>
        <div className="flex-1 space-y-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 min-h-[6.5rem]">
            <CardInspector card={sel} />
          </div>
          <button
            onClick={() => {
              if (selected === null) return;
              onPick(selected);
              setSelected(null);
            }}
            disabled={busy || selected === null}
            className={`${btnPrimary} w-full`}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {selected === null ? 'Tap a card to choose' : 'Take this card'}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
        <button
          onClick={() => setShowDeck((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold cursor-pointer"
          aria-expanded={showDeck}
        >
          <span>Your deck so far ({picks.length})</span>
          <span className="text-xs text-zinc-400">{showDeck ? 'Hide' : 'Show'}</span>
        </button>
        {showDeck && (
          <ul className="px-4 pb-4 flex flex-wrap gap-1.5">
            {picks.length === 0 && <li className="text-xs text-zinc-500">Nothing yet.</li>}
            {[...grouped.entries()].map(([id, n]) => {
              const c = CARDS_DATABASE.find((x) => x.id === id);
              if (!c) return null;
              return (
                <li key={id} className="flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/10 px-2 py-1 text-xs">
                  <span className={`w-2 h-2 rounded-full ${ELEMENT_DOT[c.element]}`} />
                  {c.name}
                  {n > 1 && <span className="text-amber-300 font-bold">×{n}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
