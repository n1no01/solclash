'use client';

import React, { useMemo, useState } from 'react';
import { CARDS_DATABASE } from '@/data/cards';
import { CRAFT_COST, MAX_COPIES_OWNED, SHARD_VALUE } from '@/data/economy';
import type { CardData, Rarity } from '@/types/game';
import { Card } from './Card';
import { Gem, Loader2, Search, X } from 'lucide-react';

type Filter = 'ALL' | 'MISSING' | Rarity;
const RARITY_ORDER: Record<Rarity, number> = { COMMON: 0, RARE: 1, EPIC: 2, LEGENDARY: 3 };

interface CraftModalProps {
  collection: Array<{ card_id: string; quantity: number }>;
  shards: number;
  onClose: () => void;
  /** Called after a card is crafted so the page can refresh the collection and balances. */
  onCrafted: () => void;
}

export function CraftModal({ collection, shards, onClose, onCrafted }: CraftModalProps) {
  const [filter, setFilter] = useState<Filter>('MISSING');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [balance, setBalance] = useState(shards);
  const [owned, setOwned] = useState<Record<string, number>>(
    Object.fromEntries(collection.map((c) => [c.card_id, c.quantity]))
  );

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...CARDS_DATABASE]
      .filter((c) => {
        if (filter === 'MISSING' && (owned[c.id] ?? 0) >= MAX_COPIES_OWNED) return false;
        if (filter !== 'ALL' && filter !== 'MISSING' && c.rarity !== filter) return false;
        if (q && !c.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity] || a.name.localeCompare(b.name));
  }, [filter, query, owned]);

  const craft = async (card: CardData) => {
    setBusyId(card.id);
    setMessage(null);
    try {
      const res = await fetch('/api/craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not craft the card.');
      setBalance(data.economy.shards);
      setOwned(Object.fromEntries((data.collection as Array<{ card_id: string; quantity: number }>).map((c) => [c.card_id, c.quantity])));
      setMessage({ ok: true, text: `Crafted ${card.name}.` });
      onCrafted();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not craft the card.' });
    } finally {
      setBusyId(null);
    }
  };

  const filters: Array<[Filter, string]> = [
    ['MISSING', 'Missing'],
    ['ALL', 'All'],
    ['COMMON', 'Common'],
    ['RARE', 'Rare'],
    ['EPIC', 'Epic'],
    ['LEGENDARY', 'Legendary'],
  ];

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-5xl w-full max-h-[92dvh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between gap-3 p-5 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <Gem className="w-5 h-5 text-cyan-300 shrink-0" />
            <h2 className="text-xl font-black">Craft cards</h2>
            <span className="ml-2 text-sm font-bold text-cyan-200 bg-cyan-400/10 border border-cyan-300/25 rounded-full px-3 py-1 tabular-nums">
              {balance} shards
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4 space-y-3">
          <p className="text-xs text-zinc-400 leading-relaxed">
            You keep up to {MAX_COPIES_OWNED} copies of each card. Every extra copy turns into shards:{' '}
            Common {SHARD_VALUE.COMMON}, Rare {SHARD_VALUE.RARE}, Epic {SHARD_VALUE.EPIC}, Legendary {SHARD_VALUE.LEGENDARY}.
            Crafting costs Common {CRAFT_COST.COMMON}, Rare {CRAFT_COST.RARE}, Epic {CRAFT_COST.EPIC}. Legendary cards come only from packs.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cards"
                className="bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm w-44 focus:outline-none focus:border-cyan-300/50"
              />
            </div>
            {filters.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${filter === key ? 'bg-cyan-400/20 border-cyan-300/50 text-cyan-100' : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {message && (
            <p
              className={`text-xs rounded-xl px-4 py-2 border ${message.ok ? 'text-emerald-200 bg-emerald-400/10 border-emerald-300/25' : 'text-amber-300 bg-amber-400/10 border-amber-400/30'}`}
              role="status"
            >
              {message.text}
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {cards.length === 0 ? (
            <p className="text-sm text-zinc-500 py-10 text-center">No cards match. You own every card in this view.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {cards.map((c) => {
                const have = owned[c.id] ?? 0;
                const cost = CRAFT_COST[c.rarity];
                const maxed = have >= MAX_COPIES_OWNED;
                const cant = cost === null || maxed || balance < cost;
                return (
                  <div key={c.id} className="flex flex-col items-center gap-2">
                    <Card card={c} size="sm" className={have === 0 ? 'opacity-60' : ''} />
                    <div className="text-[11px] text-zinc-400">
                      Owned {Math.min(have, MAX_COPIES_OWNED)}/{MAX_COPIES_OWNED}
                    </div>
                    <button
                      onClick={() => void craft(c)}
                      disabled={cant || busyId !== null}
                      className="w-full flex items-center justify-center gap-1.5 text-xs font-bold py-1.5 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/30 text-cyan-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {busyId === c.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : cost === null ? (
                        'Packs only'
                      ) : maxed ? (
                        'Complete'
                      ) : (
                        `Craft · ${cost}`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
