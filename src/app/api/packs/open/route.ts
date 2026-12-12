import { NextRequest, NextResponse } from 'next/server';
import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { sql } from '@/lib/db';
import { BOOSTER_PACKS, rollBoosterPack } from '@/data/packs';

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

  const connection = new Connection(rpcUrl, 'confirmed');
  const parsedTx = await connection.getParsedTransaction(txSignature, {
    maxSupportedTransactionVersion: 0,
    commitment: 'confirmed',
  });

  if (!parsedTx || parsedTx.meta?.err) {
    return NextResponse.json({ error: 'Transaction not found or failed on-chain' }, { status: 400 });
  }

  const expectedLamports = BigInt(Math.round(pack.priceSol * LAMPORTS_PER_SOL));
  const treasuryPubkey = new PublicKey(treasuryAddress).toBase58();

  const transferOk = parsedTx.transaction.message.instructions.some((ix) => {
    if ('parsed' in ix && ix.program === 'system' && ix.parsed?.type === 'transfer') {
      const info = ix.parsed.info;
      const sentLamports = BigInt(info?.lamports ?? 0);
      return (
        info?.source === wallet &&
        info?.destination === treasuryPubkey &&
        sentLamports >= expectedLamports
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