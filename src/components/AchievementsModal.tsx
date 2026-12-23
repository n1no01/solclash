'use client';

import { createPortal } from 'react-dom';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award, BookOpen, CalendarCheck, Check, CheckCheck, Crown, Flag, Flame, Gem, Hammer, HeartPulse, Layers, Lock, Medal,
  Package, Palette, Scale, ScrollText, ShieldCheck, Skull, Sparkles, Star, Swords, Target, TrendingUp, Trophy, UserRound, Users, X, Zap,
  type LucideIcon,
} from 'lucide-react';
import { sfx } from '@/lib/sound';

type Tier = 'bronze' | 'silver' | 'gold' | 'diamond';

interface Achievement {
  id: string;
  group: string;
  title: string;
  description: string;
  tier: Tier;
  icon: string;
  secret: boolean;
  target: number;
  progress: number;
  reward: { shards: number; packs: number };
  done: boolean;
  claimed: boolean;
}

interface State {
  achievements: Achievement[];
  claimable: number;
  earned: { shards: number; packs: number };
  waiting: { shards: number; packs: number };
}

const ICONS: Record<string, LucideIcon> = {
  swords: Swords, flame: Flame, shield: ShieldCheck, zap: Zap, trend: TrendingUp, heart: HeartPulse, crown: Crown,
  users: Users, scale: Scale, skull: Skull, trophy: Trophy, flag: Flag, book: BookOpen, gem: Gem, layers: Layers,
  package: Package, hammer: Hammer, sparkles: Sparkles, calendar: CalendarCheck, user: UserRound, palette: Palette,
  award: Award, medal: Medal, star: Star, target: Target, check: CheckCheck,
};

const GROUP_ICON: Record<string, LucideIcon> = {
  Story: ScrollText, Battle: Swords, Ranked: Trophy, Gauntlet: Flag, Collection: BookOpen, Elements: Palette, 'Packs and crafting': Hammer, 'Daily and profile': CalendarCheck,
};
const GROUP_ORDER = ['Story', 'Battle', 'Ranked', 'Gauntlet', 'Collection', 'Elements', 'Packs and crafting', 'Daily and profile'];

/** Medal colours per tier: [light, base, dark, glow]. */
const TIER: Record<Tier, { a: string; b: string; c: string; glow: string; label: string }> = {
  bronze: { a: '#f0b27a', b: '#c0773a', c: '#6b3a16', glow: 'rgba(205,127,50,.55)', label: 'Bronze' },
  silver: { a: '#f1f5f9', b: '#a9b4c4', c: '#586274', glow: 'rgba(203,213,225,.5)', label: 'Silver' },
  gold: { a: '#fde68a', b: '#f5b301', c: '#92600a', glow: 'rgba(251,191,36,.6)', label: 'Gold' },
  diamond: { a: '#cffafe', b: '#67e8f9', c: '#7c3aed', glow: 'rgba(125,211,252,.65)', label: 'Diamond' },
};

type Filter = 'all' | 'ready' | 'progress' | 'collected';

