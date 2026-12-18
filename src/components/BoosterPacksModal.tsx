'use client';

import { bestRarity, flipSfx, sfx } from '@/lib/sound';
import React, { useState } from 'react';
import { address, isAddress, lamports } from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';
import { useClient } from '@solana/react';
import { useConnectedWallet } from '@solana/kit-plugin-wallet/react';
import type { AppClient } from '@/providers/providers';
import { solToLamports } from '@/lib/lamports';
import { BOOSTER_PACKS, BoosterPackConfig } from '@/data/packs';
import { CardData } from '@/types/game';
import { Card } from './Card';
import { useSummon } from './SummonOverlay';
import { PackArt } from './PackArt';
import { Package, X, Sparkles } from 'lucide-react';

interface BoosterPacksModalProps {
  walletAddress: string | null;
  onClose: () => void;
  onPackOpened: (
    pulledCards: CardData[],
    updatedCollection: Array<{ card_id: string; quantity: number }>
  ) => void;
}

export const BoosterPacksModal: React.FC<BoosterPacksModalProps> = ({
  walletAddress,
  onClose,
  onPackOpened,
}) => {
  const client = useClient<AppClient>();
  const connected = useConnectedWallet(client);
  const [buyingPackId, setBuyingPackId] = useState<'standard' | 'elite' | null>(null);
  const [revealedCards, setRevealedCards] = useState<CardData[] | null>(null);
  const [flipped, setFlipped] = useState<boolean[]>([]);
  const summon = useSummon();
  const [stage, setStage] = useState<'wallet' | 'verify'>('wallet');
  const [bursting, setBursting] = useState(false);
  const [openingPack, setOpeningPack] = useState<'standard' | 'elite' | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [shardsGained, setShardsGained] = useState(0);

  const handleBuyPack = async (pack: BoosterPackConfig) => {
    setStatusText(null);
    if (!walletAddress) {
      setStatusText('Connect your Solana wallet first to buy a booster pack.');
      return;
    }

    const treasury = (process.env.NEXT_PUBLIC_TREASURY_WALLET ?? '')
      .trim()
      .replace(/^["']|["']$/g, '');
    if (!treasury) {
      setStatusText('Packs are not available yet: NEXT_PUBLIC_TREASURY_WALLET is not set in .env.local.');
      return;
    }
    if (!isAddress(treasury)) {
      setStatusText(
        `Packs are not available: the treasury address in .env.local is not a valid Solana address (it has ${treasury.length} characters, a valid one has 32-44). Copy the full address from your wallet into NEXT_PUBLIC_TREASURY_WALLET and restart "npm run dev".`
      );
      return;
    }

    setStage('wallet');
    setBuyingPackId(pack.id);
    setOpeningPack(pack.id);
    try {
      if (!connected?.signer) {
        setStatusText('Active wallet signer not ready. Please reconnect your wallet.');
        return;
      }

      const transferIx = getTransferSolInstruction({
        source: connected.signer,
        destination: address(treasury),
        amount: lamports(solToLamports(pack.priceSol)),
      });

      const txResult = await client.sendTransaction([transferIx]);
      const signature = String(txResult.context.signature);

      setStage('verify');
      const res = await fetch('/api/packs/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet: walletAddress,
          packId: pack.id,
          txSignature: signature,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusText(data.error ?? 'Failed to claim pack cards.');
      } else {
        // Tear-open animation first, then show the face-down cards.
        setBursting(true);
        sfx('packOpen');
        setTimeout(() => {
          setRevealedCards(data.pulledCards);
          setShardsGained(data.shardsGained ?? 0);
          setFlipped(new Array(data.pulledCards.length).fill(false));
          setBursting(false);
        }, 900);
        onPackOpened(data.pulledCards, data.collection);
      }
    } catch (err) {
      setStatusText(err instanceof Error ? err.message : 'Transaction failed or was cancelled.');
    } finally {
      setBuyingPackId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-4xl w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-black text-white">Solana Booster Packs</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {statusText && (
          <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/30 rounded-xl px-4 py-2.5">
            {statusText}
          </p>
        )}

        {bursting && openingPack ? (
          <div className="relative flex items-center justify-center py-10">
            <PackArt id={openingPack} className="w-44 pack-burst" />
            <div className="flash pointer-events-none fixed inset-0 bg-white" />
          </div>
        ) : revealedCards ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <Sparkles className="w-4 h-4" />
                {flipped.every(Boolean)
                  ? 'Added to your collection!'
                  : 'Tap each card to reveal it'}
              </div>
              {!flipped.every(Boolean) && (
                <button
                  onClick={() => {
                    const flipAll = () => setFlipped(flipped.map(() => true));
                    const legend = revealedCards.find((c, i) => c.rarity === 'LEGENDARY' && !flipped[i]);
                    if (legend && summon.play(legend, flipAll)) return;
                    sfx(flipSfx(bestRarity(revealedCards)));
                    flipAll();
                  }}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 cursor-pointer"
                >
                  Reveal all
                </button>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-4 py-2">
              {revealedCards.map((c, i) => {
                const isFlipped = flipped[i];
                const rc =
                  c.rarity === 'LEGENDARY'
                    ? '#fbbf24'
                    : c.rarity === 'EPIC'
                      ? '#c084fc'
                      : c.rarity === 'RARE'
                        ? '#38bdf8'
                        : 'transparent';
                return (
                  <div
                    key={`${c.id}-${i}`}
                    className="card-pop"
                    style={{ animationDelay: `${i * 120}ms` }}
                  >
                    <div
                      className={`flip w-28 h-40 cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
                      onClick={() => {
                        if (isFlipped) return;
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
                      className={`mt-2 text-center text-[10px] font-bold tracking-widest transition-opacity duration-500 ${
                        isFlipped ? 'opacity-100' : 'opacity-0'
                      }`}
                      style={{ color: rc === 'transparent' ? '#a1a1aa' : rc }}
                    >
                      {c.rarity}
                    </p>
                  </div>
                );
              })}
            </div>
            {flipped.every(Boolean) && shardsGained > 0 && (
              <p className="text-sm text-cyan-200 bg-cyan-400/10 border border-cyan-300/25 rounded-xl px-4 py-2.5">
                You already owned 2 copies of some cards. The extra copies became {shardsGained} shards you can spend on crafting.
              </p>
            )}
            <button
              onClick={() => {
                setRevealedCards(null);
                setOpeningPack(null);
              }}
              className="w-full bg-white/10 hover:bg-white/15 text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
            >
              Back to packs
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {BOOSTER_PACKS.map((pack) => {
              const buying = buyingPackId === pack.id;
              return (
                <div
                  key={pack.id}
                  className="bg-black/50 border border-white/10 hover:border-white/25 transition rounded-3xl p-5 flex flex-col items-center gap-4"
                >
                  <PackArt id={pack.id} shake={buying} className="w-40 hover:scale-105 transition-transform" />
                  <div className="text-center space-y-1">
                    <h3 className="text-lg font-black text-white">{pack.name}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">{pack.description}</p>
                  </div>
                  <button
                    onClick={() => handleBuyPack(pack)}
                    disabled={buyingPackId !== null}
                    className="w-full bg-gradient-to-r from-violet-500 to-emerald-400 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black py-2.5 rounded-xl text-sm transition cursor-pointer"
                  >
                    {buying ? (stage === 'wallet' ? 'Confirm in your wallet…' : 'Verifying on-chain…') : `Buy · ${pack.priceSol} SOL`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {summon.overlay}
    </div>
  );
};
