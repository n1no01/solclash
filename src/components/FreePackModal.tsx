'use client';

import { bestRarity, flipSfx, sfx } from '@/lib/sound';
import React, { useState } from 'react';
import { CardData } from '@/types/game';
import { Card } from './Card';
import { useSummon } from './SummonOverlay';
import { PackArt } from './PackArt';
import { FREE_PACK } from '@/data/freePack';
import { Gift, Loader2, Sparkles, X } from 'lucide-react';

interface FreePackModalProps {
  freePacks: number;
  /** Overlord packs earned from invites. */
  overlordPacks?: number;
  onClose: () => void;
  /** Called after a pack is opened so the page can refresh the collection and balances. */
  onOpened: () => void;
}

const RARITY_COLOR: Record<string, string> = { RARE: '#38bdf8', EPIC: '#c084fc', LEGENDARY: '#fbbf24' };

export function FreePackModal({ freePacks, overlordPacks = 0, onClose, onOpened }: FreePackModalProps) {
  const [leftFree, setLeftFree] = useState(freePacks);
  const [leftOver, setLeftOver] = useState(overlordPacks);
  const [kind, setKind] = useState<'free' | 'overlord'>(freePacks > 0 || overlordPacks === 0 ? 'free' : 'overlord');
  const left = kind === 'overlord' ? leftOver : leftFree;
  const packId = kind === 'overlord' ? 'elite' : 'standard';
  const [busy, setBusy] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [cards, setCards] = useState<CardData[] | null>(null);
  const [flipped, setFlipped] = useState<boolean[]>([]);
  const [shardsGained, setShardsGained] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const summon = useSummon();

  const open = async (k: 'free' | 'overlord' = kind) => {
    setBusy(true);
    setError(null);
    setKind(k);
    try {
      const res = await fetch('/api/packs/free', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: k }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not open the pack.');
      setBursting(true);
      sfx('packOpen');
      setLeftFree(data.economy.freePacks);
      setLeftOver(data.economy.overlordPacks ?? 0);
      setShardsGained(data.shardsGained ?? 0);
      setTimeout(() => {
        setCards(data.pulledCards);
        setFlipped(new Array(data.pulledCards.length).fill(false));
        setBursting(false);
      }, 900);
      onOpened();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open the pack.');
    } finally {
      setBusy(false);
    }
  };

  const allFlipped = flipped.length > 0 && flipped.every(Boolean);

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-3xl w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-300" />
            <h2 className="text-xl font-black">{kind === 'overlord' ? 'SolClash Overlord Pack' : FREE_PACK.name}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/30 rounded-xl px-4 py-2.5">{error}</p>
        )}

        {bursting ? (
          <div className="relative flex items-center justify-center py-10">
            <PackArt id={packId} className="w-44 pack-burst" />
            <div className="flash pointer-events-none fixed inset-0 bg-white" />
          </div>
        ) : cards ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-200 font-bold text-sm">
                <Sparkles className="w-4 h-4" />
                {allFlipped ? 'Added to your collection!' : 'Tap each card to reveal it'}
              </div>
              {!allFlipped && (
                <button
                  onClick={() => {
                    const flipAll = () => setFlipped(flipped.map(() => true));
                    const legend = cards.find((c, i) => c.rarity === 'LEGENDARY' && !flipped[i]);
                    if (legend && summon.play(legend, flipAll)) return;
                    sfx(flipSfx(bestRarity(cards)));
                    flipAll();
                  }}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 cursor-pointer"
                >
                  Reveal all
                </button>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-4 py-2">
              {cards.map((c, i) => {
                const rc = RARITY_COLOR[c.rarity] ?? 'transparent';
                const isFlipped = flipped[i];
                return (
                  <div key={`${c.id}-${i}`} className="card-pop" style={{ animationDelay: `${i * 120}ms` }}>
                    <div
                      className={`flip w-28 h-40 cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
                      onClick={() => {
                        if (flipped[i]) return;
                        const flip = () => setFlipped((f) => f.map((v, idx) => (idx === i ? true : v)));
                        if (c.rarity === 'LEGENDARY' && summon.play(c, flip)) return;
                        sfx(flipSfx(c.rarity));
                        flip();
                      }}
                    >
                      <div className="flip-inner w-28 h-40">
                        <div className="flip-face absolute inset-0">
                          <Card card={c} size="sm" faceDown />
                        </div>
                        <div
                          className={`flip-face flip-back ${isFlipped && rc !== 'transparent' ? 'rarity-glow' : ''}`}
                          style={{ '--rc': rc } as React.CSSProperties}
                        >
                          <Card card={c} size="sm" />
                        </div>
                      </div>
                    </div>
                    <p
                      className={`mt-2 text-center text-[10px] font-bold tracking-widest transition-opacity duration-500 ${isFlipped ? 'opacity-100' : 'opacity-0'}`}
                      style={{ color: rc === 'transparent' ? '#a1a1aa' : rc }}
                    >
                      {c.rarity}
                    </p>
                  </div>
                );
              })}
            </div>
            {allFlipped && shardsGained > 0 && (
              <p className="text-sm text-cyan-200 bg-cyan-400/10 border border-cyan-300/25 rounded-xl px-4 py-2.5">
                You already owned 2 copies of some cards. The extra copies became {shardsGained} shards.
              </p>
            )}
            <div className="flex gap-3">
              {left > 0 && (
                <button
                  onClick={() => {
                    setCards(null);
                    void open(kind);
                  }}
                  className="flex-1 bg-gradient-to-r from-amber-300 to-orange-400 hover:brightness-110 text-zinc-950 font-black py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  Open another ({left} left)
                </button>
              )}
              <button
                onClick={onClose}
                className="flex-1 bg-white/10 hover:bg-white/15 font-bold py-2.5 rounded-xl text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <PackArt id={packId} shake={busy} className="w-40" />
            {leftFree > 0 && leftOver > 0 && (
              <div className="flex gap-2" role="tablist" aria-label="Pack type">
                {(['free', 'overlord'] as const).map((k) => (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={kind === k}
                    onClick={() => setKind(k)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${kind === k ? 'bg-amber-300 text-zinc-950 border-amber-300' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                  >
                    {k === 'free' ? `Free reward (${leftFree})` : `Overlord (${leftOver})`}
                  </button>
                ))}
              </div>
            )}
            <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
              {kind === 'overlord'
                ? '5 cards with at least 3 Rare or better and boosted Epic and Legendary odds. Earned by inviting friends.'
                : FREE_PACK.description}
            </p>
            <p className="text-sm font-bold">
              {left > 0
                ? `You have ${left} ${kind === 'overlord' ? 'Overlord' : 'free'} ${left === 1 ? 'pack' : 'packs'}.`
                : 'You have no free packs right now.'}
            </p>
            <button
              onClick={() => void open()}
              disabled={busy || left === 0}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-300 to-orange-400 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black px-8 py-3 rounded-xl text-sm cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
              {kind === 'overlord' ? 'Open Overlord pack' : 'Open free pack'}
            </button>
            {left === 0 && (
              <p className="text-xs text-zinc-500">Win ranked matches to earn one: every 5 wins, up to 3 per week. Inviting friends earns more.</p>
            )}
          </div>
        )}
      </div>
      {summon.overlay}
    </div>
  );
}
