'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, Crown, Flame, Loader2, Lock, ScrollText, Star, Swords, X } from 'lucide-react';
import { PvpArena } from '@/components/PvpArena';
import { btnPrimary } from '@/components/DraftPicker';
import { CARDS_DATABASE } from '@/data/cards';
import { CHAPTERS, FINAL_CHAPTER, LEVEL_ORDER, STAR2_LP_SHARE, STAR_BONUS_SHARDS, STORY_START_LP, levelById, previousLevelId, type StoryChapter, type StoryLevel } from '@/data/story';
import { cardImageUrl } from '@/lib/cardImage';
import { useMusic } from '@/lib/music';
import type { PvpClientState } from '@/types/pvp';

type Progress = Record<string, { stars: number; bestRounds: number | null }>;
interface StoryState {
  progress: Progress;
  rewarded: string[];
  match: PvpClientState | null;
  activeLevelId: string | null;
  ending: string | null;
}

const INTRO_KEY = 'solclash_story_intro';

const cardOf = (id: string) => CARDS_DATABASE.find((c) => c.id === id);

function Stars({ n, size = 'w-4 h-4' }: { n: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Star key={i} className={`${size} ${i < n ? 'text-amber-300 fill-amber-300' : 'text-white/15'}`} />
      ))}
    </span>
  );
}

const ELEMENT_STYLE: Record<string, string> = {
  FIRE: 'bg-rose-400/15 text-rose-200 border-rose-300/30',
  WATER: 'bg-cyan-400/15 text-cyan-200 border-cyan-300/30',
  EARTH: 'bg-emerald-400/15 text-emerald-200 border-emerald-300/30',
  WIND: 'bg-teal-300/15 text-teal-100 border-teal-200/30',
  LIGHT: 'bg-amber-300/15 text-amber-100 border-amber-200/30',
  DARK: 'bg-purple-400/15 text-purple-200 border-purple-300/30',
};

/** How many cards of each element a level's deck has. Shows the theme without giving away the cards. */
function elementMix(level: StoryLevel): Array<[string, number]> {
  const n = new Map<string, number>();
  for (const [id, q] of Object.entries(level.deck)) {
    const c = cardOf(id);
    if (c) n.set(c.element, (n.get(c.element) ?? 0) + q);
  }
  return [...n].sort((x, y) => y[1] - x[1]);
}

/** Phones held upright get the tall map, everything else the wide one. */
const TALL_QUERY = '(max-aspect-ratio: 1/1)';
const subscribeTall = (cb: () => void) => {
  const m = window.matchMedia(TALL_QUERY);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

/** A smooth curve from one level to the next (Catmull-Rom turned into a bezier). */
function segmentPath(pts: { x: number; y: number }[], i: number): string {
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(pts.length - 1, i + 2)];
  const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
  const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
  return `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`;
}

