'use client';

import React, { useState } from 'react';
import { address, lamports } from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';
import { client } from '@/providers/providers';
import { BOOSTER_PACKS, BoosterPackConfig } from '@/data/packs';
import { CardData } from '@/types/game';
import { Card } from './Card';
import { Package, X, Sparkles } from 'lucide-react';

const LAMPORTS_PER_SOL = 1_000_000_000n;

function toLamportsBigInt(solAmount: number): bigint {
  const whole = Math.trunc(solAmount);
  const frac = solAmount - whole;
  return BigInt(whole) * LAMPORTS_PER_SOL + BigInt(Math.round(frac * Number(LAMPORTS_PER_SOL)));
}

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
  const [buyingPackId, setBuyingPackId] = useState<'standard' | 'elite' | null>(null);
  const [revealedCards, setRevealedCards] = useState<CardData[] | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);

  const handleBuyPack = async (pack: BoosterPackConfig) => {
    setStatusText(null);
    if (!walletAddress) {
      setStatusText('Connect your Solana wallet first to buy a booster pack.');
      return;
    }

    const treasury = process.env.NEXT_PUBLIC_TREASURY_WALLET;
    if (!treasury) {
      setStatusText('NEXT_PUBLIC_TREASURY_WALLET is not set in .env.local.');
      return;
    }

    setBuyingPackId(pack.id);
    try {
      const amountLamports = toLamportsBigInt(pack.priceSol);
      const signer = (client as unknown as { wallet?: { signer?: unknown } }).wallet?.signer;

      if (!signer) {
        setStatusText('Active wallet signer not ready. Please reconnect your wallet.');
        return;
      }

      const transferIx = getTransferSolInstruction({
        source: signer as never,
        destination: address(treasury),
        amount: lamports(amountLamports),
      });

      const txResult = await (
        client as unknown as {
          sendTransaction: (ixs: unknown[]) => Promise<{ context?: { signature?: string } }>;
        }
      ).sendTransaction([transferIx]);

      const signature = txResult?.context?.signature;
      if (!signature) {
        setStatusText('Could not retrieve transaction signature.');
        return;
      }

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
        setRevealedCards(data.pulledCards);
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

        {revealedCards ? (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              New cards added to your Neon collection!
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 justify-items-center">
              {revealedCards.map((c, i) => (
                <Card key={`${c.id}-${i}`} card={c} size="sm" />
              ))}
            </div>
            <button
              onClick={() => setRevealedCards(null)}
              className="w-full bg-white/10 hover:bg-white/15 text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
            >
              Back to Packs
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BOOSTER_PACKS.map((pack) => (
              <div
                key={pack.id}
                className="bg-black/50 border border-white/10 rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-white">{pack.name}</h3>
                    <span className="font-mono font-black text-emerald-400 text-sm">
                      {pack.priceSol} SOL
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{pack.description}</p>
                </div>

                <button
                  onClick={() => handleBuyPack(pack)}
                  disabled={buyingPackId !== null}
                  className="w-full bg-gradient-to-r from-violet-500 to-emerald-400 hover:brightness-110 disabled:opacity-50 text-zinc-950 font-black py-2.5 rounded-xl text-sm transition cursor-pointer"
                >
                  {buyingPackId === pack.id
                    ? 'Sending on Solana...'
                    : `Buy Pack (${pack.priceSol} SOL)`}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};