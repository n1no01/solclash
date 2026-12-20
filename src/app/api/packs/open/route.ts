import { NextRequest, NextResponse } from 'next/server';
import { createSolanaRpc, isAddress, signature } from '@solana/kit';
import { sql } from '@/lib/db';
import { solToLamports } from '@/lib/lamports';
import { BOOSTER_PACKS, rollBoosterPack } from '@/data/packs';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { bumpCounter } from '@/lib/achievements';
import { grantCardStatements, readCollection, readEconomy } from '@/lib/collection';

interface ParsedTransferInstruction {
  program?: string;
  parsed?: {
    type?: string;
    info?: {
      source?: string;
      destination?: string;
      lamports?: number | string | bigint;
    };
  };
}

const SIGNATURE_RE = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { packId?: 'standard' | 'elite'; txSignature?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const { packId, txSignature } = body;

  if (!packId || !txSignature) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }
  if (!SIGNATURE_RE.test(txSignature)) {
    return NextResponse.json({ error: 'Invalid transaction signature' }, { status: 400 });
  }

  const pack = BOOSTER_PACKS.find((p) => p.id === packId);
  if (!pack) {
    return NextResponse.json({ error: 'Invalid pack type' }, { status: 400 });
  }

  const treasuryAddress = (process.env.TREASURY_WALLET ?? process.env.NEXT_PUBLIC_TREASURY_WALLET ?? '')
    .trim()
    .replace(/^["']|["']$/g, '');
  const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';
  if (!isAddress(treasuryAddress)) {
    return NextResponse.json({ error: 'Treasury wallet is missing or invalid' }, { status: 500 });
  }

  try {
    const alreadyUsed = await sql`
      SELECT tx_signature FROM pack_purchases WHERE tx_signature = ${txSignature}
    `;
    // A payment that already paid an NFT mint fee cannot also buy a pack.
    const usedForNft = await sql`SELECT 1 FROM nft_cards WHERE tx_signature = ${txSignature}`.catch(() => []);
    if (alreadyUsed.length > 0 || usedForNft.length > 0) {
      return NextResponse.json({ error: 'Transaction already claimed' }, { status: 409 });
    }

    const rpc = createSolanaRpc(rpcUrl);
    // The RPC node may need a moment before it can serve a just-confirmed transaction.
    let txInfo = null;
    for (let attempt = 0; attempt < 6 && !txInfo; attempt++) {
      if (attempt > 0) await sleep(1000);
      txInfo = await rpc
        .getTransaction(signature(txSignature), {
          encoding: 'jsonParsed',
          maxSupportedTransactionVersion: 1,
          commitment: 'confirmed',
        })
        .send();
    }

    if (!txInfo || txInfo.meta?.err) {
      return NextResponse.json(
        { error: 'Transaction not found or failed on-chain' },
        { status: 400 }
      );
    }

    const expectedLamports = solToLamports(pack.priceSol);
    const instructions = txInfo.transaction.message
      .instructions as unknown as readonly ParsedTransferInstruction[];

    const transferOk = instructions.some((ix) => {
      if (ix.program === 'system' && ix.parsed?.type === 'transfer') {
        const info = ix.parsed.info;
        const sent = BigInt(info?.lamports ?? 0);
        return (
          info?.source === wallet &&
          info?.destination === treasuryAddress &&
          sent >= expectedLamports
        );
      }
      return false;
    });

    if (!transferOk) {
      return NextResponse.json(
        {
          error: `Payment verification failed. Expected at least ${pack.priceSol} SOL to treasury.`,
        },
        { status: 400 }
      );
    }

    const shardsBefore = (await readEconomy(wallet)).shards;
    const pulledCards = rollBoosterPack(packId);
    const pulledIds = pulledCards.map((c) => c.id);

    // One atomic transaction: claiming the signature (PRIMARY KEY) and granting the cards
    // succeed or fail together, so a replayed/racing request can never be rewarded twice.
    try {
      await sql.transaction([
        sql`INSERT INTO players (wallet_address) VALUES (${wallet}) ON CONFLICT (wallet_address) DO NOTHING`,
        sql`INSERT INTO pack_purchases (tx_signature, wallet_address, pack_id, rewarded_card_ids)
            VALUES (${txSignature}, ${wallet}, ${packId}, ${pulledIds})`,
        // Up to 2 copies of a card are kept, every copy beyond that becomes shards.
        ...grantCardStatements(wallet, pulledIds),
      ]);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') {
        return NextResponse.json({ error: 'Transaction already claimed' }, { status: 409 });
      }
      throw err;
    }

    await bumpCounter(wallet, 'packs_opened').catch((e) => console.error('achievement counter failed', e));
    const collection = await readCollection(wallet);

    const eco = await readEconomy(wallet);
    return NextResponse.json({
      pulledCards,
      collection,
      shards: eco.shards,
      shardsGained: Math.max(0, eco.shards - shardsBefore),
    });
  } catch (err) {
    console.error('packs/open failed', err);
    return NextResponse.json({ error: 'Could not verify the purchase. Try again.' }, { status: 502 });
  }
}
