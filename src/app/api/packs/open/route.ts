import { NextRequest, NextResponse } from 'next/server';
import { createSolanaRpc, signature } from '@solana/kit';
import { sql } from '@/lib/db';
import { BOOSTER_PACKS, rollBoosterPack } from '@/data/packs';

const LAMPORTS_PER_SOL = 1_000_000_000n;

function toLamportsBigInt(solAmount: number): bigint {
  const whole = Math.trunc(solAmount);
  const frac = solAmount - whole;
  return BigInt(whole) * LAMPORTS_PER_SOL + BigInt(Math.round(frac * Number(LAMPORTS_PER_SOL)));
}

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

export async function POST(req: NextRequest) {
  const { wallet, packId, txSignature } = (await req.json()) as {
    wallet: string;
    packId: 'standard' | 'elite';
    txSignature: string;
  };

  if (!wallet || !packId || !txSignature) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const pack = BOOSTER_PACKS.find((p) => p.id === packId);
  if (!pack) {
    return NextResponse.json({ error: 'Invalid pack type' }, { status: 400 });
  }

  const alreadyUsed = await sql`
    SELECT tx_signature FROM pack_purchases WHERE tx_signature = ${txSignature}
  `;
  if (alreadyUsed.length > 0) {
    return NextResponse.json({ error: 'Transaction already claimed' }, { status: 409 });
  }

  const treasuryAddress = process.env.NEXT_PUBLIC_TREASURY_WALLET;
  const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';

  if (!treasuryAddress) {
    return NextResponse.json({ error: 'Treasury wallet not configured' }, { status: 500 });
  }

  const rpc = createSolanaRpc(rpcUrl);
  const txInfo = await rpc
    .getTransaction(signature(txSignature), {
      encoding: 'jsonParsed',
      maxSupportedTransactionVersion: 0,
      commitment: 'confirmed',
    })
    .send();

  if (!txInfo || txInfo.meta?.err) {
    return NextResponse.json({ error: 'Transaction not found or failed on-chain' }, { status: 400 });
  }

  const expectedLamports = toLamportsBigInt(pack.priceSol);
  const instructions = txInfo.transaction.message.instructions as unknown as readonly ParsedTransferInstruction[];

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
      { error: `Payment verification failed. Expected at least ${pack.priceSol} SOL to treasury.` },
      { status: 400 }
    );
  }

  const pulledCards = rollBoosterPack(packId);
  const pulledIds = pulledCards.map((c) => c.id);

  await sql`
    INSERT INTO players (wallet_address)
    VALUES (${wallet})
    ON CONFLICT (wallet_address) DO NOTHING
  `;

  for (const cardId of pulledIds) {
    await sql`
      INSERT INTO player_cards (wallet_address, card_id, quantity)
      VALUES (${wallet}, ${cardId}, 1)
      ON CONFLICT (wallet_address, card_id)
      DO UPDATE SET quantity = player_cards.quantity + 1
    `;
  }

  await sql`
    INSERT INTO pack_purchases (tx_signature, wallet_address, pack_id, rewarded_card_ids)
    VALUES (${txSignature}, ${wallet}, ${packId}, ${pulledIds})
  `;

  const collection = await sql`
    SELECT card_id, quantity FROM player_cards WHERE wallet_address = ${wallet}
  `;

  return NextResponse.json({ pulledCards, collection });
}