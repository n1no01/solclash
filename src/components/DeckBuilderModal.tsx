'use client';

import React, { useMemo, useState } from 'react';
import { CARDS_DATABASE, MAX_COPIES_PER_DECK } from '@/data/cards';
import { Card } from './Card';
import { X, Plus, Trash2, Check, Layers, Search } from 'lucide-react';
import type { CardData } from '@/types/game';

export interface SavedDeck {
  id: number;
  name: string;
  card_ids: string[];
  is_active: boolean;
}

interface DeckBuilderModalProps {
  wallet: string;
  decks: SavedDeck[];
  collection: Array<{ card_id: string; quantity: number; foil?: boolean }>;
  onClose: () => void;
  onDecksUpdated: (updated: SavedDeck[]) => void;
}

const DECK_SIZE = 20;
const MAX_DECKS = 5;

export const DeckBuilderModal: React.FC<DeckBuilderModalProps> = ({
  wallet,
  decks,
  collection,
  onClose,
  onDecksUpdated,
}) => {
  const [editingDeckId, setEditingDeckId] = useState<number | null>(decks[0]?.id ?? null);
  const [deckName, setDeckName] = useState<string>(decks[0]?.name ?? 'Custom Deck 1');
  const [selectedIds, setSelectedIds] = useState<string[]>(decks[0]?.card_ids ?? []);
  const [setActive, setSetActive] = useState<boolean>(decks[0]?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState<'ALL' | CardData['rarity']>('ALL');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [hover, setHover] = useState<{ card: CardData; x: number; y: number } | null>(null);

  const ownedMap = new Map<string, number>();
  for (const item of collection) {
    ownedMap.set(item.card_id, item.quantity);
  }

  const foilIds = new Set(collection.filter((c) => c.foil).map((c) => c.card_id));

  const usedCountMap = new Map<string, number>();
  for (const id of selectedIds) {
    usedCountMap.set(id, (usedCountMap.get(id) ?? 0) + 1);
  }

  const visibleCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...CARDS_DATABASE]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((c) => rarity === 'ALL' || c.rarity === rarity)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.element.toLowerCase().includes(q) || c.effect.type.toLowerCase().replace('_', ' ').includes(q))
      .filter((c) => !ownedOnly || (ownedMap.get(c.id) ?? 0) > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, rarity, ownedOnly, collection]);

  const hoverProps = (card: CardData) => ({
    onMouseMove: (e: React.MouseEvent) => setHover({ card, x: e.clientX, y: e.clientY }),
    onMouseLeave: () => setHover(null),
  });

  const selectDeckToEdit = (deck: SavedDeck) => {
    setEditingDeckId(deck.id);
    setDeckName(deck.name);
    setSelectedIds(deck.card_ids);
    setSetActive(deck.is_active);
    setErrorMsg(null);
  };

  const startNewDeck = () => {
    if (decks.length >= MAX_DECKS) {
      setErrorMsg(`You can have at most ${MAX_DECKS} decks.`);
      return;
    }
    setEditingDeckId(null);
    setDeckName(`Deck ${decks.length + 1}`);
    setSelectedIds([]);
    setSetActive(false);
    setErrorMsg(null);
  };

  const addCard = (cardId: string) => {
    setErrorMsg(null);
    if (selectedIds.length >= DECK_SIZE) {
      setErrorMsg(`Deck is full (${DECK_SIZE} cards max).`);
      return;
    }
    const owned = ownedMap.get(cardId) ?? 0;
    const used = usedCountMap.get(cardId) ?? 0;
    if (used >= MAX_COPIES_PER_DECK) {
      setErrorMsg(`A deck can contain at most ${MAX_COPIES_PER_DECK} copies of the same card.`);
      return;
    }
    if (used >= owned) {
      setErrorMsg('You do not own additional copies of this card.');
      return;
    }
    setSelectedIds([...selectedIds, cardId]);
  };

  const removeCardAt = (index: number) => {
    setErrorMsg(null);
    const copy = [...selectedIds];
    copy.splice(index, 1);
    setSelectedIds(copy);
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (selectedIds.length !== DECK_SIZE) {
      setErrorMsg(`Please select exactly ${DECK_SIZE} cards (currently ${selectedIds.length}).`);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet,
          deckId: editingDeckId ?? undefined,
          name: deckName,
          cardIds: selectedIds,
          setActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to save deck');
      } else {
        onDecksUpdated(data.decks);
        if (data.decks.length > 0 && !editingDeckId) {
          const newest = data.decks[data.decks.length - 1];
          setEditingDeckId(newest.id);
        }
      }
    } catch {
      setErrorMsg('Network error while saving deck.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-6xl w-full h-[88vh] flex flex-col p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-violet-400" />
            <h2 className="text-xl font-black text-white">
              Deck Builder ({decks.length}/{MAX_DECKS} Decks)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Deck Tabs (Max 5) */}
        <div className="flex flex-wrap items-center gap-2 py-3 border-b border-white/10">
          {decks.map((d) => (
            <button
              key={d.id}
              onClick={() => selectDeckToEdit(d)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                editingDeckId === d.id
                  ? 'bg-violet-500/20 border-violet-400 text-white'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {d.name} {d.is_active ? '• Active' : ''}
            </button>
          ))}
          {decks.length < MAX_DECKS && (
            <button
              onClick={startNewDeck}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 hover:bg-emerald-400/25 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Deck
            </button>
          )}
        </div>

        {/* Builder Content */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 overflow-hidden">
          {/* Left: Collection */}
          <div className="lg:col-span-7 flex flex-col min-h-0 gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[10rem]">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, element, effect…"
                  className="w-full bg-zinc-900 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:border-violet-400"
                />
              </div>
              {(['ALL', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRarity(r)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    rarity === r
                      ? 'bg-violet-500/25 border-violet-400 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {r === 'ALL' ? 'All' : r[0] + r.slice(1).toLowerCase()}
                </button>
              ))}
              <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownedOnly}
                  onChange={(e) => setOwnedOnly(e.target.checked)}
                  className="accent-emerald-400"
                />
                Owned only
              </label>
            </div>
          <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 content-start">
            {visibleCards.length === 0 && (
              <p className="col-span-full text-sm text-zinc-500 py-8 text-center">No cards match.</p>
            )}
            {visibleCards.map((card) => {
              const owned = ownedMap.get(card.id) ?? 0;
              const used = usedCountMap.get(card.id) ?? 0;
              const remaining = Math.max(0, Math.min(owned, MAX_COPIES_PER_DECK) - used);

              return (
                <div
                  key={card.id}
                  {...hoverProps(card)}
                  onClick={() => remaining > 0 && addCard(card.id)}
                  className={`flex flex-col items-center p-2 rounded-2xl border transition ${
                    remaining > 0
                      ? 'bg-black/40 border-white/10 hover:border-emerald-400/60 cursor-pointer'
                      : 'bg-black/20 border-white/5 opacity-40 cursor-not-allowed'
                  }`}
                >
                  <Card card={card} size="sm" foil={foilIds.has(card.id)} />
                  <span className="text-[11px] font-bold text-zinc-200 mt-1.5 leading-tight break-words w-full text-center">
                    {card.name}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    In deck {used}/{MAX_COPIES_PER_DECK} · Owned {owned}
                  </span>
                </div>
              );
            })}
          </div>
          </div>

          {/* Right: Current Deck (20 cards) */}
          <div className="lg:col-span-5 bg-black/50 border border-white/10 rounded-2xl p-4 flex flex-col justify-between overflow-hidden">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                  maxLength={32}
                  placeholder="Deck name..."
                  className="flex-1 bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none focus:border-violet-400"
                />
                <span className="font-mono text-xs font-bold px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                  {selectedIds.length}/{DECK_SIZE}
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={setActive}
                  onChange={(e) => setSetActive(e.target.checked)}
                  className="rounded accent-emerald-400"
                />
                Set as active duel deck
              </label>

              {errorMsg && <p className="text-xs text-rose-400 font-semibold">{errorMsg}</p>}
            </div>

            <div className="flex-1 overflow-y-auto my-3 space-y-1.5 pr-1">
              {selectedIds.map((id, idx) => {
                const card = CARDS_DATABASE.find((c) => c.id === id);
                if (!card) return null;
                return (
                  <div
                    key={`${id}-${idx}`}
                    {...hoverProps(card)}
                    className="flex items-center justify-between bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-1.5 text-xs"
                  >
                    <span className="font-bold text-white truncate">
                      {idx + 1}. {card.name}{' '}
                      <span className="text-zinc-400 font-mono">({card.atk} ATK)</span>
                    </span>
                    <button
                      onClick={() => removeCardAt(idx)}
                      className="text-zinc-400 hover:text-rose-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Deck'}
            </button>
          </div>
        </div>
      </div>
      {hover && (
        <div
          className="pointer-events-none fixed z-[60] flex flex-col items-center gap-2 rounded-2xl bg-zinc-950/95 border border-white/15 p-3 shadow-2xl card-pop"
          style={{
            left: Math.min(hover.x + 24, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 300),
            top: Math.max(8, Math.min(hover.y - 180, (typeof window !== 'undefined' ? window.innerHeight : 800) - 470)),
          }}
        >
          <Card card={hover.card} size="lg" foil={foilIds.has(hover.card.id)} />
          <p className="w-64 text-xs text-zinc-300 text-center leading-relaxed">
            {hover.card.effect.description}
          </p>
        </div>
      )}
    </div>
  );
};