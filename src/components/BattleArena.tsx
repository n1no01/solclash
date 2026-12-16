'use client';

import { sfx } from '@/lib/sound';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { buildStarterDeck, CARDS_DATABASE } from '@/data/cards';
import { BoardCard, CardData } from '@/types/game';
import { BattleStep, resolveBattleRound, toBoardCard } from '@/lib/BattleEngine';
import { Card } from '@/components/Card';
import {
  Swords,
  RotateCcw,
  BookOpen,
  X,
  Heart,
  ArrowLeft,
  ShieldCheck,
  FastForward,
  Layers,
  Info,
} from 'lucide-react';

const MAX_LP = 8000;
const MAX_ROUNDS = 6;
const HAND_SIZE = 5;

type Phase = 'planning' | 'reveal' | 'resolving' | 'done';
type Board = (BoardCard | null)[];

interface BattleArenaProps {
  walletAddress: string | null;
  activeDeckCards?: CardData[];
  activeDeckName?: string;
  onDisconnectOrExit: () => void;
}

function shuffleCards(cards: CardData[]): CardData[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const EMPTY: Board = [null, null, null];

export const BattleArena: React.FC<BattleArenaProps> = ({
  walletAddress,
  activeDeckCards,
  activeDeckName,
  onDisconnectOrExit,
}) => {
  const [playerLp, setPlayerLp] = useState(MAX_LP);
  const [aiLp, setAiLp] = useState(MAX_LP);
  const [round, setRound] = useState(1);

  const [playerDeck, setPlayerDeck] = useState<CardData[]>([]);
  const [aiDeck, setAiDeck] = useState<CardData[]>([]);
  const [playerHand, setPlayerHand] = useState<CardData[]>([]);

  const [playerBoard, setPlayerBoard] = useState<Board>(EMPTY);
  const [aiBoard, setAiBoard] = useState<Board>(EMPTY);

  const [selectedHandIdx, setSelectedHandIdx] = useState<number | null>(null);
  const [inspected, setInspected] = useState<CardData | BoardCard | null>(null);

  const [showCatalog, setShowCatalog] = useState(false);
  const [selectedCatalogCard, setSelectedCatalogCard] = useState<CardData>(CARDS_DATABASE[0]);

  const [phase, setPhase] = useState<Phase>('planning');
  const [gameOver, setGameOver] = useState<string | null>(null);

  // Playback state
  const [steps, setSteps] = useState<BattleStep[]>([]);
  const [stepIdx, setStepIdx] = useState(-1); // -1 = before the first step
  const [fast, setFast] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [floaters, setFloaters] = useState<
    Array<{ id: number; side: 'player' | 'ai'; value: number }>
  >([]);
  const pendingRef = useRef<{ pLp: number; aLp: number; rnd: number } | null>(null);
  const floaterId = useRef(0);
  const logRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [history]);

  const startNewGame = useCallback(() => {
    const pDeck =
      activeDeckCards && activeDeckCards.length === 20
        ? shuffleCards(activeDeckCards)
        : buildStarterDeck();
    setPlayerHand(pDeck.slice(0, HAND_SIZE));
    setPlayerDeck(pDeck.slice(HAND_SIZE));
    setAiDeck(buildStarterDeck());
    setPlayerBoard(EMPTY);
    setAiBoard(EMPTY);
    setPlayerLp(MAX_LP);
    setAiLp(MAX_LP);
    setRound(1);
    setGameOver(null);
    setPhase('planning');
    setSteps([]);
    setStepIdx(-1);
    setHistory([]);
    setFloaters([]);
    setSelectedHandIdx(null);
    setInspected(null);
  }, [activeDeckCards]);

  useEffect(() => {
    const t = setTimeout(startNewGame, 0);
    return () => clearTimeout(t);
  }, [startNewGame]);

  /* ---------------- Planning ---------------- */

  const placeCard = (handIdx: number, slot: number) => {
    sfx('place');
    const cardToPlace = playerHand[handIdx];
    const existing = playerBoard[slot];
    const nextBoard = [...playerBoard];
    const nextHand = [...playerHand];
    if (existing) nextHand[handIdx] = existing;
    else nextHand.splice(handIdx, 1);
    nextBoard[slot] = toBoardCard(cardToPlace);
    setPlayerBoard(nextBoard);
    setPlayerHand(nextHand);
    setSelectedHandIdx(null);
  };

  const handleSlotClick = (slot: number) => {
    if (phase !== 'planning' || gameOver) return;
    const existing = playerBoard[slot];
    if (selectedHandIdx !== null) {
      placeCard(selectedHandIdx, slot);
    } else if (existing) {
      const nextBoard = [...playerBoard];
      nextBoard[slot] = null;
      setPlayerBoard(nextBoard);
      setPlayerHand([...playerHand, existing]);
    }
  };

  const handleHandClick = (idx: number) => {
    if (phase !== 'planning') return;
    setInspected(playerHand[idx]);
    // Quick play: with no card selected, a click goes straight to the first free lane.
    if (selectedHandIdx === idx) {
      setSelectedHandIdx(null);
      return;
    }
    setSelectedHandIdx(idx);
  };

  const autoPlace = (idx: number) => {
    const free = playerBoard.findIndex((c) => !c);
    if (free >= 0) placeCard(idx, free);
  };

  /* ---------------- Battle ---------------- */

  const handleBattle = () => {
    if (phase !== 'planning' || gameOver) return;

    const nextAi: Board = [null, null, null];
    const slots = [0, 1, 2].sort(() => Math.random() - 0.5);
    const aiCount = Math.min(3, aiDeck.length);
    for (let i = 0; i < aiCount; i++) nextAi[slots[i]] = toBoardCard(aiDeck[i]);
    setAiDeck(aiDeck.slice(aiCount));

    const result = resolveBattleRound(playerBoard, nextAi);
    pendingRef.current = {
      pLp: Math.max(0, playerLp + result.playerLpDelta),
      aLp: Math.max(0, aiLp + result.aiLpDelta),
      rnd: round,
    };

    setSelectedHandIdx(null);
    setAiBoard(nextAi);
    setSteps(result.steps);
    setStepIdx(-1);
    setHistory([]);
    setPhase('reveal');
    sfx('deploy');
  };

  const addFloater = (side: 'player' | 'ai', value: number) => {
    const id = ++floaterId.current;
    setFloaters((f) => [...f, { id, side, value }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1400);
  };

  const finishRound = useCallback(() => {
    const p = pendingRef.current;
    if (!p) return;
    pendingRef.current = null;
    setPlayerLp(p.pLp);
    setAiLp(p.aLp);
    setPhase('done');

    if (p.pLp <= 0 && p.aLp <= 0) setGameOver('DRAW! Both duelists hit 0 LP.');
    else if (p.aLp <= 0) setGameOver('VICTORY! You claimed the arena!');
    else if (p.pLp <= 0) setGameOver('DEFEAT! Your Life Points reached 0.');
    else if (p.rnd >= MAX_ROUNDS) setGameOver(p.pLp >= p.aLp ? 'VICTORY ON LP!' : 'DEFEAT ON LP!');
    if (p.pLp <= 0 && p.aLp <= 0) sfx('draw');
    else if (p.aLp <= 0 || (p.pLp > 0 && p.rnd >= MAX_ROUNDS && p.pLp >= p.aLp)) sfx('win');
    else if (p.pLp <= 0 || p.rnd >= MAX_ROUNDS) sfx('lose');
  }, []);

  // Timeline driver: reveal -> each step -> end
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

    // resolving
    if (stepIdx >= steps.length) {
      const t = setTimeout(finishRound, 700 * k);
      return () => clearTimeout(t);
    }
    const step = steps[stepIdx];
    const t0 = setTimeout(() => {
      // apply the snapshot + LP change of this step
      if (step.playerLpDelta < 0) sfx('hurt');
      else if (step.aiLpDelta < 0) sfx('hit');
      else if (step.playerLpDelta > 0 || step.aiLpDelta > 0) sfx('heal');
      else sfx('clash');
      setPlayerBoard(step.playerBoard);
      setAiBoard(step.aiBoard);
      if (step.playerLpDelta !== 0) {
        setPlayerLp((v) => Math.max(0, v + step.playerLpDelta));
        addFloater('player', step.playerLpDelta);
      }
      if (step.aiLpDelta !== 0) {
        setAiLp((v) => Math.max(0, v + step.aiLpDelta));
        addFloater('ai', step.aiLpDelta);
      }
      setHistory((h) => [...h, `Lane ${step.col + 1}: ${step.text}`]);
    }, 450 * k);
    const t1 = setTimeout(() => setStepIdx((i) => i + 1), 1900 * k);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
    };
  }, [phase, stepIdx, steps, fast, finishRound]);

  // Real LP values were already applied step by step; make sure we end on the exact numbers.
  const skip = () => {
    if (phase !== 'reveal' && phase !== 'resolving') return;
    const last = steps[steps.length - 1];
    if (last) {
      setPlayerBoard(last.playerBoard);
      setAiBoard(last.aiBoard);
    }
    setHistory(steps.map((s) => `Lane ${s.col + 1}: ${s.text}`));
    setStepIdx(steps.length + 1);
    setPhase('resolving');
    finishRound();
  };

  const nextRound = () => {
    if (phase !== 'done' || gameOver) return;
    const need = HAND_SIZE - playerHand.length;
    setPlayerHand([...playerHand, ...playerDeck.slice(0, need)]);
    setPlayerDeck(playerDeck.slice(need));
    setPlayerBoard(EMPTY);
    setAiBoard(EMPTY);
    setSteps([]);
    setStepIdx(-1);
    setRound((r) => r + 1);
    setPhase('planning');
  };

  /* ---------------- Derived view state ---------------- */

  const currentStep = phase === 'resolving' && stepIdx >= 0 ? steps[stepIdx] : null;
  const activeCol = currentStep ? currentStep.col : null;
  const stepApplied = currentStep ? history.length > stepIdx : false;
  const lastText = history[history.length - 1];

  const animFor = (side: 'player' | 'ai', card: BoardCard | null, col: number) => {
    if (!card) return null;
    if (phase === 'reveal' && side === 'ai') return 'deploy' as const;
    if (card.isDestroyed) return 'destroyed' as const;
    if (currentStep && stepApplied && currentStep.col === col) {
      const victim =
        (currentStep.kind === 'clash' || currentStep.kind === 'shield') &&
        ((side === 'player' && currentStep.playerLpDelta < 0) ||
          (side === 'ai' && currentStep.aiLpDelta < 0));
      if (victim) return 'hit' as const;
      return 'active' as const;
    }
    return null;
  };

  const shortWallet = walletAddress
    ? `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}`
    : 'Guest';
  const deckList = activeDeckCards && activeDeckCards.length === 20 ? activeDeckCards : CARDS_DATABASE;
  const busy = phase === 'reveal' || phase === 'resolving';
  const placed = playerBoard.filter(Boolean).length;

  let hint = 'Pick a card from your hand, then tap a lane. Double-tap a card to auto-place it.';
  if (phase === 'reveal') hint = 'The opponent deploys their cards…';
  else if (phase === 'resolving') hint = lastText ?? 'Lanes resolve one by one, left to right.';
  else if (phase === 'done') hint = lastText ? `Round over. Last event: ${lastText}` : 'Round over.';
  else if (selectedHandIdx !== null) hint = 'Now tap a lane to place the card.';
  else if (placed === 3) hint = 'All lanes filled. Hit BATTLE!';

  const renderLpBar = (label: string, lp: number, side: 'player' | 'ai') => {
    const pct = Math.max(0, (lp / MAX_LP) * 100);
    const isAi = side === 'ai';
    return (
      <div className="relative flex items-center gap-3 min-w-0">
        <Heart
          className={`w-5 h-5 shrink-0 ${isAi ? 'text-rose-500 fill-rose-500' : 'text-emerald-400 fill-emerald-400'}`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between text-[11px] font-bold tracking-wider text-zinc-400">
            <span>{label}</span>
            <span
              className={`font-mono text-base font-black tabular-nums ${isAi ? 'text-rose-300' : 'text-emerald-300'}`}
            >
              {lp}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isAi
                  ? 'bg-gradient-to-r from-rose-600 to-orange-400'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-300'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {floaters
          .filter((f) => f.side === side)
          .map((f) => (
            <span
              key={f.id}
              className={`float-num absolute right-2 -top-1 font-black text-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${
                f.value < 0 ? 'text-red-400' : 'text-emerald-300'
              }`}
            >
              {f.value > 0 ? '+' : ''}
              {f.value}
            </span>
          ))}
      </div>
    );
  };

  const renderLane = (side: 'player' | 'ai', idx: number) => {
    const board = side === 'player' ? playerBoard : aiBoard;
    const card = board[idx];
    const isActive = activeCol === idx;
    const interactive = side === 'player' && phase === 'planning';
    const lunge =
      isActive && stepApplied && card && !card.isDestroyed && currentStep?.kind !== 'effect'
        ? side === 'player'
          ? 'lunge-up'
          : 'lunge-down'
        : '';
    return (
      <div
        onClick={interactive ? () => handleSlotClick(idx) : undefined}
        className={`relative rounded-2xl border-2 border-dashed flex items-center justify-center transition-colors duration-300
          ${
            side === 'ai'
              ? 'border-rose-400/20 bg-rose-500/[0.04]'
              : selectedHandIdx !== null && interactive
                ? 'border-amber-300/80 bg-amber-300/10 cursor-pointer pulse-ring'
                : 'border-white/15 bg-white/[0.03]'
          }
          ${isActive ? '!border-amber-300/70 !bg-amber-300/10' : ''}
          ${interactive && card ? 'cursor-pointer' : ''}
        `}
        style={{
          width: 'clamp(4.4rem, min(19vh, 27vw), 10.6rem)',
          aspectRatio: '10.6 / 14.2',
        }}
      >
        {card ? (
          <div className={lunge}>
            <Card
              card={card}
              size="board"
              faceDown={side === 'ai' && phase === 'planning'}
              anim={animFor(side, card, idx)}
              onHover={(c) => c && setInspected(c)}
            />
          </div>
        ) : (
          <span
            className={`text-[10px] font-bold tracking-[0.2em] uppercase ${side === 'ai' ? 'text-rose-300/25' : 'text-zinc-500'}`}
          >
            {side === 'ai' ? 'Enemy' : 'Lane'} {idx + 1}
          </span>
        )}
      </div>
    );
  };

  return (
    <main className="h-dvh w-screen overflow-hidden bg-[#06070d] text-zinc-100 flex flex-col select-none relative">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-[32rem] h-[32rem] bg-violet-600/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 w-[32rem] h-[32rem] bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.5))]" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 px-3 md:px-5 py-2.5 border-b border-white/10 bg-black/30 backdrop-blur-md">
        <button
          onClick={onDisconnectOrExit}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Lobby</span>
        </button>

        <div className="order-last sm:order-none basis-full sm:basis-0 sm:flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-8 max-w-4xl mx-auto">
          {renderLpBar("OPPONENT", aiLp, "ai")}
          <div className="text-center leading-tight">
            <div className="text-[10px] font-bold tracking-[0.25em] text-zinc-500">ROUND</div>
            <div className="font-black text-lg text-amber-300">
              {round}
              <span className="text-zinc-600 text-sm">/{MAX_ROUNDS}</span>
            </div>
          </div>
          {renderLpBar(`YOU · ${shortWallet}`, playerLp, "player")}
        </div>

        <div className="flex items-center gap-2 ml-auto sm:ml-0">
          <button
            onClick={() => {
              setSelectedCatalogCard(deckList[0]);
              setShowCatalog(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-violet-400" />
            <span className="hidden md:inline">{activeDeckName || 'Starter Deck'}</span>
          </button>
          <button
            onClick={startNewGame}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition cursor-pointer"
            title="Restart match"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Arena */}
      <div className="relative z-10 flex-1 min-h-0 flex">
        <section className="flex-1 min-w-0 flex flex-col items-center justify-evenly py-2">
          <div className="grid grid-cols-3 gap-3 md:gap-6">
            {[0, 1, 2].map((i) => (
              <React.Fragment key={i}>{renderLane("ai", i)}</React.Fragment>
            ))}
          </div>

          {/* Centre status strip */}
          <div className="w-full max-w-3xl px-3 flex items-center gap-3">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/20" />
            <div
              key={`${phase}-${stepIdx}-${history.length}`}
              className="banner-in flex items-center gap-2 bg-black/60 border border-white/10 rounded-full px-4 py-1.5 text-xs md:text-sm text-zinc-200 max-w-[80%]"
            >
              <Info className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">{hint}</span>
            </div>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/20" />
          </div>

          <div className="grid grid-cols-3 gap-3 md:gap-6">
            {[0, 1, 2].map((i) => (
              <React.Fragment key={i}>{renderLane("player", i)}</React.Fragment>
            ))}
          </div>
        </section>

        {/* Side panel: inspector + battle log */}
        <aside className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col gap-3 p-3 border-l border-white/10 bg-black/25 backdrop-blur-md min-h-0">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 flex flex-col items-center gap-2">
            {inspected ? (
              <>
                <Card card={inspected} size="md" />
                <p className="text-xs text-zinc-300 leading-relaxed text-center">
                  {inspected.effect.description}
                </p>
              </>
            ) : (
              <p className="text-xs text-zinc-500 py-8 text-center">
                Hover over a card to read its effect.
              </p>
            )}
          </div>
          <div className="flex-1 min-h-0 rounded-2xl border border-white/10 bg-white/[0.03] p-3 flex flex-col">
            <h3 className="text-[11px] font-bold tracking-widest text-zinc-400 mb-2">
              ROUND LOG
            </h3>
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

      {/* Hand + controls */}
      <footer className="relative z-10 border-t border-white/10 bg-black/40 backdrop-blur-md px-3 md:px-5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400 sm:w-24">
          <Layers className="w-4 h-4" />
          Deck {playerDeck.length}
        </div>

        <div className="order-first sm:order-none w-full sm:w-auto flex items-end justify-center gap-1.5 sm:gap-2 md:gap-3 sm:min-h-[5.9rem]">
          {playerHand.map((card, idx) => (
            <div
              key={`${card.id}-${idx}`}
              onDoubleClick={() => phase === 'planning' && autoPlace(idx)}
            >
              <Card
                card={card}
                size="hand"
                isSelected={selectedHandIdx === idx}
                onHover={(c) => c && setInspected(c)}
                onClick={() => handleHandClick(idx)}
                className={phase !== 'planning' ? 'opacity-50' : ''}
              />
            </div>
          ))}
          {playerHand.length === 0 && (
            <span className="text-xs text-zinc-500 pb-6">Hand empty. All cards are in play.</span>
          )}
        </div>

        <div className="flex items-center gap-2 w-auto sm:w-64 justify-end ml-auto">
          {busy ? (
            <>
              <button
                onClick={() => setFast((f) => !f)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  fast
                    ? 'bg-amber-300/20 border-amber-300/50 text-amber-200'
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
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
          ) : phase === 'done' && !gameOver ? (
            <button
              onClick={nextRound}
              className="flex items-center gap-2 bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:brightness-110 text-zinc-950 font-black px-6 py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              Next round
            </button>
          ) : (
            <button
              onClick={handleBattle}
              disabled={!!gameOver}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:brightness-110 disabled:opacity-40 text-zinc-950 font-black px-6 py-2.5 rounded-xl text-sm transition cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.3)]"
            >
              <Swords className="w-4 h-4" />
              BATTLE{placed > 0 ? ` (${placed}/3)` : ''}
            </button>
          )}
        </div>
      </footer>

      {showCatalog && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-6xl w-full h-[86vh] flex flex-col p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
              <h2 className="text-xl font-black">
                {activeDeckName || 'Starter Deck'} ({deckList.length} cards)
              </h2>
              <button
                onClick={() => setShowCatalog(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 flex flex-col md:flex-row gap-6 pt-4 overflow-hidden">
              <div className="w-full md:w-72 bg-black/50 border border-white/10 rounded-2xl p-4 flex flex-col items-center gap-3 shrink-0 overflow-y-auto">
                <Card card={selectedCatalogCard} size="md" />
                <p className="text-xs text-zinc-300 leading-relaxed text-center">
                  {selectedCatalogCard.effect.description}
                </p>
              </div>
              <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pr-2 content-start">
                {deckList.map((card, idx) => (
                  <div
                    key={`${card.id}-${idx}`}
                    onClick={() => setSelectedCatalogCard(card)}
                    className={`flex flex-col items-center p-2.5 rounded-2xl border transition cursor-pointer ${
                      selectedCatalogCard.id === card.id
                        ? 'bg-amber-400/10 border-amber-400/70'
                        : 'bg-black/40 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <Card card={card} size="sm" />
                    <span className="text-[11px] font-bold text-zinc-200 mt-2 leading-tight break-words w-full text-center">
                      {card.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-white/15 p-8 rounded-3xl text-center max-w-md w-full space-y-4 shadow-2xl banner-in">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-amber-300">{gameOver}</h2>
            <p className="text-zinc-400 text-sm">
              Final: You <span className="text-emerald-400 font-bold">{playerLp} LP</span> ·
              Opponent <span className="text-rose-400 font-bold">{aiLp} LP</span>
            </p>
            <button
              onClick={startNewGame}
              className="w-full bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-zinc-950 font-black py-3 rounded-xl transition cursor-pointer"
            >
              Play again
            </button>
            <button
              onClick={onDisconnectOrExit}
              className="w-full text-zinc-400 hover:text-white text-sm py-1 cursor-pointer"
            >
              Back to lobby
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
