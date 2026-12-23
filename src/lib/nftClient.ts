'use client';

import { AccountRole, address, lamports, type Instruction } from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';
import type { AppClient } from '@/providers/providers';

type Source = Parameters<typeof getTransferSolInstruction>[0]['source'];

export interface CollectionRow {
  card_id: string;
  quantity: number;
  foil?: boolean;
}

/** An error that carries the server's message, so the screen can show it as is. */
export class NftError extends Error {}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new NftError(data.error ?? 'Something went wrong. Try again.');
  return data as T;
}

export interface MintResult {
  asset: string;
  cardId: string;
  explorer: string;
  collection: CollectionRow[];
}

/** Turns a foil card into an NFT: the card is set aside, the fee is paid, then the NFT is created. */
export async function mintFoilNft(client: AppClient, signer: Source, cardId: string, onStage: (s: 'pay' | 'mint') => void): Promise<MintResult> {
  const prep = await post<{ id: string; feeLamports: string; treasury: string }>('/api/nft/prepare', { cardId });
  let sig: string;
  try {
    onStage('pay');
    const ix = getTransferSolInstruction({ source: signer, destination: address(prep.treasury), amount: lamports(BigInt(prep.feeLamports)) });
    sig = String((await client.sendTransaction([ix])).context.signature);
  } catch (e) {
    // Nothing was paid: give the card back right away.
    await post('/api/nft/cancel', { id: prep.id }).catch(() => undefined);
    throw e;
  }
  onStage('mint');
  return post<MintResult>('/api/nft/mint', { id: prep.id, txSignature: sig });
}

/** Finishes a mint whose fee was already paid (the first attempt failed after payment). */
export const finishMint = (id: string, txSignature: string) => post<MintResult>('/api/nft/mint', { id, txSignature });

export const cancelOrder = (id: string) => post<{ collection: CollectionRow[] }>('/api/nft/cancel', { id });

interface WireInstruction {
  programId: string;
  keys: { pubkey: string; isSigner: boolean; isWritable: boolean }[];
  data: string;
}

const roleOf = (k: { isSigner: boolean; isWritable: boolean }) =>
  k.isSigner
    ? k.isWritable ? AccountRole.WRITABLE_SIGNER : AccountRole.READONLY_SIGNER
    : k.isWritable ? AccountRole.WRITABLE : AccountRole.READONLY;

const toKitInstruction = (ix: WireInstruction, signer: Source): Instruction => {
  // Merge duplicate accounts (payer and authority are the same wallet).
  const merged = new Map<string, { isSigner: boolean; isWritable: boolean }>();
  for (const k of ix.keys) {
    const prev = merged.get(k.pubkey);
    merged.set(k.pubkey, {
      isSigner: (prev?.isSigner ?? false) || k.isSigner,
      isWritable: (prev?.isWritable ?? false) || k.isWritable,
    });
  }
  return {
    programAddress: address(ix.programId),
    accounts: [...merged].map(([pubkey, k]) => ({
      address: address(pubkey),
      role: roleOf(k),
      ...(k.isSigner ? { signer } : {}),
    })),
    data: Uint8Array.from(atob(ix.data), (c) => c.charCodeAt(0)),
  } as unknown as Instruction;
};

export interface ImportResult {
  cardId: string;
  collection: CollectionRow[];
}

/** Burns the NFT with the player's wallet, then the server adds the card to the game. */
export async function importNft(client: AppClient, signer: Source, asset: string): Promise<ImportResult> {
  const prep = await post<{ instructions: WireInstruction[] }>('/api/nft/import/prepare', { asset });
  await client.sendTransaction(prep.instructions.map((ix) => toKitInstruction(ix, signer)));
  return post<ImportResult>('/api/nft/import/confirm', { asset });
}

/** Finishes an import whose NFT is already burned (the first attempt failed after the burn). */
export const finishImport = (asset: string) => post<ImportResult>('/api/nft/import/confirm', { asset });
