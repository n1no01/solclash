'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { buildStarterDeck, CARDS_DATABASE } from '@/data/cards';
import { BoardCard, CardData } from '@/types/game';
import { resolveBattleRound, toBoardCard } from '@/lib/BattleEngine';
import { Card } from '@/components/Card';
import {
  Swords,
  RotateCcw,
  BookOpen,
  X,
  Zap,
  Eye,
  Heart,
  Wallet,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

const MAX_LP = 8000;
const MAX_ROUNDS = 6;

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

  const [playerBoard, setPlayerBoard] = useState<(BoardCard | null)[]>([null, null, null]);
  const [aiBoard, setAiBoard] = useState<(BoardCard | null)[]>([null, null, null]);

  const [selectedHandIdx, setSelectedHandIdx] = useState<number | null>(null);
  const [inspectedCard, setInspectedCard] = useState<CardData | BoardCard | null>(
    CARDS_DATABASE[0]
  );

  const [showCatalog, setShowCatalog] = useState(false);
  const [selectedCatalogCard, setSelectedCatalogCard] = useState<CardData>(CARDS_DATABASE[0]);

  const [isBattling, setIsBattling] = useState(false);
  const [battleLog, setBattleLog] = useState<string>(
    'Select a card from your hand, then click a lane slot to deploy.'
  );
  const [gameOver, setGameOver] = useState<string | null>(null);

  const startNewGame = useCallback(() => {
    const pDeck =
      activeDeckCards && activeDeckCards.length === 20
        ? shuffleCards(activeDeckCards)
        : buildStarterDeck();
    const aDeck = buildStarterDeck();
    setPlayerHand(pDeck.slice(0, 5));
    setPlayerDeck(pDeck.slice(5));
    setAiDeck(aDeck);
    setPlayerBoard([null, null, null]);
    setAiBoard([null, null, null]);
    setPlayerLp(MAX_LP);
    setAiLp(MAX_LP);
    setRound(1);
    setGameOver(null);
    setIsBattling(false);
    setSelectedHandIdx(null);
    setInspectedCard(pDeck[0]);
    setBattleLog('Round 1: Deploy up to 3 cards across the lanes and hit BATTLE!');
  }, [activeDeckCards]);

  useEffect(() => {
    const timer = setTimeout(() => {
      startNewGame();
    }, 0);
    return () => clearTimeout(timer);
  }, [startNewGame]);

  const handleSlotClick = (slotIndex: number) => {
    if (isBattling || gameOver) return;

    const existingCard = playerBoard[slotIndex];

    if (existingCard && selectedHandIdx === null) {
      const updatedBoard = [...playerBoard];
      updatedBoard[slotIndex] = null;
      setPlayerBoard(updatedBoard);
      setPlayerHand([...playerHand, existingCard]);
      return;
    }

    if (selectedHandIdx !== null) {
      const cardToPlace = playerHand[selectedHandIdx];
      const updatedBoard = [...playerBoard];
      const updatedHand = [...playerHand];

      if (existingCard) {
        updatedHand[selectedHandIdx] = existingCard;
      } else {
        updatedHand.splice(selectedHandIdx, 1);
      }

      updatedBoard[slotIndex] = toBoardCard(cardToPlace);
      setPlayerBoard(updatedBoard);
      setPlayerHand(updatedHand);
      setSelectedHandIdx(null);
    }
  };

  const handleBattle = () => {
    if (isBattling || gameOver) return;
    setIsBattling(true);

    const nextAiBoard: (BoardCard | null)[] = [null, null, null];
    const availableSlots = [0, 1, 2].sort(() => Math.random() - 0.5);
    const aiCardsCount = Math.min(3, aiDeck.length);

    for (let i = 0; i < aiCardsCount; i++) {
      nextAiBoard[availableSlots[i]] = toBoardCard(aiDeck[i]);
    }
    setAiDeck(aiDeck.slice(aiCardsCount));

    const result = resolveBattleRound(playerBoard, nextAiBoard);
    setPlayerBoard(result.playerBoard);
    setAiBoard(result.aiBoard);

    const newPlayerLp = Math.max(0, playerLp + result.playerLpDelta);
    const newAiLp = Math.max(0, aiLp + result.aiLpDelta);
    setPlayerLp(newPlayerLp);
    setAiLp(newAiLp);
    setBattleLog(result.logs.join(' • ') || 'Quiet round with no damage dealt.');

    setTimeout(() => {
      if (newPlayerLp <= 0 && newAiLp <= 0) {
        setGameOver('DRAW! Both duelists hit 0 LP.');
      } else if (newAiLp <= 0) {
        setGameOver('VICTORY! You claimed the SolClash arena!');
      } else if (newPlayerLp <= 0) {
        setGameOver('DEFEAT! Your Life Points reached 0.');
      } else if (round >= MAX_ROUNDS) {
        setGameOver(newPlayerLp >= newAiLp ? 'VICTORY BY LP!' : 'DEFEAT BY LP!');
      } else {
        const cardsNeeded = 5 - playerHand.length;
        const drawn = playerDeck.slice(0, cardsNeeded);
        setPlayerHand([...playerHand, ...drawn]);
        setPlayerDeck(playerDeck.slice(cardsNeeded));

        setPlayerBoard([null, null, null]);
        setAiBoard([null, null, null]);
        setRound((r) => r + 1);
        setIsBattling(false);
      }
    }, 2600);
  };

  const shortWallet = walletAddress
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
    : 'GUEST MODE';

  const currentDeckList =
    activeDeckCards && activeDeckCards.length === 20 ? activeDeckCards : CARDS_DATABASE;

  return (
    <main className="h-screen w-screen overflow-hidden bg-[#07090f] text-zinc-100 flex flex-col justify-between p-3 md:p-4 select-none relative">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between bg-zinc-900/75 backdrop-blur-xl border border-white/10 rounded-2xl px-4 py-2">
        <div className="flex items-center gap-3 md:gap-5">
          <button
            onClick={onDisconnectOrExit}
            className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/10 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lobby</span>
          </button>

          <div className="flex items-center gap-1.5 font-black text-lg tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-400">
            <Zap className="w-5 h-5 text-emerald-400" />
            SOLCLASH
          </div>

          <div className="flex items-center gap-3 bg-black/50 border border-rose-500/20 px-3.5 py-1.5 rounded-xl">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500 shrink-0" />
            <span className="text-zinc-400 font-bold text-xs tracking-wider hidden md:inline">
              OPPONENT
            </span>
            <div className="w-28 sm:w-44 md:w-60 h-3.5 bg-zinc-800/90 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-red-400 transition-all duration-500"
                style={{ width: `${(aiLp / MAX_LP) * 100}%` }}
              />
            </div>
            <span className="font-mono font-black text-rose-400 text-lg md:text-2xl">
              {aiLp} <span className="text-xs font-bold text-rose-500/80">LP</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden xl:flex items-center gap-1.5 bg-violet-500/10 border border-violet-400/25 text-violet-200 px-3 py-1.5 rounded-xl text-xs font-mono">
            <Wallet className="w-3.5 h-3.5 text-violet-400" />
            {shortWallet}
          </div>

          <span className="bg-amber-400/10 text-amber-300 border border-amber-400/30 px-3 py-1.5 rounded-xl text-xs font-extrabold tracking-wide">
            ROUND {round}/{MAX_ROUNDS}
          </span>

          <button
            onClick={() => {
              setSelectedCatalogCard(currentDeckList[0]);
              setShowCatalog(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-violet-400" />
            <span className="hidden sm:inline">{activeDeckName || 'Starter Deck'}</span> (
            {currentDeckList.length})
          </button>

          <button
            onClick={startNewGame}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 transition cursor-pointer"
            title="Restart Match"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 flex gap-4 my-2.5 overflow-hidden">
        <section className="flex-1 flex flex-col items-center justify-center gap-2.5 bg-zinc-900/40 backdrop-blur-md border border-white/10 rounded-3xl p-3">
          <div className="grid grid-cols-3 gap-3 sm:gap-6 md:gap-8">
            {aiBoard.map((card, idx) => (
              <div
                key={`ai-${idx}`}
                className="w-36 h-52 md:w-40 md:h-56 rounded-2xl border border-dashed border-rose-500/25 bg-rose-950/10 flex flex-col items-center justify-center relative"
              >
                {card ? (
                  <Card card={card} onHover={(c) => c && setInspectedCard(c)} />
                ) : (
                  <span className="text-rose-300/25 text-[10px] font-bold tracking-widest uppercase">
                    ENEMY LANE {idx + 1}
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="w-full max-w-2xl flex items-center justify-between gap-4 bg-black/65 backdrop-blur-md border border-white/10 px-4 py-2 rounded-2xl min-h-[50px]">
            <p className="text-xs text-zinc-300 truncate flex-1">{battleLog}</p>
            <button
              onClick={handleBattle}
              disabled={isBattling || !!gameOver}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:brightness-110 disabled:from-zinc-700 disabled:to-zinc-700 disabled:text-zinc-400 text-zinc-950 font-black px-5 py-2 rounded-xl text-sm transition cursor-pointer shrink-0 shadow-[0_0_20px_rgba(251,191,36,0.25)]"
            >
              <Swords className="w-4 h-4" />
              {isBattling ? 'CLASHING...' : 'BATTLE!'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-6 md:gap-8">
            {playerBoard.map((card, idx) => (
              <div
                key={`player-${idx}`}
                onClick={() => handleSlotClick(idx)}
                className={`w-36 h-52 md:w-40 md:h-56 rounded-2xl border border-dashed flex flex-col items-center justify-center cursor-pointer transition-all
                  ${
                    selectedHandIdx !== null
                      ? 'border-amber-400/80 bg-amber-400/10 shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                      : 'border-white/15 bg-white/[0.02] hover:border-white/35'
                  }
                `}
              >
                {card ? (
                  <Card card={card} onHover={(c) => c && setInspectedCard(c)} />
                ) : (
                  <span className="text-zinc-500 text-[10px] font-bold tracking-widest uppercase">
                    YOUR LANE {idx + 1}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        <aside className="hidden lg:flex w-80 bg-zinc-900/70 backdrop-blur-xl border border-white/10 rounded-3xl p-4 flex-col items-center justify-between shrink-0">
          <div className="w-full flex items-center justify-between text-xs font-bold text-zinc-400 border-b border-white/10 pb-2.5">
            <span className="flex items-center gap-1.5 tracking-wider uppercase">
              <Eye className="w-4 h-4 text-amber-400" />
              Card Inspector
            </span>
            {inspectedCard && (
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-md bg-white/5 text-amber-300 border border-amber-400/30">
                {inspectedCard.rarity}
              </span>
            )}
          </div>

          {inspectedCard ? (
            <div className="flex flex-col items-center gap-3 my-auto w-full">
              <Card card={inspectedCard} size="lg" />
              <div className="w-full bg-black/55 border border-white/10 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Element</span>
                  <span className="font-bold text-white">{inspectedCard.element}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Effect</span>
                  <span className="font-bold text-amber-300">
                    {inspectedCard.effect.type.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed pt-2 border-t border-white/10">
                  {inspectedCard.effect.description}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 my-auto">Hover over any card to inspect details.</p>
          )}
        </aside>
      </div>

      <footer className="relative z-10 bg-zinc-900/75 backdrop-blur-xl border border-white/10 rounded-2xl px-4 py-2 flex flex-col md:flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 bg-black/50 border border-emerald-500/20 px-4 py-1.5 rounded-xl">
          <Heart className="w-5 h-5 text-emerald-400 fill-emerald-400 shrink-0" />
          <span className="text-zinc-400 font-bold text-xs tracking-wider">YOU</span>
          <div className="w-32 sm:w-44 md:w-56 h-3.5 bg-zinc-800/90 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-500"
              style={{ width: `${(playerLp / MAX_LP) * 100}%` }}
            />
          </div>
          <span className="font-mono font-black text-emerald-400 text-lg md:text-2xl">
            {playerLp} <span className="text-xs font-bold text-emerald-500/80">LP</span>
          </span>
          <span className="text-xs text-zinc-500 font-bold pl-2 border-l border-white/10">
            Deck: {playerDeck.length}
          </span>
        </div>

        <div className="flex items-center gap-2 md:gap-2.5">
          {playerHand.map((card, idx) => (
            <Card
              key={`${card.id}-${idx}`}
              card={card}
              size="sm"
              isSelected={selectedHandIdx === idx}
              onHover={(c) => c && setInspectedCard(c)}
              onClick={() => {
                if (!isBattling) {
                  setSelectedHandIdx(selectedHandIdx === idx ? null : idx);
                  setInspectedCard(card);
                }
              }}
            />
          ))}
        </div>
      </footer>

      {showCatalog && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4 md:p-6">
          <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-6xl w-full h-[86vh] flex flex-col p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
              <div>
                <h2 className="text-xl font-black text-white">
                  {activeDeckName || 'Starter Deck'} ({currentDeckList.length} Cards)
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Click any card to inspect full artwork and effect mechanics.
                </p>
              </div>
              <button
                onClick={() => setShowCatalog(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 flex flex-col md:flex-row gap-6 pt-4 overflow-hidden">
              <div className="w-full md:w-80 bg-black/50 border border-white/10 rounded-2xl p-5 flex flex-col items-center justify-center gap-4 shrink-0">
                <Card card={selectedCatalogCard} size="lg" />
                <div className="w-full space-y-2 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-white/5 text-zinc-300 border border-white/10">
                      {selectedCatalogCard.element}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/30">
                      {selectedCatalogCard.rarity}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed pt-2 border-t border-white/10">
                    {selectedCatalogCard.effect.description}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pr-2">
                {currentDeckList.map((card, idx) => (
                  <div
                    key={`${card.id}-${idx}`}
                    onClick={() => setSelectedCatalogCard(card)}
                    className={`flex flex-col items-center p-2.5 rounded-2xl border transition cursor-pointer
                      ${
                        selectedCatalogCard.id === card.id
                          ? 'bg-amber-400/10 border-amber-400/70'
                          : 'bg-black/40 border-white/10 hover:border-white/25'
                      }
                    `}
                  >
                    <Card card={card} size="sm" />
                    <span className="text-[11px] font-bold text-zinc-200 mt-2 text-center truncate w-full">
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
          <div className="bg-zinc-900 border border-white/15 p-8 rounded-3xl text-center max-w-md w-full space-y-4 shadow-2xl">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-amber-300">{gameOver}</h2>
            <p className="text-zinc-400 text-sm">
              Final Score: You <span className="text-emerald-400 font-bold">{playerLp} LP</span> —
              Opponent <span className="text-rose-400 font-bold">{aiLp} LP</span>
            </p>
            <button
              onClick={startNewGame}
              className="w-full bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-zinc-950 font-black py-3 rounded-xl transition cursor-pointer"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </main>
  );
};