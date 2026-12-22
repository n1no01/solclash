'use client';

import { sfx } from '@/lib/sound';
import React, { useEffect, useMemo, useState } from 'react';
import { useClient } from '@solana/react';
import { useConnectedWallet } from '@solana/kit-plugin-wallet/react';
import type { AppClient } from '@/providers/providers';
import { mintFoilNft } from '@/lib/nftClient';
import { NftModal } from './NftModal';
import { CARDS_DATABASE } from '@/data/cards';
import { CRAFT_COST, FOIL_COST, MAX_COPIES_OWNED, SHARD_VALUE } from '@/data/economy';
import type { CardData, ElementType, Rarity } from '@/types/game';
import { Card } from './Card';
import { Gem, Loader2, Search, Sparkles, X } from 'lucide-react';

type Status = 'ALL' | 'OWNED' | 'MISSING' | 'FOIL';
type Sort = 'RARITY' | 'ATK' | 'NAME' | 'ELEMENT';

const RARITIES: Rarity[] = ['LEGENDARY', 'EPIC', 'RARE', 'COMMON'];
const RARITY_RANK: Record<Rarity, number> = { COMMON: 0, RARE: 1, EPIC: 2, LEGENDARY: 3 };
const RARITY_LABEL: Record<Rarity, string> = { COMMON: 'Common', RARE: 'Rare', EPIC: 'Epic', LEGENDARY: 'Legendary' };
const RARITY_TEXT: Record<Rarity, string> = {
  COMMON: 'text-zinc-300',
  RARE: 'text-sky-300',
  EPIC: 'text-purple-300',
  LEGENDARY: 'text-amber-300',
};
const RARITY_BAR: Record<Rarity, string> = {
  COMMON: 'bg-zinc-400',
  RARE: 'bg-sky-400',
  EPIC: 'bg-purple-400',
  LEGENDARY: 'bg-amber-300',
};

const ELEMENTS: Array<{ key: ElementType; label: string; dot: string }> = [
  { key: 'FIRE', label: 'Fire', dot: 'bg-rose-500' },
  { key: 'WATER', label: 'Water', dot: 'bg-cyan-400' },
  { key: 'EARTH', label: 'Earth', dot: 'bg-emerald-500' },
  { key: 'WIND', label: 'Wind', dot: 'bg-teal-300' },
  { key: 'LIGHT', label: 'Light', dot: 'bg-amber-300' },
  { key: 'DARK', label: 'Dark', dot: 'bg-purple-400' },
];

const EFFECT_LABEL: Record<string, string> = {
  NONE: 'No effect',
  BOOST_ALL: 'Boost all',
  DESTROY_OPP: 'Destroy',
  PIERCE: 'Pierce',
  HEAL: 'Heal',
  DRAIN: 'Drain',
  SHIELD: 'Shield',
  WEAKEN: 'Weaken',
  SYNERGY: 'Synergy',
  REFLECT: 'Reflect',
  RALLY: 'Rally',
  SILENCE: 'Silence',
  COMEBACK: 'Comeback',
};

type Owned = Record<string, number>;
type Rows = Array<{ card_id: string; quantity: number; foil?: boolean }>;
const toOwned = (rows: Rows): Owned => Object.fromEntries(rows.map((c) => [c.card_id, Number(c.quantity)]));
const toFoil = (rows: Rows): Set<string> => new Set(rows.filter((c) => c.foil).map((c) => c.card_id));

interface CollectionModalProps {
  collection: Rows;
  shards: number;
  onClose: () => void;
  /** Called after a card is crafted so the page can refresh the collection and balances. */
  onChanged: () => void;
}

