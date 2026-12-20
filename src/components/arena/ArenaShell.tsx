'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Info, Layers, ScrollText, Settings, X } from 'lucide-react';
import { SettingsModal } from '@/components/SettingsModal';
import { useMusic } from '@/lib/music';
import { ArenaBackground, useArenaElement } from '@/components/arena/ArenaBackground';
import { Card, effectTag } from '@/components/Card';
import { ELEMENT_BEATS } from '@/lib/BattleEngine';
import type { BoardCard, CardData, ElementType } from '@/types/game';

const ELEMENT_TEXT: Record<ElementType, string> = {
  FIRE: 'text-rose-300',
  WATER: 'text-cyan-300',
  EARTH: 'text-emerald-300',
  WIND: 'text-teal-200',
  LIGHT: 'text-amber-200',
  DARK: 'text-purple-300',
};
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** Which element beats this one. */
const BEATEN_BY = Object.fromEntries(
  (Object.keys(ELEMENT_BEATS) as ElementType[]).map((e) => [ELEMENT_BEATS[e], e])
) as Record<ElementType, ElementType>;

/** Readable card details: name, numbers, the full effect text and the element matchup. */
export function CardInspector({
  card,
  className = '',
  compact = false,
}: {
  card: CardData | BoardCard | null;
  className?: string;
  /** The short form for the strip on phones: two lines of effect text at most. */
  compact?: boolean;
}) {
  if (!card) {
    return (
      <p className={`text-xs text-zinc-500 text-center ${compact ? 'h-full grid place-items-center' : ''} ${className}`}>
        Tap a card to read its effect.
      </p>
    );
  }
  const atk = 'currentAtk' in card ? card.currentAtk : card.atk;
  if (compact) {
    return (
      <div className={`text-left h-full flex flex-col justify-center ${className}`}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-black text-[13px] leading-tight truncate">{card.name}</span>
          <span className="font-mono font-black text-sm text-white shrink-0">{atk}</span>
        </div>
        <div className="flex items-center gap-x-2 text-[11px] font-bold whitespace-nowrap overflow-hidden">
          <span className={ELEMENT_TEXT[card.element]}>{cap(card.element)}</span>
          {card.effect.type !== 'NONE' && <span className="text-cyan-200">{effectTag(card)}</span>}
          <span className="text-zinc-500 font-semibold">
            Beats {cap(ELEMENT_BEATS[card.element])} · Weak to {cap(BEATEN_BY[card.element])}
          </span>
        </div>
        <p className="text-[11px] text-zinc-300 leading-snug line-clamp-2">{card.effect.description}</p>
      </div>
    );
  }
  return (
    <div className={`text-left ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-black text-sm leading-tight break-words">{card.name}</span>
        <span className="font-mono font-black text-base text-white shrink-0">{atk}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold">
        <span className={ELEMENT_TEXT[card.element]}>{cap(card.element)}</span>
        <span className="text-zinc-500">{cap(card.rarity)}</span>
        {card.effect.type !== 'NONE' && <span className="text-cyan-200">{effectTag(card)}</span>}
      </div>
      <p className="mt-1 text-xs text-zinc-300 leading-snug">{card.effect.description}</p>
      <p className="mt-1 text-[11px] text-zinc-500">
        Beats <span className={ELEMENT_TEXT[ELEMENT_BEATS[card.element]]}>{cap(ELEMENT_BEATS[card.element])}</span>
        {' · '}Weak to <span className={ELEMENT_TEXT[BEATEN_BY[card.element]]}>{cap(BEATEN_BY[card.element])}</span>
      </p>
    </div>
  );
}

function LogList({ history, logRef }: { history: string[]; logRef?: React.RefObject<HTMLUListElement | null> }) {
  return (
    <ul ref={logRef} className="flex-1 overflow-y-auto space-y-1.5 text-xs text-zinc-300">
      {history.length === 0 && <li className="text-zinc-600">Nothing yet.</li>}
      {history.map((h, i) => (
        <li key={i} className="banner-in border-l-2 border-amber-300/50 pl-2">
          {h}
        </li>
      ))}
    </ul>
  );
}

export interface ArenaShellProps {
  backLabel: string;
  onBack: () => void;
  backDisabled?: boolean;
  backTitle?: string;
  /** Centre of the header: both life bars and the round counter (everything except phones held upright). */
  lpBars: React.ReactNode;
  /** Phones held upright: the round (in the header) and one life bar above and one below the lanes. */
  roundPill?: React.ReactNode;
  foeBar?: React.ReactNode;
  myBar?: React.ReactNode;
  /** Extra header buttons (right side). */
  headerRight?: React.ReactNode;
  foeLanes: React.ReactNode;
  myLanes: React.ReactNode;
  /** Text in the status pill between the lanes. */
  banner: React.ReactNode;
  bannerKey: string;
  inspected: CardData | BoardCard | null;
  history: string[];
  deckCount: number;
  hand: React.ReactNode;
  /** How many cards are in hand: the hand only overlaps on a phone when they do not fit. */
  handCount?: number;
  actions: React.ReactNode;
  /** Hit effects: give the ref of `useImpactFx` and render its `layer` here. */
  shakeEl?: (el: HTMLDivElement | null) => void;
  fxLayer?: React.ReactNode;
  /** Long banner text (the guided match tips): the banner gets three lines on phones held upright. */
  tallBanner?: boolean;
  /** Slows the card animations down for the final blow. */
  slowmo?: boolean;
  /** Which element's scene to show behind the arena. Random when left out. */
  arenaElement?: ElementType;
  children?: React.ReactNode;
}

/**
 * Shared layout of the battle screens.
 *  - Desktop: lanes, a side panel (card details and round log) and the hand underneath.
 *  - Phone, portrait: lanes use the full width, a details strip sits above the hand and the log opens as a sheet.
 *  - Phone, landscape: details and log on the left, lanes in the middle, hand and buttons on the right.
 */
export function ArenaShell({ shakeEl, ...p }: ArenaShellProps) {
  const [logOpen, setLogOpen] = useState(false);
  const arenaEl = useArenaElement(p.arenaElement);
  useMusic(arenaEl ? (arenaEl.toLowerCase() as 'fire') : null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const logRef = useRef<HTMLUListElement>(null);
  const sheetRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
    sheetRef.current?.scrollTo({ top: sheetRef.current.scrollHeight });
  }, [p.history, logOpen]);

  return (
    <main style={{ ['--banner-h' as string]: p.tallBanner ? '3.4rem' : '1.9rem' }} className="h-dvh w-screen overflow-hidden bg-[#06070d] text-zinc-100 flex flex-col select-none relative touch-manipulation pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <ArenaBackground element={arenaEl} />
        <div className="absolute -top-40 left-1/4 w-[32rem] h-[32rem] bg-violet-600/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 w-[32rem] h-[32rem] bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.5))]" />
      </div>

      <header className="relative z-10 flex flex-wrap sm:flex-nowrap phone:flex-nowrap items-center gap-x-3 phone:gap-x-2 gap-y-2 px-3 md:px-5 py-2.5 phone:pt-[max(0.5rem,env(safe-area-inset-top))] phone:pb-2 short:py-1 short:flex-nowrap border-b border-white/10 bg-black/30 backdrop-blur-md">
        <button
          onClick={p.onBack}
          disabled={p.backDisabled}
          title={p.backTitle}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 transition cursor-pointer disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{p.backLabel}</span>
        </button>
        <div className="hidden phone:flex flex-1 justify-center">{p.roundPill}</div>
        <div className="phone:hidden order-last sm:order-none short:order-none basis-full sm:basis-0 short:basis-0 sm:flex-1 short:flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-8 max-w-4xl mx-auto">
          {p.lpBars}
        </div>
        <div className="flex items-center gap-2 phone:gap-1.5 ml-auto sm:ml-0 phone:ml-0">
          {p.headerRight}
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={() => setLogOpen(true)}
            className="lg:hidden short:hidden flex items-center gap-1.5 px-3 phone:px-2.5 py-1.5 phone:py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold transition cursor-pointer"
            aria-label="Open the round log"
          >
            <ScrollText className="w-4 h-4 text-amber-300" />
            <span className="phone:hidden">Log</span>
            {p.history.length > 0 && <span className="phone:text-[10px] phone:font-black phone:tabular-nums">{p.history.length}</span>}
          </button>
        </div>
      </header>

      <div ref={shakeEl} className={`relative z-10 flex-1 min-h-0 flex flex-col short:flex-row ${p.slowmo ? 'fx-slowmo' : ''}`}>
        <div className="flex-1 min-h-0 min-w-0 flex short:flex-row-reverse">
          <section className="flex-1 min-w-0 flex flex-col items-center justify-evenly py-2 phone:py-1 short:py-1">
            {p.foeBar && <div className="hidden phone:block w-full px-4 h-[1.9rem] shrink-0">{p.foeBar}</div>}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-6">{p.foeLanes}</div>
            <div className="w-full max-w-3xl px-3 flex items-center gap-3 phone:h-[var(--banner-h)] phone:shrink-0">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/20" />
              <div
                key={p.bannerKey}
                className="banner-in flex items-center gap-2 bg-black/60 border border-white/10 rounded-2xl sm:rounded-full px-3 sm:px-4 py-1.5 phone:py-1 text-xs phone:text-[11px] md:text-sm text-zinc-200 max-w-[92%] phone:max-w-full"
              >
                <Info className="w-4 h-4 text-amber-300 shrink-0" />
                <span className={`line-clamp-2 ${p.tallBanner ? 'phone:line-clamp-3' : 'phone:line-clamp-1'} sm:truncate text-center sm:text-left`}>{p.banner}</span>
              </div>
              <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/20" />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-6">{p.myLanes}</div>
            {p.myBar && <div className="hidden phone:block w-full px-4 h-[1.9rem] shrink-0">{p.myBar}</div>}
          </section>

          {/* Side panel: card details and the log. Desktop and phones held sideways. */}
          <aside className="hidden lg:flex short:flex w-72 xl:w-80 short:w-[var(--panel-w)] shrink-0 flex-col gap-3 short:gap-2 p-3 short:p-2 border-l short:border-l-0 short:border-r border-white/10 bg-black/25 backdrop-blur-md min-h-0">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 short:p-2 flex flex-col items-center gap-2">
              {p.inspected && <Card card={p.inspected} size="md" className="hidden lg:flex short:!hidden" />}
              <CardInspector card={p.inspected} className="w-full" />
            </div>
            <div className="flex-1 min-h-0 rounded-2xl border border-white/10 bg-white/[0.03] p-3 short:p-2 flex flex-col">
              <h3 className="text-[11px] font-bold tracking-widest text-zinc-400 mb-2">ROUND LOG</h3>
              <LogList history={p.history} logRef={logRef} />
            </div>
          </aside>
        </div>

        {/* Details strip for phones held upright */}
        <div className="lg:hidden short:hidden mx-3 mb-1 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 min-h-[4.6rem] phone:h-[4.8rem] phone:min-h-0 phone:overflow-hidden phone:shrink-0">
          <CardInspector card={p.inspected} compact />
        </div>

        <footer className="relative z-10 border-t short:border-t-0 short:border-l border-white/10 bg-black/40 backdrop-blur-md px-3 md:px-5 py-2.5 phone:py-1.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] phone:pb-[max(0.375rem,env(safe-area-inset-bottom))] short:px-2 short:py-2 short:w-[var(--panel-w)] short:shrink-0 short:overflow-y-auto flex flex-wrap sm:flex-nowrap short:flex-col short:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 sm:w-24 short:w-auto phone:order-1">
            <Layers className="w-4 h-4" />
            Deck {p.deckCount}
          </div>
          <div style={{ ['--hand-n' as string]: Math.max(1, p.handCount ?? 5) }} className="hand-row order-first sm:order-none short:order-none w-full sm:w-auto flex items-end justify-center -space-x-3 sm:space-x-2 md:space-x-3 phone:space-x-0 phone:gap-[var(--hand-gap)] short:space-x-0 short:flex-wrap short:gap-1.5 sm:min-h-[5.9rem] phone:min-h-[var(--hand-h)] short:min-h-0">
            {p.hand}
          </div>
          <div className="flex items-center gap-2 w-auto sm:w-64 short:w-full justify-end short:justify-center ml-auto short:ml-0 short:flex-col short:[&>*]:w-full short:[&>*]:justify-center phone:order-2 phone:[&>button]:min-h-10">
            {p.actions}
          </div>
        </footer>
      </div>

      {logOpen && (
        <div className="lg:hidden short:hidden fixed inset-0 z-40 flex items-end bg-black/60" onClick={() => setLogOpen(false)}>
          <div
            className="w-full max-h-[60dvh] flex flex-col rounded-t-2xl border-t border-white/15 bg-zinc-900 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-black tracking-widest text-zinc-300">ROUND LOG</h3>
              <button
                onClick={() => setLogOpen(false)}
                className="p-2 -m-2 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Close the log"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <LogList history={p.history} logRef={sheetRef} />
          </div>
        </div>
      )}

      {p.fxLayer}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {p.children}
    </main>
  );
}
