import { createSolanaRpc, signature } from '@solana/kit';
import { sql } from '@/lib/db';
import { solToLamports } from '@/lib/lamports';
import { NFT_MINT_FEE_SOL } from '@/lib/nft';

export const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,90}$/;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const treasury = () =>
  (process.env.TREASURY_WALLET ?? process.env.NEXT_PUBLIC_TREASURY_WALLET ?? '').trim().replace(/^["']|["']$/g, '');

export const feeLamports = () => solToLamports(NFT_MINT_FEE_SOL);

interface ParsedIx {
  program?: string;
  parsed?: { type?: string; info?: { source?: string; destination?: string; lamports?: number | string | bigint } };
}

/** True when the transaction really sent at least the mint fee from `wallet` to the treasury. */
export async function feePaid(wallet: string, txSignature: string): Promise<boolean> {
  const rpc = createSolanaRpc(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? 'https://api.devnet.solana.com');
  let tx = null;
  for (let i = 0; i < 6 && !tx; i++) {
    if (i > 0) await sleep(1000);
    tx = await rpc.getTransaction(signature(txSignature), { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, commitment: 'confirmed' }).send();
  }
  if (!tx || tx.meta?.err) return false;
  const ixs = tx.transaction.message.instructions as unknown as readonly ParsedIx[];
  const need = feeLamports();
  return ixs.some(
    (ix) =>
      ix.program === 'system' &&
      ix.parsed?.type === 'transfer' &&
      ix.parsed.info?.source === wallet &&
      ix.parsed.info?.destination === treasury() &&
      BigInt(ix.parsed.info?.lamports ?? 0) >= need
  );
}

/** Gives back the card of reservations that were never paid. `onlyId` limits it to one reservation. */
export async function releaseReservations(wallet: string, onlyId?: string) {
  await sql`
    WITH rel AS (
      UPDATE nft_cards SET status = 'released', updated_at = now()
      WHERE minter = ${wallet} AND status = 'reserved'
        AND (${onlyId ?? null}::text IS NULL AND created_at < now() - interval '30 minutes' OR id = ${onlyId ?? null})
      RETURNING card_id
    ), agg AS (SELECT card_id, count(*)::int AS n FROM rel GROUP BY card_id)
    UPDATE player_cards pc SET quantity = pc.quantity + agg.n, foil = TRUE
    FROM agg WHERE pc.wallet_address = ${wallet} AND pc.card_id = agg.card_id`;
}