export function CollectionModal({ collection, shards, onClose, onChanged }: CollectionModalProps) {
  const [owned, setOwned] = useState<Owned>(() => toOwned(collection));
  const [foilSet, setFoilSet] = useState<Set<string>>(() => toFoil(collection));
  const [balance, setBalance] = useState(shards);
  const [status, setStatus] = useState<Status>('ALL');
  const [rarity, setRarity] = useState<Rarity | 'ALL'>('ALL');
  const [element, setElement] = useState<ElementType | 'ALL'>('ALL');
  const [sort, setSort] = useState<Sort>('RARITY');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const client = useClient<AppClient>();
  const connected = useConnectedWallet(client);
  const [nftEnabled, setNftEnabled] = useState(false);
  const [nftFee, setNftFee] = useState('0.004');
  const [nftOpen, setNftOpen] = useState(false);
  const [mintStage, setMintStage] = useState<'pay' | 'mint' | null>(null);

  // Show the NFT box only when the server has NFT cards switched on.
  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const res = await fetch('/api/nft', { cache: 'no-store' });
        const data = await res.json();
        if (!off) {
          setNftEnabled(Boolean(data.enabled));
          if (data.feeSol) setNftFee(String(data.feeSol));
        }
      } catch {
        /* hidden */
      }
    })();
    return () => {
      off = true;
    };
  }, []);

  const applyCollection = (rows: Rows) => {
    setOwned(toOwned(rows));
    setFoilSet(toFoil(rows));
    onChanged();
  };

  const mintNft = async (card: CardData) => {
    const signer = connected?.signer;
    if (!signer) {
      setMessage({ ok: false, text: 'Connect your wallet to mint an NFT.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    let paid = false;
    try {
      const r = await mintFoilNft(client, signer, card.id, (stage) => {
        if (stage === 'mint') paid = true;
        setMintStage(stage);
      });
      applyCollection(r.collection);
      sfx('craft');
      setMessage({ ok: true, text: `${card.name} is now an NFT in your wallet.` });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not mint the NFT.' });
      // The fee went through but the NFT was not created: the list has a Finish button for that.
      if (paid) setNftOpen(true);
    } finally {
      setMintStage(null);
      setBusy(false);
    }
  };

  const have = (id: string) => Math.min(owned[id] ?? 0, MAX_COPIES_OWNED);

  const stats = useMemo(() => {
    const byRarity = Object.fromEntries(RARITIES.map((r) => [r, { have: 0, total: 0 }])) as Record<
      Rarity,
      { have: number; total: number }
    >;
    let have = 0;
    for (const c of CARDS_DATABASE) {
      byRarity[c.rarity].total += 1;
      if ((owned[c.id] ?? 0) > 0) {
        byRarity[c.rarity].have += 1;
        have += 1;
      }
    }
    return { have, total: CARDS_DATABASE.length, byRarity };
  }, [owned]);

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = CARDS_DATABASE.filter((c) => {
      const n = owned[c.id] ?? 0;
      if (status === 'OWNED' && n === 0) return false;
      if (status === 'MISSING' && n > 0) return false;
      if (status === 'FOIL' && !foilSet.has(c.id)) return false;
      if (rarity !== 'ALL' && c.rarity !== rarity) return false;
      if (element !== 'ALL' && c.element !== element) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sort === 'ATK') return b.atk - a.atk || a.name.localeCompare(b.name);
      if (sort === 'NAME') return a.name.localeCompare(b.name);
      if (sort === 'ELEMENT') return a.element.localeCompare(b.element) || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
      return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || b.atk - a.atk;
    });
  }, [owned, foilSet, status, rarity, element, sort, query]);

  const selected: CardData | undefined = selectedId ? CARDS_DATABASE.find((c) => c.id === selectedId) : undefined;

  const craft = async (card: CardData) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not craft the card.');
      setBalance(data.economy.shards);
      setOwned(toOwned(data.collection));
      setFoilSet(toFoil(data.collection));
      sfx('craft');
      setMessage({ ok: true, text: `Crafted ${card.name}.` });
      onChanged();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not craft the card.' });
    } finally {
      setBusy(false);
    }
  };

  const makeFoil = async (card: CardData) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/foil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not upgrade the card.');
      setBalance(data.economy.shards);
      setOwned(toOwned(data.collection));
      setFoilSet(toFoil(data.collection));
      sfx('craft');
      setMessage({ ok: true, text: `${card.name} is now foil.` });
      onChanged();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not upgrade the card.' });
    } finally {
      setBusy(false);
    }
  };

  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300 ${
      active
        ? 'bg-cyan-400/20 border-cyan-300/50 text-cyan-100'
        : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
    }`;

  const pct = Math.round((stats.have / stats.total) * 100);

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="relative text-zinc-100 bg-zinc-900 border border-white/15 rounded-3xl max-w-6xl w-full h-[94dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="text-xl font-black">My collection</h2>
            <p className="text-xs text-zinc-400 tabular-nums">
              {stats.have} of {stats.total} cards discovered
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-sm font-bold text-cyan-200 bg-cyan-400/10 border border-cyan-300/25 rounded-full px-3 py-1 tabular-nums">
              <Gem className="w-4 h-4" />
              {balance} shards
            </span>
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress */}
        <div className="px-4 sm:px-5 pt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <div className="flex items-baseline justify-between text-xs mb-1">
              <span className="font-bold">All cards</span>
              <span className="text-zinc-400 tabular-nums">{pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-violet-400 to-cyan-300" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {RARITIES.map((r) => {
            const s = stats.byRarity[r];
            return (
              <div key={r}>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className={`font-bold ${RARITY_TEXT[r]}`}>{RARITY_LABEL[r]}</span>
                  <span className="text-zinc-400 tabular-nums">
                    {s.have}/{s.total}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className={`h-full ${RARITY_BAR[r]}`} style={{ width: `${s.total ? (s.have / s.total) * 100 : 0}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="px-4 sm:px-5 pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cards"
                aria-label="Search cards"
                className="bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm w-44 focus:outline-none focus:border-cyan-300/50"
              />
            </div>
            {(
              [
                ['ALL', 'All'],
                ['OWNED', 'Owned'],
                ['MISSING', 'Missing'],
                ['FOIL', 'Foil'],
              ] as Array<[Status, string]>
            ).map(([k, l]) => (
              <button key={k} onClick={() => setStatus(k)} className={chip(status === k)}>
                {l}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-xs text-zinc-400">
              Sort
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-cyan-300/50"
              >
                <option value="RARITY">Rarity</option>
                <option value="ATK">Attack</option>
                <option value="ELEMENT">Element</option>
                <option value="NAME">Name</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setRarity('ALL')} className={chip(rarity === 'ALL')}>
              Any rarity
            </button>
            {RARITIES.slice()
              .reverse()
              .map((r) => (
                <button key={r} onClick={() => setRarity(rarity === r ? 'ALL' : r)} className={chip(rarity === r)}>
                  {RARITY_LABEL[r]}
                </button>
              ))}
            <span className="w-px h-5 bg-white/10 mx-1" aria-hidden />
            <button onClick={() => setElement('ALL')} className={chip(element === 'ALL')}>
              Any element
            </button>
            {ELEMENTS.map((e) => (
              <button
                key={e.key}
                onClick={() => setElement(element === e.key ? 'ALL' : e.key)}
                className={`${chip(element === e.key)} flex items-center gap-1.5`}
              >
                <span className={`w-2 h-2 rounded-full ${e.dot}`} />
                {e.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid + detail */}
        <div className="flex-1 min-h-0 flex mt-3 border-t border-white/10">
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {cards.length === 0 ? (
              <p className="text-sm text-zinc-500 py-16 text-center">No cards match these filters.</p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-4 justify-items-center">
                {cards.map((c) => {
                  const n = have(c.id);
                  const isSel = selectedId === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        setSelectedId(isSel ? null : c.id);
                        setMessage(null);
                      }}
                      aria-label={`${c.name}, ${n === 0 ? 'not owned' : `owned ${n} of ${MAX_COPIES_OWNED}`}`}
                      aria-pressed={isSel}
                      className="relative cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                    >
                      <Card
                        card={c}
                        size="sm"
                        isSelected={isSel}
                        foil={foilSet.has(c.id)}
                        className={n === 0 ? 'grayscale opacity-40' : ''}
                      />
                      <span
                        className={`absolute -top-1.5 -right-1.5 min-w-6 h-6 px-1.5 rounded-full text-xs font-black grid place-items-center border ${
                          n === 0
                            ? 'bg-zinc-800 border-white/15 text-zinc-500'
                            : n >= MAX_COPIES_OWNED
                              ? 'bg-emerald-400 border-emerald-200 text-zinc-950'
                              : 'bg-amber-300 border-amber-100 text-zinc-950'
                        }`}
                      >
                        ×{n}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selected && (
            <aside
              className="absolute inset-x-0 bottom-0 max-h-[54%] overflow-y-auto bg-zinc-950/95 backdrop-blur border-t border-white/15 p-4 z-10 lg:static lg:max-h-none lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-l lg:bg-zinc-950/60"
              aria-label={`${selected.name} details`}
            >
              <div className="flex lg:flex-col items-start lg:items-center gap-4">
                <Card card={selected} size="lg" foil={foilSet.has(selected.id)} className={`shrink-0 !w-36 !h-52 lg:!w-64 lg:!h-88 ${have(selected.id) === 0 ? 'grayscale opacity-60' : ''}`} />
                <div className="min-w-0 flex-1 w-full space-y-3 text-sm">
                  <div>
                    <h3 className="text-lg font-black leading-tight">{selected.name}</h3>
                    <p className="text-xs text-zinc-400">
                      <span className={`font-bold ${RARITY_TEXT[selected.rarity]}`}>{RARITY_LABEL[selected.rarity]}</span>
                      {' · '}
                      {selected.element[0] + selected.element.slice(1).toLowerCase()}
                      {' · '}
                      {selected.atk} ATK
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                    <p className="text-xs font-bold text-cyan-200 mb-1">{EFFECT_LABEL[selected.effect.type]}</p>
                    <p className="text-xs text-zinc-300 leading-relaxed">{selected.effect.description}</p>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Owned <span className="font-bold text-zinc-100 tabular-nums">{have(selected.id)}/{MAX_COPIES_OWNED}</span>
                    {'. '}
                    Each extra copy becomes {SHARD_VALUE[selected.rarity]} shards.
                  </p>
                  {(() => {
                    const cost = CRAFT_COST[selected.rarity];
                    const maxed = have(selected.id) >= MAX_COPIES_OWNED;
                    const short = cost !== null && balance < cost;
                    return (
                      <button
                        onClick={() => void craft(selected)}
                        disabled={busy || cost === null || maxed || short}
                        className="w-full flex items-center justify-center gap-1.5 font-bold py-2.5 rounded-xl text-sm bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/35 text-cyan-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : cost === null ? (
                          'Found in packs only'
                        ) : maxed ? (
                          'Collection complete'
                        ) : short ? (
                          `Need ${cost - balance} more shards`
                        ) : (
                          <>
                            <Gem className="w-4 h-4" />
                            Craft for {cost} shards
                          </>
                        )}
                      </button>
                    );
                  })()}
                  {(() => {
                    const foilCost = FOIL_COST[selected.rarity];
                    const isFoil = foilSet.has(selected.id);
                    const ownedAny = have(selected.id) > 0;
                    const short = balance < foilCost;
                    return (
                      <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                        <p className="text-xs font-bold text-fuchsia-200 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Foil finish
                        </p>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          A holographic look for every copy you own. It changes nothing in the game.
                        </p>
                        <button
                          onClick={() => void makeFoil(selected)}
                          disabled={busy || isFoil || !ownedAny || short}
                          className="w-full flex items-center justify-center gap-1.5 font-bold py-2.5 rounded-xl text-sm bg-fuchsia-400/15 hover:bg-fuchsia-400/25 border border-fuchsia-300/35 text-fuchsia-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {isFoil ? (
                            'Already foil'
                          ) : !ownedAny ? (
                            'Own this card first'
                          ) : short ? (
                            `Need ${foilCost - balance} more shards`
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" />
                              Make foil for {foilCost} shards
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })()}
                  {nftEnabled && (
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                      <p className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                        <Gem className="w-3.5 h-3.5" />
                        NFT card
                      </p>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Turn one foil copy into an NFT in your wallet. It leaves your collection until you import it back.
                      </p>
                      <button
                        onClick={() => void mintNft(selected)}
                        disabled={busy || !foilSet.has(selected.id) || have(selected.id) === 0}
                        className="w-full flex items-center justify-center gap-1.5 font-bold py-2.5 rounded-xl text-sm bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/35 text-sky-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {mintStage === 'pay' ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Approve in your wallet…
                          </>
                        ) : mintStage === 'mint' ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Creating NFT…
                          </>
                        ) : !foilSet.has(selected.id) ? (
                          'Make it foil first'
                        ) : (
                          `Mint as NFT (${nftFee} SOL)`
                        )}
                      </button>
                      <button onClick={() => setNftOpen(true)} className="text-xs text-sky-300 hover:underline cursor-pointer">
                        My NFTs and import
                      </button>
                    </div>
                  )}
                  {message && (
                    <p
                      className={`text-xs rounded-xl px-3 py-2 border ${message.ok ? 'text-emerald-200 bg-emerald-400/10 border-emerald-300/25' : 'text-amber-300 bg-amber-400/10 border-amber-400/30'}`}
                      role="status"
                    >
                      {message.text}
                    </p>
                  )}
                  <button
                    onClick={() => setSelectedId(null)}
                    className="text-xs text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Close details
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
      {nftOpen && <NftModal onClose={() => setNftOpen(false)} onCollection={applyCollection} />}
    </div>
  );
}
