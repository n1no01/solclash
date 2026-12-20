import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { nftConfigured, readAsset } from '@/lib/nft';
import { readCollection, readEconomy } from '@/lib/collection';
import { BASE58_RE } from '../../_shared';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Import step 2: the NFT is burned, so the card goes into the game. The status change and the card
 * are one statement, so this can never pay out twice. Body: { asset }.
 */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  if (!nftConfigured()) return NextResponse.json({ error: 'NFT cards are not switched on yet.' }, { status: 503 });

  const body = await req.json().catch(() => null);
  const asset = typeof body?.asset === 'string' ? body.asset.trim() : '';
  if (!BASE58_RE.test(asset)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });

  try {
    const rows = await sql`SELECT card_id, status, importer FROM nft_cards WHERE asset = ${asset}`;
    const row = rows[0];
    if (!row || row.importer !== wallet) return NextResponse.json({ error: 'Nothing to import.' }, { status: 404 });
    if (row.status === 'imported') return NextResponse.json({ error: 'This NFT was already imported.' }, { status: 409 });

    let live = true;
    for (let i = 0; i < 5 && live; i++) {
      if (i > 0) await sleep(1000);
      live = (await readAsset(asset)).live;
    }
    if (live) return NextResponse.json({ error: 'The NFT is still in your wallet. Approve the transaction first.' }, { status: 409 });

    const done = await sql`
      WITH claim AS (
        UPDATE nft_cards SET status = 'imported', updated_at = now()
        WHERE asset = ${asset} AND importer = ${wallet} AND status = 'burning'
        RETURNING card_id
      ), add AS (
        INSERT INTO player_cards (wallet_address, card_id, quantity, foil)
        SELECT ${wallet}, card_id, 1, TRUE FROM claim
        ON CONFLICT (wallet_address, card_id) DO UPDATE SET quantity = player_cards.quantity + 1, foil = TRUE
        RETURNING 1
      )
      SELECT (SELECT count(*) FROM add)::int AS added`;
    if (Number(done[0]?.added ?? 0) === 0) return NextResponse.json({ error: 'This NFT was already imported.' }, { status: 409 });

    return NextResponse.json({ cardId: String(row.card_id), collection: await readCollection(wallet), economy: await readEconomy(wallet) });
  } catch (err) {
    console.error('nft import confirm failed', err);
    return NextResponse.json({ error: 'Could not finish the import. Press the button again.' }, { status: 502 });
  }
}
