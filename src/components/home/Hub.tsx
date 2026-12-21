'use client';

import { useMusic } from '@/lib/music';
import React, { useEffect, useState } from 'react';
import { BookOpen, Flag, Gift, HelpCircle, Layers, Package, Pencil, Play, Sparkles, Trophy, UserPlus } from 'lucide-react';
import { CardFan } from './CardFan';
import { SHARD_TOOLTIP } from '@/data/lore';
import { FactionBadge } from '@/components/FactionBadge';
import { FactionModal } from '@/components/FactionModal';
import { DailyQuests } from '@/components/DailyQuests';
import { AchievementsTile } from '@/components/AchievementsModal';
import { CARDS_DATABASE } from '@/data/cards';
import type { CardData } from '@/types/game';
import type { SavedDeck } from '@/components/DeckBuilderModal';

interface HubProps {
  username: string | null;
  shards: number;
  freePacks: number;
  overlordPacks: number;
  decks: SavedDeck[];
  activeDeckName?: string;
  /** Cards shown in the fan. */
  showcase: CardData[];
  ownedCount: number;
  syncing: boolean;
  onRanked: () => void;
  onGauntlet: () => void;
  onPractice: () => void;
  onTutorial: () => void;
  onEditName: () => void;
  onDecks: () => void;
  onPacks: () => void;
  onFreePacks: () => void;
  onCollection: () => void;
  onInvite: () => void;
  onProfileChanged: () => void;
}