function Ring({ value, size, stroke, children }: { value: number; size: number; stroke: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={`ring-${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fde68a" />
            <stop offset="1" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#ring-${size})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
          style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

function Medal_({ a, size = 56 }: { a: Achievement; size?: number }) {
  const t = TIER[a.tier];
  const Icon = ICONS[a.icon] ?? Award;
  const locked = !a.done && !a.claimed;
  return (
    <div
      className={`relative shrink-0 ${a.done && !a.claimed ? 'ach-ready-medal' : ''}`}
      style={{ width: size, height: size }}
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: locked
            ? 'conic-gradient(from 210deg, #3f3f46, #27272a, #52525b, #27272a, #3f3f46)'
            : `conic-gradient(from 210deg, ${t.a}, ${t.b}, ${t.c}, ${t.b}, ${t.a})`,
          boxShadow: locked ? 'none' : `0 0 ${a.done && !a.claimed ? 22 : 12}px ${t.glow}, inset 0 1px 2px rgba(255,255,255,.5)`,
        }}
      />
      <div
        className="absolute rounded-full grid place-items-center"
        style={{
          inset: size * 0.09,
          background: locked
            ? 'radial-gradient(circle at 35% 30%, #3f3f46, #18181b)'
            : `radial-gradient(circle at 35% 28%, ${t.a}, ${t.b} 55%, ${t.c})`,
        }}
      >
        {a.secret ? (
          <Lock className="text-zinc-500" style={{ width: size * 0.4, height: size * 0.4 }} />
        ) : (
          <Icon
            className={locked ? 'text-zinc-500' : 'text-zinc-950/80'}
            style={{ width: size * 0.44, height: size * 0.44 }}
            strokeWidth={2.4}
          />
        )}
      </div>
      {a.claimed && (
        <span className="absolute -right-0.5 -bottom-0.5 grid place-items-center rounded-full bg-emerald-400 text-zinc-950 ring-2 ring-zinc-900" style={{ width: size * 0.34, height: size * 0.34 }}>
          <Check style={{ width: size * 0.22, height: size * 0.22 }} strokeWidth={4} />
        </span>
      )}
    </div>
  );
}

/** The Achievements tile for the hub. It shows progress at a glance and how many rewards are waiting. */
export function AchievementsTile({ onCollected }: { onCollected: () => void }) {
  const [state, setState] = useState<State | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/achievements', { cache: 'no-store' });
      if (res.ok) setState(await res.json());
    } catch {
      /* the next visit will try again */
    }
  }, []);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const res = await fetch('/api/achievements', { cache: 'no-store' });
        if (res.ok && !off) setState(await res.json());
      } catch {
        /* ignore */
      }
    })();
    return () => {
      off = true;
    };
  }, []);

  const done = state?.achievements.filter((a) => a.claimed).length ?? 0;
  const total = state?.achievements.length ?? 0;
  const ready = state?.claimable ?? 0;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`relative col-span-2 flex items-center gap-3 text-left rounded-xl border px-3.5 py-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300 ${
          ready > 0 ? 'bg-amber-300/10 hover:bg-amber-300/15 border-amber-300/40 ach-tile-ready' : 'bg-white/5 hover:bg-white/10 border-white/10'
        }`}
      >
        <Ring value={total ? done / total : 0} size={40} stroke={4}>
          <Trophy className="w-4 h-4 text-amber-300" />
        </Ring>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold leading-tight">Achievements</span>
          <span className="block text-xs text-zinc-400 truncate">
            {state ? (ready > 0 ? `${ready} reward${ready > 1 ? 's' : ''} ready to collect` : `${done} of ${total} collected`) : 'Goals with shard rewards'}
          </span>
        </span>
        {ready > 0 && (
          <span className="min-w-6 h-6 px-1.5 rounded-full bg-amber-300 text-zinc-950 text-xs font-black grid place-items-center">{ready}</span>
        )}
      </button>
      {open && (
        <AchievementsModal
          state={state}
          onState={setState}
          onCollected={onCollected}
          onClose={() => {
            setOpen(false);
            void load();
          }}
        />
      )}
    </>
  );
}

function AchievementsModal({
  state,
  onState,
  onCollected,
  onClose,
}: {
  state: State | null;
  onState: (s: State) => void;
  onCollected: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [popped, setPopped] = useState<string[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const all = useMemo(() => state?.achievements ?? [], [state]);
  const collected = all.filter((a) => a.claimed).length;
  const total = all.length;

  const counts = useMemo(
    () => ({
      all: all.length,
      ready: all.filter((a) => a.done && !a.claimed).length,
      progress: all.filter((a) => !a.done).length,
      collected: all.filter((a) => a.claimed).length,
    }),
    [all]
  );

  const matches = useCallback(
    (a: Achievement) => (filter === 'all' ? true : filter === 'ready' ? a.done && !a.claimed : filter === 'progress' ? !a.done : a.claimed),
    [filter]
  );

  const groups = useMemo(() => {
    const by = new Map<string, Achievement[]>();
    for (const a of all) by.set(a.group, [...(by.get(a.group) ?? []), a]);
    return GROUP_ORDER.filter((g) => by.has(g)).map((g) => {
      const items = by.get(g) ?? [];
      return {
        name: g,
        total: items.length,
        got: items.filter((a) => a.claimed).length,
        // Ready first, then closest to done, collected last.
        items: items
          .filter(matches)
          .sort((a, b) => Number(a.claimed) - Number(b.claimed) || Number(b.done) - Number(a.done) || b.progress / b.target - a.progress / a.target),
      };
    }).filter((g) => g.items.length > 0);
  }, [all, matches]);

  // The three unfinished goals that are closest to done: a reason to play one more match.
  const closest = useMemo(
    () =>
      all
        .filter((a) => !a.done && !a.secret && a.target > 1)
        .sort((a, b) => b.progress / b.target - a.progress / a.target)
        .slice(0, 3),
    [all]
  );

  const call = async (body: object, key: string, ids: string[]) => {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch('/api/achievements/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not collect.');
      onState({ achievements: data.achievements, claimable: data.claimable, earned: data.earned, waiting: data.waiting });
      setPopped(ids);
      sfx('coin');
      onCollected();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not collect.');
    } finally {
      setBusy(null);
    }
  };

  const collectOne = (id: string) => call({ id }, id, [id]);
  const collectAll = () => call({ all: true }, 'all', all.filter((a) => a.done && !a.claimed).map((a) => a.id));

  const chips: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'ready', label: 'Ready' },
    { key: 'progress', label: 'In progress' },
    { key: 'collected', label: 'Collected' },
  ];

  // Rendered straight into <body> so no parent stacking context can let the nav or footer show through.
  return createPortal(
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-end sm:items-center justify-center z-[200] sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ach-title"
        onClick={(e) => e.stopPropagation()}
        className="ach-sheet relative flex flex-col w-full sm:max-w-3xl h-[96dvh] sm:h-auto sm:max-h-[90dvh] overflow-hidden rounded-t-3xl sm:rounded-3xl border border-amber-200/20 text-zinc-100 shadow-2xl"
        style={{ background: 'radial-gradient(120% 70% at 50% -10%, #2a2142 0%, #14121f 55%, #0d0c14 100%)' }}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header: the part you want to see every time */}
        <header className="shrink-0 px-4 sm:px-6 pt-5 pb-3">
          <div className="flex items-center gap-4 pr-10">
            <Ring value={total ? collected / total : 0} size={84} stroke={8}>
              <div className="text-center leading-none">
                <div className="text-xl font-black tabular-nums">{collected}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">of {total}</div>
              </div>
            </Ring>
            <div className="min-w-0 flex-1">
              <h2 id="ach-title" className="text-2xl font-black leading-tight tracking-tight">
                Achievements
              </h2>
              <p className="mt-1 text-sm text-zinc-300 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="inline-flex items-center gap-1 text-amber-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  {(state?.earned.shards ?? 0).toLocaleString('en-US')} shards earned
                </span>
                {state && state.earned.packs > 0 && (
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <Package className="w-3.5 h-3.5" />
                    {state.earned.packs} free packs
                  </span>
                )}
              </p>
            </div>
          </div>

          {counts.ready > 0 && (
            <button
              onClick={() => void collectAll()}
              disabled={busy !== null}
              className="ach-cta mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 text-zinc-950 font-black py-2.5 text-sm cursor-pointer hover:brightness-110 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              Collect all ({counts.ready}) · {(state?.waiting.shards ?? 0).toLocaleString('en-US')} shards
              {state && state.waiting.packs > 0 ? ` + ${state.waiting.packs} pack${state.waiting.packs > 1 ? 's' : ''}` : ''}
            </button>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label="Filter achievements">
            {chips.map((c) => (
              <button
                key={c.key}
                role="tab"
                aria-selected={filter === c.key}
                onClick={() => setFilter(c.key)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition ${
                  filter === c.key ? 'bg-amber-300 text-zinc-950 border-amber-300' : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {c.label} <span className="opacity-70 tabular-nums">{counts[c.key]}</span>
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-6 border-t border-white/10">
          {!state && <p className="py-10 text-center text-sm text-zinc-400">Loading…</p>}

          {state && filter === 'all' && closest.length > 0 && (
            <section className="mt-4" aria-label="Closest to finishing">
              <h3 className="text-sm font-black text-zinc-200 mb-2">Almost there</h3>
              <ul className="grid gap-2 sm:grid-cols-3">
                {closest.map((a) => (
                  <li key={a.id} className="flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 p-2.5">
                    <Medal_ a={a} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{a.title}</p>
                      <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300" style={{ width: `${(a.progress / a.target) * 100}%` }} />
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                        {a.progress.toLocaleString('en-US')} / {a.target.toLocaleString('en-US')}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {state && groups.length === 0 && (
            <p className="py-10 text-center text-sm text-zinc-400">
              {filter === 'ready' ? 'Nothing to collect yet. Play a match and check back.' : 'Nothing here yet.'}
            </p>
          )}

          {groups.map((g) => {
            const GIcon = GROUP_ICON[g.name] ?? Award;
            return (
              <section key={g.name} className="mt-6" aria-label={g.name}>
                <div className="flex items-center gap-2 mb-2.5">
                  <GIcon className="w-4 h-4 text-amber-200" />
                  <h3 className="text-sm font-black">{g.name}</h3>
                  <span className="text-xs text-zinc-400 tabular-nums">
                    {g.got}/{g.total}
                  </span>
                  <div className="ml-1 h-1 flex-1 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-amber-300/80" style={{ width: `${(g.got / g.total) * 100}%` }} />
                  </div>
                </div>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {g.items.map((a) => {
                    const ready = a.done && !a.claimed;
                    const t = TIER[a.tier];
                    return (
                      <li
                        key={a.id}
                        className={`relative flex items-center gap-3 rounded-2xl border p-3 transition ${popped.includes(a.id) ? 'ach-pop' : ''} ${
                          ready
                            ? 'border-amber-300/60 bg-gradient-to-br from-amber-300/15 to-amber-300/5 ach-card-ready'
                            : a.claimed
                              ? 'border-white/10 bg-white/[.06]'
                              : 'border-white/[.07] bg-black/20'
                        }`}
                      >
                        <Medal_ a={a} />
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-bold leading-tight ${!a.done && !a.claimed ? 'text-zinc-300' : ''}`}>{a.title}</p>
                          <p className="text-xs text-zinc-400 leading-snug mt-0.5">{a.description}</p>
                          {!a.done && !a.secret && a.target > 1 ? (
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${Math.max(3, (a.progress / a.target) * 100)}%`, background: `linear-gradient(90deg, ${t.b}, ${t.a})` }} />
                              </div>
                              <span className="text-[11px] text-zinc-400 tabular-nums">
                                {a.progress.toLocaleString('en-US')}/{a.target.toLocaleString('en-US')}
                              </span>
                            </div>
                          ) : null}
                          <p className={`mt-1.5 flex items-center gap-2.5 text-xs ${a.claimed ? 'text-zinc-500' : 'text-amber-200'}`}>
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Sparkles className="w-3 h-3" />
                              {a.reward.shards}
                            </span>
                            {a.reward.packs > 0 && (
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <Package className="w-3 h-3" />
                                {a.reward.packs} pack{a.reward.packs > 1 ? 's' : ''}
                              </span>
                            )}
                            <span className="ml-auto text-[10px] font-bold" style={{ color: a.claimed || a.done ? t.b : '#71717a' }}>
                              {t.label}
                            </span>
                          </p>
                        </div>
                        {ready && (
                          <button
                            onClick={() => void collectOne(a.id)}
                            disabled={busy !== null}
                            className="shrink-0 px-3 py-2 rounded-xl bg-amber-300 text-zinc-950 text-xs font-black hover:brightness-110 disabled:opacity-50 cursor-pointer ach-cta"
                          >
                            Collect
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}