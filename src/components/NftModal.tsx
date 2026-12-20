'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Gem, Loader2, X } from 'lucide-react';
import { useClient } from '@solana/react';
import { useConnectedWallet } from '@solana/kit-plugin-wallet/react';
import type { AppClient } from '@/providers/providers';
import { CARDS_DATABASE } from '@/data/cards';
import { cardImageUrl } from '@/lib/cardImage';
import { sfx } from '@/lib/sound';
import { cancelOrder, finishImport, finishMint, importNft, type CollectionRow } from '@/lib/nftClient';

interface Item {
  id: string;
  asset: string;
  cardId: string;
  status: 'reserved' | 'paid' | 'minted' | 'burning';
  txSignature: string | null;
  held: boolean | null;
  burned: boolean;
  explorer: string;
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/** The player's NFT cards: import one back into the game, or finish something that was interrupted. */
export function NftModal({ onClose, onCollection }: { onClose: () => void; onCollection: (rows: CollectionRow[]) => void }) {
  const client = useClient<AppClient>();
  const connected = useConnectedWallet(client);
  const [items, setItems] = useState<Item[] | null>(null);
  const [asset, setAsset] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/nft', { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const res = await fetch('/api/nft', { cache: 'no-store' });
        const data = await res.json();
        if (!off) setItems(data.items ?? []);
      } catch {
        if (!off) setItems([]);
      }
    })();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      off = true;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const run = async (key: string, work: () => Promise<{ collection: CollectionRow[]; cardId?: string }>, okText: string) => {
    setBusy(key);
    setMessage(null);
    try {
      const r = await work();
      onCollection(r.collection);
      sfx('craft');
      setMessage({ ok: true, text: okText });
      setAsset('');
      await load();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Something went wrong.' });
    } finally {
      setBusy(null);
    }
  };

  const doImport = (a: string) => {
    const signer = connected?.signer;
    if (!signer) {
      setMessage({ ok: false, text: 'Connect your wallet first.' });
      return;
    }
    void run(a, () => importNft(client, signer, a.trim()), 'Imported. The card is back in your collection.');
  };

  const nameOf = (id: string) => CARDS_DATABASE.find((c) => c.id === id);

  return createPortal(
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-end sm:items-center justify-center z-[200] sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nft-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-fuchsia-300/25 bg-zinc-900 text-zinc-100 p-5 sm:p-6 shadow-2xl"
      >
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
        <h2 id="nft-title" className="flex items-center gap-2 text-xl font-black">
          <Gem className="w-5 h-5 text-fuchsia-300" />
          NFT cards
        </h2>
        <p className="mt-1 text-sm text-zinc-400 pr-10">
          A foil card can become an NFT in your wallet. Importing burns the NFT and puts the card back into the game.
        </p>

        <div className="mt-4 rounded-2xl bg-white/5 border border-white/10 p-3 space-y-2">
          <label htmlFor="nft-asset" className="text-xs font-bold text-fuchsia-200">
            Import an NFT (bought or received)
          </label>
          <input
            id="nft-asset"
            value={asset}
            onChange={(e) => setAsset(e.target.value)}
            placeholder="Paste the NFT address"
            className="w-full rounded-lg bg-black/40 border border-white/15 px-3 py-2 text-sm focus:outline-2 focus:outline-fuchsia-300"
          />
          <button
            onClick={() => doImport(asset)}
            disabled={busy !== null || asset.trim().length < 32}
            className="w-full flex items-center justify-center gap-1.5 font-bold py-2.5 rounded-xl text-sm bg-fuchsia-400/15 hover:bg-fuchsia-400/25 border border-fuchsia-300/35 text-fuchsia-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy === asset ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Import to game
          </button>
        </div>

        {message && (
          <p role="status" className={`mt-3 text-xs rounded-xl px-3 py-2 border ${message.ok ? 'text-emerald-200 bg-emerald-400/10 border-emerald-300/25' : 'text-amber-300 bg-amber-400/10 border-amber-400/30'}`}>
            {message.text}
          </p>
        )}

        <h3 className="mt-5 mb-2 text-sm font-black">Cards you turned into NFTs</h3>
        {items === null && <p className="text-sm text-zinc-400">Loading…</p>}
        {items && items.length === 0 && <p className="text-sm text-zinc-400">None yet. Open a foil card in your collection and choose Mint as NFT.</p>}
        <ul className="space-y-2">
          {items?.map((it) => {
            const card = nameOf(it.cardId);
            let action: React.ReactNode = null;
            let note = '';
            if (it.status === 'minted' && it.held) {
              note = 'In your wallet';
              action = (
                <button onClick={() => doImport(it.asset)} disabled={busy !== null} className="shrink-0 px-3 py-2 rounded-xl bg-fuchsia-300 text-zinc-950 text-xs font-black disabled:opacity-50 cursor-pointer">
                  {busy === it.asset ? '…' : 'Import'}
                </button>
              );
            } else if (it.status === 'minted') {
              note = it.burned ? 'No longer exists' : 'Not in your wallet (sold or sent)';
            } else if (it.status === 'burning' && it.burned) {
              note = 'Burned, import not finished';
              action = (
                <button onClick={() => void run(it.asset, () => finishImport(it.asset), 'Imported. The card is back in your collection.')} disabled={busy !== null} className="shrink-0 px-3 py-2 rounded-xl bg-fuchsia-300 text-zinc-950 text-xs font-black disabled:opacity-50 cursor-pointer">
                  Finish
                </button>
              );
            } else if (it.status === 'burning') {
              note = 'Import started';
              action = (
                <button onClick={() => doImport(it.asset)} disabled={busy !== null} className="shrink-0 px-3 py-2 rounded-xl bg-fuchsia-300 text-zinc-950 text-xs font-black disabled:opacity-50 cursor-pointer">
                  Retry
                </button>
              );
            } else if (it.status === 'paid' && it.txSignature) {
              note = 'Paid, NFT not created yet';
              const sig = it.txSignature;
              action = (
                <button onClick={() => void run(it.id, () => finishMint(it.id, sig), 'NFT created in your wallet.')} disabled={busy !== null} className="shrink-0 px-3 py-2 rounded-xl bg-fuchsia-300 text-zinc-950 text-xs font-black disabled:opacity-50 cursor-pointer">
                  Finish
                </button>
              );
            } else if (it.status === 'reserved') {
              note = 'Waiting for payment';
              action = (
                <button onClick={() => void run(it.id, () => cancelOrder(it.id), 'Order cancelled. The card is back.')} disabled={busy !== null} className="shrink-0 px-3 py-2 rounded-xl bg-white/10 text-xs font-bold disabled:opacity-50 cursor-pointer">
                  Cancel
                </button>
              );
            }
            return (
              <li key={it.id} className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 p-2.5">
                {card && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cardImageUrl(card.image)} alt="" className="w-12 h-16 rounded-md object-cover bg-black/40" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{card?.name ?? it.cardId} (Foil)</p>
                  <p className="text-xs text-zinc-400">{note}</p>
                  <a href={it.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-sky-300 hover:underline">
                    {short(it.asset)} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                {action}
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body
  );
}
