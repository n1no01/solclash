'use client';

import { sfx } from '@/lib/sound';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BoardCard, CardData } from '@/types/game';
import { BattleStep, toBoardCard } from '@/lib/BattleEngine';
import { Card } from '@/components/Card';
import { PVP_MAX_ROUNDS, PVP_START_LP, type PvpClientState } from '@/types/pvp';
import { ArrowLeft, FastForward, Heart, Info, Layers, ShieldCheck, Swords } from 'lucide-react';

type Phase = 'planning' | 'submitting' | 'reveal' | 'resolving' | 'done';
type Board = (BoardCard | null)[];
const EMPTY: Board = [null, null, null];

interface PlayResponse {
  steps: BattleStep[];
  defenderBoard: Board;
  match: PvpClientState;
}

const short = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`;

export function PvpArena({
  initial,
  walletAddress,
  onExit,
}: {
  initial: PvpClientState;
  walletAddress: string;
  onExit: () => void;
}) {
  const [round, setRound] = useState(initial.round);
  const [myLp, setMyLp] = useState(initial.attackerLp);
  const [foeLp, setFoeLp] = useState(initial.defenderLp);
  const [hand, setHand] = useState<CardData[]>(initial.hand);
  const [deckCount, setDeckCount] = useState(initial.deckCount);
  const [myBoard, setMyBoard] = useState<Board>(EMPTY);
  const [foeBoard, setFoeBoard] = useState<Board>(EMPTY);
  const [selected, setSelected] = useState<number | null>(null);
  const [inspected, setInspected] = useState<CardData | BoardCard | null>(null);
  const [phase, setPhase] = useState<Phase>('planning');
  const [error, setError] = useState<string | null>(null);
  const [final, setFinal] = useState<PvpClientState | null>(null);

  const [steps, setSteps] = useState<BattleStep[]>([]);
  const [stepIdx, setStepIdx] = useState(-1);
  const [fast, setFast] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [floaters, setFloaters] = useState<Array<{ id: number; side: 'me' | 'foe'; value: number }>>([]);
  const pending = useRef<PvpClientState | null>(null);
  const floaterId = useRef(0);
  const logRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [history]);

  /* ---------- planning ---------- */

  const placeCard = (handIdx: number, slot: number) => {
    sfx('place');
    const card = hand[handIdx];
    const existing = myBoard[slot];
    const nextBoard = [...myBoard];
    const nextHand = [...hand];
    if (existing) nextHand[handIdx] = existing;
    else nextHand.splice(handIdx, 1);
    nextBoard[slot] = toBoardCard(card);
    setMyBoard(nextBoard);
    setHand(nextHand);
    setSelected(null);
  };

  const onSlot = (slot: number) => {
    if (phase !== 'planning') return;
    const existing = myBoard[slot];
    if (selected !== null) placeCard(selected, slot);
    else if (existing) {
      const nextBoard = [...myBoard];
      nextBoard[slot] = null;
      setMyBoard(nextBoard);
      setHand([...hand, existing]);
    }
  };

  const onHand = (idx: number) => {
    if (phase !== 'planning') return;
    setInspected(hand[idx]);
    setSelected(selected === idx ? null : idx);
  };

  const autoPlace = (idx: number) => {
    const free = myBoard.findIndex((c) => !c);
    if (free >= 0) placeCard(idx, free);
  };

  /* ---------- battle ---------- */

  const submit = async () => {
    if (phase !== 'planning') return;
    setError(null);
    setPhase('submitting');
    setSelected(null);
    try {
      const res = await fetch('/api/pvp/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: initial.matchId,
          slots: myBoard.map((c) => c?.id ?? null),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not play the round.');
      const r = data as PlayResponse;
      pending.current = r.match;
      setFoeBoard(r.defenderBoard);
      setSteps(r.steps);
      setStepIdx(-1);
      setHistory([]);
      setPhase('reveal');
      sfx('deploy');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not play the round.');
      setPhase('planning');
    }
  };

  const addFloater = (side: 'me' | 'foe', value: number) => {
    const id = ++floaterId.current;
    setFloaters((f) => [...f, { id, side, value }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1400);
  };

  const finishRound = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    setMyLp(p.attackerLp);
    setFoeLp(p.defenderLp);
    setPhase('done');
    if (p.status === 'finished') {
      setFinal(p);
      sfx(p.result === 'win' ? 'win' : p.result === 'loss' ? 'lose' : 'draw');
    }
  }, []);

  useEffect(() => {
    if (phase !== 'reveal' && phase !== 'resolving') return;
    const k = fast ? 0.45 : 1;
    if (phase === 'reveal') {
      const t = setTimeout(() => {
        setPhase('resolving');
        setStepIdx(0);
      }, 1500 * k);
      return () => clearTimeout(t);
    }
    if (stepIdx >= steps.length) {
      const t = setTimeout(finishRound, 700 * k);
      return () => clearTimeout(t);
    }
    const step = steps[stepIdx];
    const t0 = setTimeout(() => {
      if (step.playerLpDelta < 0) sfx('hurt');
      else if (step.aiLpDelta < 0) sfx('hit');
      else if (step.playerLpDelta > 0 || step.aiLpDelta > 0) sfx('heal');
      else sfx('clash');
      setMyBoard(step.playerBoard);
      setFoeBoard(step.aiBoard);
      if (step.playerLpDelta !== 0) {
        setMyLp((v) => Math.max(0, v + step.playerLpDelta));
        addFloater('me', step.playerLpDelta);
      }
      if (step.aiLpDelta !== 0) {
        setFoeLp((v) => Math.max(0, v + step.aiLpDelta));
        addFloater('foe', step.aiLpDelta);
      }
      setHistory((h) => [...h, `Lane ${step.col + 1}: ${step.text}`]);
    }, 450 * k);
    const t1 = setTimeout(() => setStepIdx((i) => i + 1), 1900 * k);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
    };
  }, [phase, stepIdx, steps, fast, finishRound]);

  const skip = () => {
    if (phase !== 'reveal' && phase !== 'resolving') return;
    const last = steps[steps.length - 1];
    if (last) {
      setMyBoard(last.playerBoard);
      setFoeBoard(last.aiBoard);
    }
    setHistory(steps.map((s) => `Lane ${s.col + 1}: ${s.text}`));
    setStepIdx(steps.length + 1);
    finishRound();
  };

  const nextRound = async () => {
    // `pending` was consumed in finishRound, so the next hand comes from the server again.
    try {
      const res = await fetch('/api/pvp/match', { cache: 'no-store' });
      const data = await res.json();
      const m = data.match as PvpClientState | null;
      if (!m) throw new Error('The match is no longer active.');
      setHand(m.hand);
      setDeckCount(m.deckCount);
      setRound(m.round);
      setMyLp(m.attackerLp);
      setFoeLp(m.defenderLp);
      setMyBoard(EMPTY);
      setFoeBoard(EMPTY);
      setSteps([]);
      setStepIdx(-1);
      setPhase('planning');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the next round.');
    }
  };

  /* ---------- view ---------- */

  const currentStep = phase === 'resolving' && stepIdx >= 0 ? steps[stepIdx] : null;
  const activeCol = currentStep ? currentStep.col : null;
  const stepApplied = currentStep ? history.length > stepIdx : false;
  const lastText = history[history.length - 1];
  const busy = phase === 'reveal' || phase === 'resolving';
  const placed = myBoard.filter(Boolean).length;

  const animFor = (side: 'me' | 'foe', card: BoardCard | null, col: number) => {
    if (!card) return null;
    if (phase === 'reveal' && side === 'foe') return 'deploy' as const;
    if (card.isDestroyed) return 'destroyed' as const;
    if (currentStep && stepApplied && currentStep.col === col) {
      const victim =
        (currentStep.kind === 'clash' || currentStep.kind === 'shield') &&
        ((side === 'me' && currentStep.playerLpDelta < 0) || (side === 'foe' && currentStep.aiLpDelta < 0));
      return victim ? ('hit' as const) : ('active' as const);
    }
    return null;
  };

  let hint = 'Pick a card, then tap a lane. Double-tap a card to auto-place it.';
  if (phase === 'submitting') hint = 'Sending your move…';
  else if (phase === 'reveal') hint = 'The defender deploys their cards…';
  else if (phase === 'resolving') hint = lastText ?? 'Lanes resolve one by one, left to right.';
  else if (phase === 'done') hint = lastText ? `Round over. Last event: ${lastText}` : 'Round over.';
  else if (selected !== null) hint = 'Now tap a lane to place the card.';
  else if (placed === 3) hint = 'All lanes filled. Hit BATTLE!';

  const lpBar = (label: string, lp: number, side: 'me' | 'foe') => {
    const pct = Math.max(0, (lp / PVP_START_LP) * 100);
    const foe = side === 'foe';
    return (
      <div className="relative flex items-center gap-3 min-w-0">
        <Heart className={`hidden sm:block w-5 h-5 shrink-0 ${foe ? 'text-rose-500 fill-rose-500' : 'text-emerald-400 fill-emerald-400'}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between text-[11px] font-bold tracking-wider text-zinc-400">
            <span className="truncate">{label}</span>
            <span className={`font-mono text-base font-black tabular-nums ${foe ? 'text-rose-300' : 'text-emerald-300'}`}>{lp}</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${foe ? 'bg-gradient-to-r from-rose-600 to-orange-400' : 'bg-gradient-to-r from-emerald-500 to-teal-300'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {floaters
          .filter((f) => f.side === side)
          .map((f) => (
            <span
              key={f.id}
              className={`float-num absolute right-2 -top-1 font-black text-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${f.value < 0 ? 'text-red-400' : 'text-emerald-300'}`}
            >
              {f.value > 0 ? '+' : ''}
              {f.value}
            </span>
          ))}
      </div>
    );
  };

  const lane = (side: 'me' | 'foe', idx: number) => {
    const card = (side === 'me' ? myBoard : foeBoard)[idx];
    const isActive = activeCol === idx;
    const interactive = side === 'me' && phase === 'planning';
    const lunge =
      isActive && stepApplied && card && !card.isDestroyed && currentStep?.kind !== 'effect'
        ? side === 'me'
          ? 'lunge-up'
          : 'lunge-down'
        : '';
    return (
      <div
        onClick={interactive ? () => onSlot(idx) : undefined}
        className={`relative rounded-2xl border-2 border-dashed flex items-center justify-center transition-colors duration-300
          ${side === 'foe' ? 'border-rose-400/20 bg-rose-500/[0.04]' : selected !== null && interactive ? 'border-amber-300/80 bg-amber-300/10 cursor-pointer pulse-ring' : 'border-white/15 bg-white/[0.03]'}
          ${isActive ? '!border-amber-300/70 !bg-amber-300/10' : ''}
          ${interactive && card ? 'cursor-pointer' : ''}`}
        style={{ width: 'clamp(4.4rem, min(19vh, 27vw), 10.6rem)', aspectRatio: '10.6 / 14.2' }}
      >
        {card ? (
          <div className={lunge}>
            <Card
              card={card}
              size="board"
              faceDown={side === 'foe' && (phase === 'planning' || phase === 'submitting')}
              anim={animFor(side, card, idx)}
              onHover={(c) => c && setInspected(c)}
            />
          </div>
        ) : (
          <span className={`text-[10px] font-bold tracking-[0.2em] uppercase ${side === 'foe' ? 'text-rose-300/25' : 'text-zinc-500'}`}>
            {side === 'foe' ? 'Enemy' : 'Lane'} {idx + 1}
          </span>
        )}
      </div>
    );
  };

  const resultTitle =
    final?.result === 'win' ? 'VICTORY!' : final?.result === 'loss' ? 'DEFEAT' : 'DRAW';

  return (
    <main className="h-dvh w-screen overflow-hidden bg-[#06070d] text-zinc-100 flex flex-col select-none relative">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-[32rem] h-[32rem] bg-violet-600/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 w-[32rem] h-[32rem] bg-emerald-500/10 rounded-full blur-3xl" />
      </div>

      <header className="relative z-10 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 px-3 md:px-5 py-2.5 border-b border-white/10 bg-black/30 backdrop-blur-md">
        <button
          onClick={onExit}
          disabled={busy || phase === 'submitting'}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 transition cursor-pointer disabled:opacity-40"
          title="Leave. The match stays open and you can resume it from the PvP lobby."
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">PvP lobby</span>
        </button>
        <div className="order-last sm:order-none basis-full sm:basis-0 sm:flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-8 max-w-4xl mx-auto">
          {lpBar(`${initial.defender.name} · ${initial.defender.rating}`, foeLp, 'foe')}
          <div className="text-center leading-tight">
            <div className="text-[10px] font-bold tracking-[0.25em] text-zinc-500">ROUND</div>
            <div className="font-black text-lg text-amber-300">
              {round}
              <span className="text-zinc-600 text-sm">/{PVP_MAX_ROUNDS}</span>
            </div>
          </div>
          {lpBar(`YOU · ${initial.meName || short(walletAddress)}`, myLp, 'me')}
        </div>
        <div className="hidden md:block text-[11px] text-zinc-500 w-28 text-right truncate">{initial.defender.deckName}</div>
      </header>

      <div className="relative z-10 flex-1 min-h-0 flex">
        <section className="flex-1 min-w-0 flex flex-col items-center justify-evenly py-2">
          <div className="grid grid-cols-3 gap-3 md:gap-6">
            {[0, 1, 2].map((i) => (
              <React.Fragment key={i}>{lane('foe', i)}</React.Fragment>
            ))}
          </div>
          <div className="w-full max-w-3xl px-3 flex items-center gap-3">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/20" />
            <div
              key={`${phase}-${stepIdx}-${history.length}`}
              className="banner-in flex items-center gap-2 bg-black/60 border border-white/10 rounded-2xl sm:rounded-full px-3 sm:px-4 py-1.5 text-xs md:text-sm text-zinc-200 max-w-[80%]"
            >
              <Info className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="line-clamp-2 sm:truncate text-center sm:text-left">{error ?? hint}</span>
            </div>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/20" />
          </div>
          <div className="grid grid-cols-3 gap-3 md:gap-6">
            {[0, 1, 2].map((i) => (
              <React.Fragment key={i}>{lane('me', i)}</React.Fragment>
            ))}
          </div>
        </section>

        <aside className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col gap-3 p-3 border-l border-white/10 bg-black/25 backdrop-blur-md min-h-0">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 flex flex-col items-center gap-2">
            {inspected ? (
              <>
                <Card card={inspected} size="md" />
                <p className="text-xs text-zinc-300 leading-relaxed text-center">{inspected.effect.description}</p>
              </>
            ) : (
              <p className="text-xs text-zinc-500 py-8 text-center">Hover over a card to read its effect.</p>
            )}
          </div>
          <div className="flex-1 min-h-0 rounded-2xl border border-white/10 bg-white/[0.03] p-3 flex flex-col">
            <h3 className="text-[11px] font-bold tracking-widest text-zinc-400 mb-2">ROUND LOG</h3>
            <ul ref={logRef} className="flex-1 overflow-y-auto space-y-1.5 text-xs text-zinc-300">
              {history.length === 0 && <li className="text-zinc-600">Nothing yet.</li>}
              {history.map((h, i) => (
                <li key={i} className="banner-in border-l-2 border-amber-300/50 pl-2">
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-black/40 backdrop-blur-md px-3 md:px-5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400 sm:w-24">
          <Layers className="w-4 h-4" />
          Deck {deckCount}
        </div>
        <div className="order-first sm:order-none w-full sm:w-auto flex items-end justify-center gap-1.5 sm:gap-2 md:gap-3 sm:min-h-[5.9rem]">
          {hand.map((card, idx) => (
            <div key={`${card.id}-${idx}`} onDoubleClick={() => phase === 'planning' && autoPlace(idx)}>
              <Card
                card={card}
                size="hand"
                isSelected={selected === idx}
                onHover={(c) => c && setInspected(c)}
                onClick={() => onHand(idx)}
                className={phase !== 'planning' ? 'opacity-50' : ''}
              />
            </div>
          ))}
          {hand.length === 0 && <span className="text-xs text-zinc-500 pb-6">Hand empty. All cards are in play.</span>}
        </div>
        <div className="flex items-center gap-2 w-auto sm:w-64 justify-end ml-auto">
          {busy ? (
            <>
              <button
                onClick={() => setFast((f) => !f)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${fast ? 'bg-amber-300/20 border-amber-300/50 text-amber-200' : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'}`}
              >
                {fast ? 'Fast' : 'Normal'}
              </button>
              <button
                onClick={skip}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/15 transition cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                Skip
              </button>
            </>
          ) : phase === 'done' && !final ? (
            <button
              onClick={nextRound}
              className="bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:brightness-110 text-zinc-950 font-black px-6 py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              Next round
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={phase !== 'planning' || (placed === 0 && hand.length > 0)}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:brightness-110 disabled:opacity-40 text-zinc-950 font-black px-6 py-2.5 rounded-xl text-sm transition cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.3)]"
            >
              <Swords className="w-4 h-4" />
              BATTLE{placed > 0 ? ` (${placed}/3)` : ''}
            </button>
          )}
        </div>
      </footer>

      {final && phase === 'done' && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-white/15 p-8 rounded-3xl text-center max-w-md w-full space-y-4 shadow-2xl banner-in">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-amber-300">{resultTitle}</h2>
            <p className="text-zinc-400 text-sm">
              Final: You <span className="text-emerald-400 font-bold">{final.attackerLp} LP</span> · Defender{' '}
              <span className="text-rose-400 font-bold">{final.defenderLp} LP</span>
            </p>
            <p className="text-sm">
              Rating{' '}
              <span className={`font-black ${(final.ratingDelta ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {(final.ratingDelta ?? 0) >= 0 ? '+' : ''}
                {final.ratingDelta ?? 0}
              </span>
              {final.newRating !== undefined && <span className="text-zinc-400"> → {final.newRating}</span>}
            </p>
            {final.freePackEarned && (
              <p className="text-sm font-bold text-amber-200 bg-amber-300/10 border border-amber-300/30 rounded-xl px-4 py-2">
                You earned a free pack! Open it from the home page.
              </p>
            )}
            <button
              onClick={onExit}
              className="w-full bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-zinc-950 font-black py-3 rounded-xl transition cursor-pointer"
            >
              Back to PvP lobby
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