/** What a signed-in player sees: play on the left, daily progress and collection tools on the right. */
export function Hub(p: HubProps) {
  useMusic('menu');
  // The faction is loaded and saved here, so the page above does not need to know about it.
  const [faction, setFaction] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [factionLoaded, setFactionLoaded] = useState(false);
  const [factionOpen, setFactionOpen] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      await Promise.resolve();
      try {
        const res = await fetch('/api/faction', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const d = await res.json();
        if (cancelled) return;
        setFaction(d.faction ?? null);
        setLockedUntil(d.changeableAt ?? null);
        setFactionLoaded(true);
        // First time here: offer the choice once (remembered in this browser).
        let seen = false;
        try {
          seen = localStorage.getItem('solclash_faction_offered') === '1';
          if (!d.faction && !seen) {
            localStorage.setItem('solclash_faction_offered', '1');
            setFactionOpen(true);
          }
        } catch {
          /* storage unavailable: no automatic prompt */
        }
      } catch {
        /* the badge simply stays hidden */
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);
  const packs = p.freePacks + p.overlordPacks;
  const tiles = [
    { icon: Layers, tint: 'text-violet-300', title: 'Decks', meta: `${p.decks.length}/5 saved`, onClick: p.onDecks, badge: 0 },
    { icon: BookOpen, tint: 'text-fuchsia-300', title: 'Collection', meta: `${p.ownedCount}/${CARDS_DATABASE.length} cards`, onClick: p.onCollection, badge: 0 },
    { icon: Package, tint: 'text-cyan-300', title: 'Booster packs', meta: 'Buy with SOL', onClick: p.onPacks, badge: 0 },
    { icon: Gift, tint: 'text-amber-300', title: 'Free packs', meta: packs > 0 ? `${packs} ready to open` : 'Win ranked matches', onClick: p.onFreePacks, badge: packs },
  ];

  return (
    <div className="grid lg:grid-cols-12 gap-5 pt-2">
      {/* Play panel */}
      <section className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7 flex flex-col" aria-label="Play">
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Welcome back</p>
            <button
              onClick={p.onEditName}
              className="flex items-center gap-2 text-2xl sm:text-3xl font-black tracking-tight hover:text-violet-200 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300 rounded max-w-full"
              aria-label={p.username ? `Playing as ${p.username}. Change name` : 'Choose a name'}
            >
              <span className="truncate">{p.username ?? 'Choose a name'}</span>
              <Pencil className="w-4 h-4 shrink-0 text-zinc-400" />
            </button>
            {factionLoaded && (
              <button
                onClick={() => setFactionOpen(true)}
                className="mt-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300 rounded-full"
                aria-label={faction ? 'Change faction' : 'Choose a faction'}
              >
                {faction ? (
                  <FactionBadge faction={faction} />
                ) : (
                  <span className="inline-flex items-center rounded-full border border-dashed border-white/25 px-2 py-0.5 text-[11px] font-bold text-zinc-300 hover:text-white">
                    Choose your faction
                  </span>
                )}
              </button>
            )}
          </div>
          <div className="shrink-0 flex items-center gap-1.5 rounded-xl bg-amber-300/10 border border-amber-300/30 px-3 py-2 text-amber-200" title={SHARD_TOOLTIP}>
            <Sparkles className="w-4 h-4" />
            <span className="font-black tabular-nums">{p.shards}</span>
            <span className="text-xs text-amber-200/70">shards</span>
          </div>
        </div>

        <CardFan cards={p.showcase} />

        <div className="relative z-10 mt-2 flex flex-wrap items-center gap-3">
          <button
            onClick={p.onRanked}
            className="group flex items-center gap-2.5 bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-300 hover:brightness-110 text-zinc-950 font-black px-7 py-4 rounded-2xl text-base transition cursor-pointer shadow-[0_0_44px_rgba(139,92,246,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <Trophy className="w-5 h-5" />
            Ranked PvP
          </button>
          <button
            onClick={p.onGauntlet}
            className="flex items-center gap-2 bg-fuchsia-400/10 hover:bg-fuchsia-400/20 border border-fuchsia-300/30 text-fuchsia-100 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <Flag className="w-4 h-4" />
            Gauntlet
          </button>
          <button
            onClick={p.onPractice}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/15 font-bold px-5 py-4 rounded-2xl text-sm transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <Play className="w-4 h-4" />
            Practice arena
          </button>
          <button
            onClick={p.onTutorial}
            className="flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white underline-offset-4 hover:underline px-2 py-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <HelpCircle className="w-4 h-4" />
            How to play
          </button>
        </div>
        <p className="relative z-10 mt-3 text-xs text-zinc-400" aria-live="polite">
          {p.syncing ? 'Syncing your collection…' : `Active deck: ${p.activeDeckName ?? 'Starter Deck'}`}
        </p>
      </section>

      {/* Daily progress and collection tools */}
      <div className="lg:col-span-5 space-y-4">
        <DailyQuests onCollected={p.onProfileChanged} />
        <div className="grid grid-cols-2 gap-2">
          {tiles.map((t) => (
            <button
              key={t.title}
              onClick={t.onClick}
              className="relative flex items-center gap-3 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <t.icon className={`w-5 h-5 shrink-0 ${t.tint}`} />
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight">{t.title}</span>
                <span className="block text-xs text-zinc-400 truncate">{t.meta}</span>
              </span>
              {t.badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-amber-300 text-zinc-950 text-xs font-black grid place-items-center">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
          <button
            onClick={p.onInvite}
            className="col-span-2 flex items-center gap-3 text-left rounded-xl bg-emerald-400/[0.07] hover:bg-emerald-400/[0.12] border border-emerald-300/25 px-3.5 py-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <UserPlus className="w-5 h-5 shrink-0 text-emerald-300" />
            <span className="min-w-0">
              <span className="block text-sm font-bold leading-tight">Invite friends</span>
              <span className="block text-xs text-zinc-400">Earn free packs and Overlord packs</span>
            </span>
          </button>
          <AchievementsTile onCollected={p.onProfileChanged} />
        </div>
      </div>
      {factionOpen && (
        <FactionModal
          current={faction}
          lockedUntil={lockedUntil}
          onClose={() => setFactionOpen(false)}
          onSaved={(f) => {
            setFaction(f);
            setLockedUntil(new Date(Date.now() + 30 * 86400000).toISOString());
          }}
        />
      )}
    </div>
  );
}
