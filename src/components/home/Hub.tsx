'use client';

import { useMusic } from '@/lib/music';
import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronRight, Flag, ScrollText, Gift, HelpCircle, Layers, Package, Pencil, Play, Sparkles, Trophy, UserPlus } from 'lucide-react';
import { SHARD_TOOLTIP } from '@/data/lore';
import { CHAPTERS, FINAL_CHAPTER } from '@/data/story';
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
  /** Not shown any more, kept so the page does not need to change. */
  showcase: CardData[];
  ownedCount: number;
  syncing: boolean;
  onRanked: () => void;
  onGauntlet: () => void;
  /** Opens Story mode. The Story card only shows when this is given. */
  onStory?: () => void;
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

const ALL_LEVELS = CHAPTERS.flatMap((c) => c.levels.map((l) => ({ level: l, chapter: c })));

/** Where the player stands in Story, from the stars they have: the first level not won yet. */
function storyStatus(progress: Record<string, { stars: number }> | null) {
  if (!progress) return null;
  const won = ALL_LEVELS.filter((x) => (progress[x.level.id]?.stars ?? 0) > 0).length;
  const next = ALL_LEVELS.find((x) => (progress[x.level.id]?.stars ?? 0) === 0) ?? null;
  return { won, total: ALL_LEVELS.length, next };
}

