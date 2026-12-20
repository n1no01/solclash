import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { explorerUrl, mintAsset, nftConfigured, readAsset } from '@/lib/nft';
import { readCollection, readEconomy } from '@/lib/collection';
import { BASE58_RE, feePaid } from '../_shared';

/**
 * Step 2: the fee was paid, now the NFT is created in the player's wallet.
 * Safe to call again with the same body if something failed half way: it never creates two NFTs.
 * Body: { id, txSignature }.
 */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  if (!nftConfigured()) return NextResponse.json({ error: 'NFT cards are not switched on yet.' }, { status: 503 });

  const body = await req.json().catch(() => null);
  const id = body?.id;
  const txSignature = body?.txSignature;
  if (typeof id !== 'string' || id.length > 60 || typeof txSignature !== 'string' || !BASE58_RE.test(txSignature)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  try {
    const rows = await sql`SELECT * FROM nft_cards WHERE id = ${id} AND minter = ${wallet}`;
    const row = rows[0];
    if (!row) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    const asset = String(row.asset);
    const done = async () =>
      NextResponse.json({
        asset,
        cardId: String(row.card_id),
        explorer: explorerUrl(asset),
        collection: await readCollection(wallet),
        economy: await readEconomy(wallet),
      });

    if (row.status === 'minted') return done();

    if (row.status === 'released') {
      return NextResponse.json(
        { error: `This order expired and the card was returned. If you already paid, keep this transaction id and contact support: ${txSignature}` },
        { status: 410 }
      );
    }

    if (row.status === 'reserved') {
      const used = await sql`SELECT 1 FROM pack_purchases WHERE tx_signature = ${txSignature}`;
      if (used.length > 0) return NextResponse.json({ error: 'Transaction already used.' }, { status: 409 });
      if (!(await feePaid(wallet, txSignature))) {
        return NextResponse.json({ error: 'Payment not found. Check that the fee was sent to the treasury, then try again.' }, { status: 400 });
      }
      try {
        const claimed = await sql`
          UPDATE nft_cards SET status = 'paid', tx_signature = ${txSignature}, updated_at = now()
          WHERE id = ${id} AND minter = ${wallet} AND status = 'reserved' RETURNING id`;
        if (claimed.length === 0) return NextResponse.json({ error: 'This order is already being processed.' }, { status: 409 });
      } catch (err) {
        if ((err as { code?: string }).code === '23505') return NextResponse.json({ error: 'Transaction already used.' }, { status: 409 });
        throw err;
      }
    } else if (row.status === 'paid') {
      if (row.tx_signature !== txSignature) return NextResponse.json({ error: 'Transaction does not match this order.' }, { status: 409 });
    } else {
      return NextResponse.json({ error: 'This order cannot be minted.' }, { status: 409 });
    }

    // The NFT address is fixed per order, so if it already exists a previous attempt got through.
    const state = await readAsset(asset);
    if (!state.live) await mintAsset(id, String(row.card_id), wallet);
    await sql`UPDATE nft_cards SET status = 'minted', updated_at = now() WHERE id = ${id} AND status IN ('paid', 'minted')`;
    return done();
  } catch (err) {
    console.error('nft mint failed', err);
    return NextResponse.json(
      { error: 'Your payment arrived but creating the NFT failed. Open "My NFTs and import" and press Finish. You will not be charged again.' },
      { status: 502 }
    );
  }
}