function Overlay({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
    >
      <div
        className="relative bg-zinc-900 border border-white/15 rounded-3xl max-w-md w-full max-h-[92dvh] overflow-y-auto overflow-x-hidden p-6 space-y-4 shadow-2xl banner-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

function StoryText({ lines }: { lines: string[] }) {
  return (
    <div className="space-y-3">
      {lines.map((l, i) => (
        <p key={i} className="text-sm leading-relaxed text-zinc-200">
          {l}
        </p>
      ))}
    </div>
  );
}

export function StoryScreen({
  walletAddress,
  onExit,
  onChanged,
}: {
  walletAddress: string;
  onExit: () => void;
  /** Shards, free packs or cards changed. */
  onChanged: () => void;
}) {
  useMusic('menu');
  const tall = useSyncExternalStore(subscribeTall, () => window.matchMedia(TALL_QUERY).matches, () => false);
  // Height of the map in the same units as its width (100): 56.25 for 16:9, 177.78 for 9:16.
  const mapH = tall ? 100 * (16 / 9) : 100 * (9 / 16);
  const spot = (l: { pos: { x: number; y: number }; posTall: { x: number; y: number } }) => (tall ? l.posTall : l.pos);
  const [state, setState] = useState<StoryState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState<PvpClientState | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reading, setReading] = useState<{ chapter: StoryChapter; kind: 'intro' | 'outro'; card?: string; cardShards?: number } | null>(null);
  const outroFor = useRef<{ chapterId: string; card: string; shards?: number } | null>(null);
  /** Set when a win of the last level should open the ending choice. */
  const finaleNext = useRef<{ card?: string; shards?: number } | null>(null);
  const [finale, setFinale] = useState<{ card?: string; shards?: number; step: 'choose' | 'epilogue' } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const centered = useRef(false);
  const centeredKind = useRef(false);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  const load = useCallback(async (first = false) => {
    try {
      const res = await fetch('/api/story', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not load the story.');
      const s = data as StoryState;
      setState(s);
      if (first && Object.keys(s.progress).length === 0) {
        let seen = false;
        try {
          seen = localStorage.getItem(INTRO_KEY) === '1';
        } catch {
          /* private mode */
        }
        if (!seen) setReading({ chapter: CHAPTERS[0], kind: 'intro' });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error. Try again.');
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(true), 0);
    return () => clearTimeout(t);
  }, [load]);

  const closeIntro = () => {
    try {
      localStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* ignore */
    }
    setReading(null);
  };

  const startFight = async (levelId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/story/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not start the fight.');
      setOpenId(null);
      setPlaying(data.match as PvpClientState);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const saveEnding = async () => {
    if (!pick) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/story/ending', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ending: pick }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not save your ending.');
      setState((st) => (st ? { ...st, ending: data.ending ?? pick } : st));
      setFinale((f) => (f ? { ...f, step: 'epilogue' } : f));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error. Try again.');
    } finally {
      setBusy(false);
    }
  };

  /* ---------- a fight is running ---------- */
  if (playing) {
    return (
      <PvpArena
        key={playing.matchId}
        initial={playing}
        walletAddress={walletAddress}
        playUrl="/api/story/play"
        matchUrl="/api/story"
        lobbyLabel="Story"
        onFinal={(m) => {
          if (m.story) {
            onChanged();
            const lastLevel = FINAL_CHAPTER?.levels[FINAL_CHAPTER.levels.length - 1];
            if (lastLevel && m.story.levelId === lastLevel.id && m.story.stars > 0) {
              finaleNext.current = { card: m.story.chapterCard, shards: m.story.chapterCardShards };
            } else if (m.story.chapterCard) {
              const found = levelById(m.story.levelId);
              if (found) outroFor.current = { chapterId: found.chapter.id, card: m.story.chapterCard, shards: m.story.chapterCardShards };
            }
          }
        }}
        onExit={() => {
          centered.current = false; // the map centres on the player again
          setPlaying(null);
          void load();
          const fin = finaleNext.current;
          finaleNext.current = null;
          if (fin) {
            setPick(null);
            setFinale({ card: fin.card, shards: fin.shards, step: 'choose' });
            return;
          }
          const o = outroFor.current;
          outroFor.current = null;
          const chapter = o && CHAPTERS.find((c) => c.id === o.chapterId);
          if (o && chapter) setReading({ chapter, kind: 'outro', card: o.card, cardShards: o.shards });
        }}
      />
    );
  }

  const progress = state?.progress ?? {};
  const totalStars = Object.values(progress).reduce((n, p) => n + p.stars, 0);
  const maxStars = CHAPTERS.reduce((n, c) => n + c.levels.length * 3, 0);
  const open = openId ? levelById(openId) : null;
  const finalLast = FINAL_CHAPTER?.levels[FINAL_CHAPTER.levels.length - 1];
  const chosenEnding = FINAL_CHAPTER?.endings?.find((e) => e.id === state?.ending) ?? null;
  const endingChoice = FINAL_CHAPTER?.endings?.find((e) => e.id === pick) ?? null;

  // The first level that is open and not won yet: where the player stands on the map.
  let frontier: { levelId: string; pos: { x: number; y: number } } | null = null;
  for (const chapter of CHAPTERS) {
    for (let i = 0; i < chapter.levels.length && !frontier; i++) {
      const l = chapter.levels[i];
      const prev = previousLevelId(chapter, i);
      const unlocked = prev === null || (progress[prev]?.stars ?? 0) > 0;
      if (unlocked && (progress[l.id]?.stars ?? 0) === 0) frontier = { levelId: l.id, pos: spot(l) };
    }
  }
  const lastChapter = CHAPTERS[CHAPTERS.length - 1];
  const centerAt = frontier?.pos ?? (tall ? lastChapter.focusTall : lastChapter.focus);
  const currentChapter = (frontier && levelById(frontier.levelId)?.chapter) || lastChapter;

  return (
    <div className="fixed inset-0 bg-[#06070d] text-zinc-100 select-none">
      {/* The world map. It always covers the screen and can be dragged or scrolled. */}
      <div
        ref={(el) => {
          scroller.current = el;
          if (el && state && (!centered.current || centeredKind.current !== tall)) {
            centered.current = true;
            centeredKind.current = tall;
            requestAnimationFrame(() => {
              const map = el.firstElementChild as HTMLElement | null;
              if (!map) return;
              el.scrollTo({
                left: (centerAt.x / 100) * map.offsetWidth - el.clientWidth / 2,
                top: (centerAt.y / 100) * map.offsetHeight - el.clientHeight / 2,
              });
            });
          }
        }}
        className="absolute inset-0 overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing touch-pan-x touch-pan-y"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || !scroller.current) return;
          drag.current = { x: e.clientX, y: e.clientY, left: scroller.current.scrollLeft, top: scroller.current.scrollTop, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !scroller.current) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
          scroller.current.scrollLeft = d.left - dx;
          scroller.current.scrollTop = d.top - dy;
        }}
        onPointerUp={() => {
          // Leave `moved` set for the click that follows, then clear it.
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        <div
          className="relative [container-type:inline-size]"
          style={tall ? { width: 'max(130vw, calc(100dvh * 9 / 16 * 1.3))', aspectRatio: '9 / 16' } : { width: 'max(100vw, calc(100dvh * 16 / 9))', aspectRatio: '16 / 9' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={tall ? '/story-map-tall.webp' : '/story-map.webp'} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/10" />

          {/* The road between the levels */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 100 ${mapH}`} preserveAspectRatio="none" aria-hidden>
            {(() => {
              // One road through every level, chapter after chapter.
              const pts = LEVEL_ORDER.map((l) => ({ x: spot(l).x, y: spot(l).y * (mapH / 100) }));
              return pts.slice(0, -1).map((_, i) => {
                const done = (progress[LEVEL_ORDER[i].id]?.stars ?? 0) > 0;
                const d = segmentPath(pts, i);
                return (
                  <g key={LEVEL_ORDER[i].id}>
                    <path d={d} fill="none" stroke="rgba(0,0,0,0.55)" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: done ? 7 : 5 }} />
                    <path
                      d={d}
                      fill="none"
                      stroke={done ? '#fcd34d' : 'rgba(255,255,255,0.55)'}
                      strokeLinecap="round"
                      strokeDasharray={done ? undefined : '1 9'}
                      vectorEffect="non-scaling-stroke"
                      style={{ strokeWidth: done ? 3.5 : 3, filter: done ? 'drop-shadow(0 0 6px rgba(251,191,36,0.9))' : undefined }}
                    />
                  </g>
                );
              });
            })()}
          </svg>

          {/* One name tag per chapter, above its road */}
          {CHAPTERS.map((chapter, ci) => {
            const at = tall ? chapter.tagTall : chapter.tag;
            const prev = ci === 0 ? null : CHAPTERS[ci - 1].levels[CHAPTERS[ci - 1].levels.length - 1].id;
            const unlockedCh = prev === null || (progress[prev]?.stars ?? 0) > 0;
            const done = chapter.levels.every((l) => (progress[l.id]?.stars ?? 0) > 0);
            return (
              <div
                key={`tag-${chapter.id}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center text-center"
                style={{ left: `${at.x}%`, top: `${at.y}%`, zIndex: 5 }}
              >
                <span
                  className={`flex items-center gap-1.5 rounded-full backdrop-blur-sm border px-3 py-1.5 text-[clamp(10px,1.05cqw,15px)] font-bold ${
                    done ? 'bg-amber-950/80 border-amber-300/50 text-amber-100' : unlockedCh ? 'bg-black/70 border-orange-300/40 text-orange-50' : 'bg-black/65 border-white/15 text-zinc-300'
                  }`}
                >
                  {!unlockedCh && <Lock className="w-[1.1em] h-[1.1em] text-zinc-400" />}
                  {chapter.name}
                </span>
                <span className="mt-1 text-[clamp(9px,0.85cqw,12px)] text-zinc-100/85 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                  {chapter.faction}
                  {!unlockedCh ? ' · locked' : chapter.id === FINAL_CHAPTER?.id && chosenEnding ? ` · ${chosenEnding.title}` : done ? ' · complete' : ''}
                </span>
              </div>
            );
          })}

          {/* Levels */}
          {state &&
            CHAPTERS.map((chapter) =>
              chapter.levels.map((level, i) => {
                const p = progress[level.id];
                const prev = previousLevelId(chapter, i);
                const unlocked = prev === null || (progress[prev]?.stars ?? 0) > 0;
                const isHere = frontier?.levelId === level.id;
                const boss = i === chapter.levels.length - 1;
                                const size = boss ? 'w-[clamp(44px,4.6cqw,74px)]' : 'w-[clamp(34px,3.5cqw,58px)]';
                return (
                  <div
                    key={level.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 group"
                    style={{ left: `${spot(level).x}%`, top: `${spot(level).y}%`, zIndex: isHere ? 20 : 10 }}
                  >
                    {isHere && (
                      <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-[0.6em] animate-bounce text-orange-300 drop-shadow-[0_0_10px_rgba(251,146,60,0.9)]" aria-hidden>
                        <Flame className="w-[clamp(18px,1.9cqw,30px)] h-[clamp(18px,1.9cqw,30px)] fill-orange-400/60" />
                      </span>
                    )}
                    <button
                      disabled={!unlocked}
                      onClick={() => setOpenId(level.id)}
                      aria-label={`${level.name}${p ? `, ${p.stars} of 3 stars` : unlocked ? ', open' : ', locked'}`}
                      className={`relative ${size} aspect-square cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none`}
                    >
                      <span
                        className={`absolute inset-[8%] rotate-45 rounded-[22%] border-2 shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition group-hover:scale-110 group-focus-within:scale-110 ${
                          p
                            ? 'bg-gradient-to-br from-amber-300 to-orange-500 border-amber-100'
                            : unlocked
                              ? 'bg-gradient-to-br from-orange-400 to-rose-600 border-orange-100 animate-pulse'
                              : 'bg-zinc-800/90 border-zinc-500/60'
                        } ${isHere ? 'ring-4 ring-orange-300/50' : ''}`}
                      />
                      <span className="relative flex items-center justify-center w-full h-full font-black text-[clamp(13px,1.35cqw,22px)] text-zinc-950">
                        {!unlocked ? <Lock className="w-[42%] h-[42%] text-zinc-400" /> : boss ? <Crown className="w-[48%] h-[48%]" /> : i + 1}
                      </span>
                    </button>
                    {p && (
                      <span className="absolute left-1/2 -translate-x-1/2 top-full mt-[0.15em] flex gap-px pointer-events-none">
                        {[0, 1, 2].map((k) => (
                          <Star
                            key={k}
                            className={`w-[clamp(9px,0.95cqw,15px)] h-[clamp(9px,0.95cqw,15px)] drop-shadow ${k < p.stars ? 'text-amber-300 fill-amber-300' : 'text-black/60 fill-black/40'}`}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                );
              })
            )}
        </div>
      </div>

      {/* Top bar */}
      <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between gap-3 px-3 sm:px-5 py-3 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <button
          onClick={onExit}
          className="pointer-events-auto flex items-center gap-1.5 text-xs font-semibold text-zinc-200 hover:text-white bg-black/50 hover:bg-black/70 backdrop-blur px-3 py-2 rounded-lg border border-white/15 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Home
        </button>
        <h1 className="text-xl sm:text-3xl font-black tracking-tight flex items-center gap-2 [text-shadow:0_2px_12px_rgba(0,0,0,0.9)]">
          <ScrollText className="w-5 h-5 sm:w-6 sm:h-6 text-orange-300" />
          Story
        </h1>
        <span className="text-xs text-zinc-200 tabular-nums rounded-lg bg-black/50 backdrop-blur border border-white/15 px-3 py-2" aria-label={`${totalStars} of ${maxStars} stars`}>
          <Star className="inline w-3.5 h-3.5 text-amber-300 fill-amber-300 -mt-0.5 mr-1" />
          {totalStars}/{maxStars}
        </span>
      </div>

      {/* Current chapter */}
      {state && (
        <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 z-30 max-w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-orange-300/25 bg-black/70 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-3">
          <p className="text-[11px] text-orange-200/80">Chapter {currentChapter.number} · {currentChapter.faction}</p>
          <p className="font-black text-base sm:text-lg leading-tight flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-300 shrink-0" />
            {currentChapter.name}
          </p>
          <div className="mt-1.5 flex items-center justify-between gap-4 text-xs text-zinc-300">
            <span>
              {currentChapter.levels.filter((l) => (progress[l.id]?.stars ?? 0) > 0).length} of {currentChapter.levels.length} levels won
              {state.rewarded.includes(currentChapter.id) && <span className="ml-2 text-amber-300 font-semibold">Complete</span>}
            </span>
            <button onClick={() => setReading({ chapter: currentChapter, kind: 'intro' })} className="underline underline-offset-4 hover:text-white cursor-pointer">
              Read the intro
            </button>
          </div>
        </div>
      )}

      {!state && !error && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 text-zinc-300 text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading the map…
        </div>
      )}
      {error && (
        <div className="absolute top-16 inset-x-0 z-40 mx-auto w-fit max-w-[90vw] rounded-xl border border-rose-400/30 bg-rose-950/90 text-rose-200 text-sm px-4 py-3" role="alert">
          {error}
        </div>
      )}

      {/* ---------- level ---------- */}
      {open && (
        <Overlay onClose={() => setOpenId(null)} label={open.level.name}>
          <div>
            <p className="text-xs text-orange-200/70">
              Chapter {open.chapter.number} · Level {open.index + 1}
            </p>
            <h2 className="text-2xl font-black tracking-tight">{open.level.name}</h2>
            <p className="text-sm text-zinc-400">
              {open.level.foeName}, {open.level.foeTitle}
            </p>
          </div>
          <StoryText lines={open.level.before} />
          {open.level.rule && (
            <div className="rounded-xl border border-orange-300/30 bg-orange-400/10 px-4 py-3">
              <p className="text-sm font-bold text-orange-200">{open.level.rule.label}</p>
              <p className="text-sm text-zinc-300">{open.level.rule.text}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-zinc-400 mb-2">Their deck</p>
            <div className="flex flex-wrap gap-1.5">
              {elementMix(open.level).map(([el, n]) => (
                <span key={el} className={`text-xs font-bold rounded-full border px-2.5 py-1 ${ELEMENT_STYLE[el] ?? 'bg-white/10 border-white/20'}`}>
                  {el.charAt(0) + el.slice(1).toLowerCase()} · {n}
                </span>
              ))}
            </div>
          </div>
          <ul className="text-xs text-zinc-400 space-y-1">
            <li className="flex items-center gap-2"><Stars n={1} size="w-3.5 h-3.5" /> Win the fight</li>
            <li className="flex items-center gap-2"><Stars n={2} size="w-3.5 h-3.5" /> Win with at least {Math.round(STAR2_LP_SHARE * 100)}% of your {(open.level.rule?.myLp ?? STORY_START_LP).toLocaleString('en-US')} life points left</li>
            <li className="flex items-center gap-2"><Stars n={3} size="w-3.5 h-3.5" /> Do both and win by round {open.level.parRounds}</li>
          </ul>
          <p className="text-xs text-zinc-400">
            First win: <span className="font-bold text-amber-200">{open.level.shards} shards</span>
            {open.level.pack ? <> and <span className="font-bold text-amber-200">a free pack</span></> : null}
            . Each new star: {STAR_BONUS_SHARDS} shards.
          </p>
          <button
            onClick={() => {
              if (state?.activeLevelId === open.level.id && state.match) {
                setOpenId(null);
                setPlaying(state.match);
              } else {
                void startFight(open.level.id);
              }
            }}
            disabled={busy}
            className={`${btnPrimary} w-full`}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
            {state?.activeLevelId === open.level.id ? 'Resume the fight' : (progress[open.level.id] ? 'Fight again' : 'Fight')}
          </button>
          {open.level.id === finalLast?.id && (progress[open.level.id]?.stars ?? 0) > 0 && (
            <button
              onClick={() => {
                setOpenId(null);
                setPick(state?.ending ?? null);
                setFinale({ step: 'choose' });
              }}
              className="w-full rounded-xl border border-amber-300/40 bg-amber-300/10 hover:bg-amber-300/20 px-4 py-3 text-sm font-bold text-amber-200 transition cursor-pointer"
            >
              {chosenEnding ? `Your ending: ${chosenEnding.name}. Change it` : 'Choose your ending'}
            </button>
          )}
        </Overlay>
      )}

      {/* ---------- chapter intro and outro ---------- */}
      {reading && (
        <Overlay onClose={() => (reading.kind === 'intro' ? closeIntro() : setReading(null))} label={reading.chapter.name}>
          <div>
            <p className="text-xs text-orange-200/70">Chapter {reading.chapter.number}</p>
            <h2 className="text-2xl font-black tracking-tight">{reading.chapter.name}</h2>
          </div>
          <StoryText lines={reading.kind === 'intro' ? reading.chapter.intro : reading.chapter.outro} />
          {reading.kind === 'outro' && reading.card && cardOf(reading.card) && (
            <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-3 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cardImageUrl(cardOf(reading.card)!.image)}
                alt={cardOf(reading.card)!.name}
                className="w-16 aspect-[3/4] object-cover rounded-lg border border-white/10"
              />
              <div>
                <p className="text-xs text-amber-200/80">Chapter reward</p>
                <p className="font-black text-amber-200">{cardOf(reading.card)!.name}</p>
                <p className="text-xs text-zinc-400">{reading.cardShards ? `You already own the most copies, so it was paid as ${reading.cardShards} shards.` : 'Added to your collection.'}</p>
              </div>
            </div>
          )}
          <button onClick={() => (reading.kind === 'intro' ? closeIntro() : setReading(null))} className={`${btnPrimary} w-full`}>
            {reading.kind === 'intro' ? 'Begin' : 'Continue'}
          </button>
        </Overlay>
      )}

      {/* ---------- the ending ---------- */}
      {finale && FINAL_CHAPTER?.endings && (
        <Overlay onClose={() => setFinale(null)} label="Choose your ending">
          {finale.step === 'choose' ? (
            <>
              <div>
                <p className="text-xs text-orange-200/70">Chapter {FINAL_CHAPTER.number}</p>
                <h2 className="text-2xl font-black tracking-tight">{FINAL_CHAPTER.name}</h2>
              </div>
              <StoryText lines={FINAL_CHAPTER.outro} />
              <p className="text-sm font-bold text-amber-200">What do you do with the six shards?</p>
              <div className="space-y-2" role="radiogroup" aria-label="Endings">
                {FINAL_CHAPTER.endings.map((e) => (
                  <button
                    key={e.id}
                    role="radio"
                    aria-checked={pick === e.id}
                    onClick={() => setPick(e.id)}
                    className={`w-full text-left rounded-xl border px-4 py-3 transition cursor-pointer ${
                      pick === e.id ? 'border-amber-300 bg-amber-300/15' : 'border-white/15 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <p className="font-black text-sm">{e.name}</p>
                    <p className="text-xs text-zinc-300 mt-0.5">{e.pitch}</p>
                  </button>
                ))}
              </div>
              <p className="text-xs text-zinc-400">You can change your mind later by replaying the last level of this chapter.</p>
              <button onClick={() => void saveEnding()} disabled={!pick || busy} className={`${btnPrimary} w-full`}>
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {pick ? 'Confirm this ending' : 'Pick an ending'}
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="text-xs text-orange-200/70">{endingChoice?.name}</p>
                <h2 className="text-2xl font-black tracking-tight">{endingChoice?.title}</h2>
              </div>
              <StoryText lines={endingChoice?.epilogue ?? []} />
              {finale.card && cardOf(finale.card) && (
                <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cardImageUrl(cardOf(finale.card)!.image)}
                    alt={cardOf(finale.card)!.name}
                    className="w-16 aspect-[3/4] object-cover rounded-lg border border-white/10"
                  />
                  <div>
                    <p className="text-xs text-amber-200/80">Chapter reward</p>
                    <p className="font-black text-amber-200">{cardOf(finale.card)!.name}</p>
                    <p className="text-xs text-zinc-400">{finale.shards ? `You already own the most copies, so it was paid as ${finale.shards} shards.` : 'Added to your collection.'}</p>
                  </div>
                </div>
              )}
              <button onClick={() => setFinale(null)} className={`${btnPrimary} w-full`}>
                Back to the map
              </button>
            </>
          )}
        </Overlay>
      )}
    </div>
  );
}