/** One way to play. Bigger when it is the one to pick now. */
function ModeCard({
  icon: Icon,
  title,
  line,
  onClick,
  className = '',
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  line: string;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden text-left rounded-2xl border px-4 py-4 sm:px-5 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${className}`}
    >
      {children}
      <span className="relative flex items-center gap-3">
        <Icon className="w-6 h-6 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block font-black text-base leading-tight">{title}</span>
          <span className="block text-xs opacity-80 mt-0.5">{line}</span>
        </span>
        <ChevronRight className="w-5 h-5 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
      </span>
    </button>
  );
}

/** What a signed-in player sees: play on the left, daily progress and collection tools on the right. */
export function Hub(p: HubProps) {
  useMusic('menu');
  // The faction is loaded and saved here, so the page above does not need to know about it.
  const [faction, setFaction] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [factionLoaded, setFactionLoaded] = useState(false);
  const [factionOpen, setFactionOpen] = useState(false);
  const [storyProgress, setStoryProgress] = useState<Record<string, { stars: number }> | null>(null);
  const [endingId, setEndingId] = useState<string | null>(null);
  // The order of the cards depends on Story progress, so they wait for it instead of jumping later.
  const [storyLoaded, setStoryLoaded] = useState(!p.onStory);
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
  // Story progress, only to say what the Story card should offer.
  useEffect(() => {
    if (!p.onStory) return;
    let cancelled = false;
    const load = async () => {
      await Promise.resolve();
      try {
        const res = await fetch('/api/story', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const d = await res.json();
        if (cancelled) return;
        if (d.progress) setStoryProgress(d.progress);
        setEndingId(d.ending ?? null);
      } catch {
        /* the cards fall back to the new-player order */
      } finally {
        if (!cancelled) setStoryLoaded(true);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [p.onStory]);

  const endingTitle = FINAL_CHAPTER?.endings?.find((e) => e.id === endingId)?.title ?? null;
  const packs = p.freePacks + p.overlordPacks;
  const tiles = [
    { icon: Layers, tint: 'text-violet-300', title: 'Decks', meta: `${p.decks.length}/5 saved`, onClick: p.onDecks, badge: 0 },
    { icon: BookOpen, tint: 'text-fuchsia-300', title: 'Collection', meta: `${p.ownedCount}/${CARDS_DATABASE.length} cards`, onClick: p.onCollection, badge: 0 },
    { icon: Package, tint: 'text-amber-300', title: 'Booster packs', meta: 'Buy with SOL', onClick: p.onPacks, badge: 0 },
    { icon: Gift, tint: 'text-amber-300', title: 'Free packs', meta: packs > 0 ? `${packs} ready to open` : 'Win ranked matches', onClick: p.onFreePacks, badge: packs },
  ];

  const story = storyStatus(storyProgress);
  const storyLine = !story
    ? 'Solo campaign across six realms'
    : story.won === 0
      ? `Begin in ${CHAPTERS[0].name}`
      : story.next
        ? `Continue: ${story.next.chapter.name}, level ${story.next.chapter.levels.indexOf(story.next.level) + 1}`
        : 'Complete. Replay any level for stars';
  const storyTitle = story && story.won === 0 ? 'Start the Story' : 'Story';
  // New players start with the Story. Once they have cleared the first chapter, ranked comes first.
  const veteran = (story?.won ?? 0) >= 8;

  return (
    <div className="grid lg:grid-cols-12 gap-5 pt-2">
      {/* Play panel */}
      <section className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7 flex flex-col" aria-label="Play">
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Welcome back</p>
            <button
              onClick={p.onEditName}
              className="flex items-center gap-2 text-2xl sm:text-3xl font-black tracking-tight hover:text-amber-200 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 rounded max-w-full"
              aria-label={p.username ? `Playing as ${p.username}. Change name` : 'Choose a name'}
            >
              <span className="truncate">{p.username ?? 'Choose a name'}</span>
              <Pencil className="w-4 h-4 shrink-0 text-zinc-400" />
            </button>
            {(factionLoaded || endingTitle) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {factionLoaded && (
              <button
                onClick={() => setFactionOpen(true)}
                className="cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 rounded-full"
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
            {endingTitle && (
              <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-[11px] font-bold text-amber-200" title="Your Story ending">
                {endingTitle}
              </span>
            )}
              </div>
            )}
          </div>
          <div className="shrink-0 flex items-center gap-1.5 rounded-xl bg-amber-300/10 border border-amber-300/30 px-3 py-2 text-amber-200" title={SHARD_TOOLTIP}>
            <Sparkles className="w-4 h-4" />
            <span className="font-black tabular-nums">{p.shards}</span>
            <span className="text-xs text-amber-200/70">shards</span>
          </div>
        </div>

        <div className={`relative z-10 mt-5 flex flex-col gap-3 transition-opacity duration-300 ${storyLoaded ? 'opacity-100' : 'opacity-0'}`} aria-busy={!storyLoaded}>
          {p.onStory && (
            <ModeCard
              icon={ScrollText}
              title={storyTitle}
              line={storyLine}
              onClick={p.onStory}
              className={`${veteran ? 'order-2' : 'order-1'} border-orange-300/40 text-orange-50 min-h-[9.5rem] sm:min-h-[11rem] flex items-end hover:border-orange-200/70 shadow-[0_0_40px_rgba(251,146,60,0.18)]`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/story-map.webp" alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-85" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
              {story && (
                <span className="absolute top-3 right-3 rounded-full bg-black/60 backdrop-blur border border-white/15 px-2.5 py-1 text-[11px] font-bold tabular-nums text-orange-100">
                  {story.won}/{story.total} levels
                </span>
              )}
            </ModeCard>
          )}
          <ModeCard
            icon={Trophy}
            title="Ranked PvP"
            line="Climb the ladder against real players"
            onClick={p.onRanked}
            className={`${veteran ? 'order-1' : 'order-2'} border-transparent bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 hover:brightness-110 text-zinc-950 shadow-[0_0_44px_rgba(245,158,11,0.4)]`}
          />
          <div className="order-3 grid sm:grid-cols-2 gap-3">
            <ModeCard
              icon={Flag}
              title="Gauntlet"
              line="Beat a chain of decks in one run"
              onClick={p.onGauntlet}
              className="bg-sky-400/10 hover:bg-sky-400/20 border-sky-300/30 text-sky-100"
            />
            <ModeCard
              icon={Play}
              title="Practice arena"
              line="Test a deck against the bot"
              onClick={p.onPractice}
              className="bg-white/5 hover:bg-white/10 border-white/15 text-zinc-100"
            />
          </div>
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-zinc-400" aria-live="polite">
            {p.syncing ? 'Syncing your collection…' : `Active deck: ${p.activeDeckName ?? 'Starter Deck'}`}
          </p>
          <button
            onClick={p.onTutorial}
            className="flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white underline-offset-4 hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <HelpCircle className="w-4 h-4" />
            How to play
          </button>
        </div>
      </section>

      {/* Daily progress and collection tools */}
      <div className="lg:col-span-5 space-y-4">
        <DailyQuests onCollected={p.onProfileChanged} />
        <div className="grid grid-cols-2 gap-2">
          {tiles.map((t) => (
            <button
              key={t.title}
              onClick={t.onClick}
              className="relative flex items-center gap-3 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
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
            className="col-span-2 flex items-center gap-3 text-left rounded-xl bg-emerald-400/[0.07] hover:bg-emerald-400/[0.12] border border-emerald-300/25 px-3.5 py-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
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