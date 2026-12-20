import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { burnInstructions, nftConfigured, readAsset } from '@/lib/nft';
import { MAX_COPIES_OWNED } from '@/data/economy';
import { BASE58_RE } from '../../_shared';

/**
 * Import step 1: checks that this wallet really holds the NFT, and returns the burn instruction
 * for the wallet to sign. The card is only added to the game after the NFT is gone (step 2).
 * Body: { asset }.
 */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  if (!nftConfigured()) return NextResponse.json({ error: 'NFT cards are not switched on yet.' }, { status: 503 });

  const body = await req.json().catch(() => null);
  const asset = typeof body?.asset === 'string' ? body.asset.trim() : '';
  if (!BASE58_RE.test(asset)) return NextResponse.json({ error: 'That is not a valid NFT address.' }, { status: 400 });

  try {
    const rows = await sql`SELECT card_id, status FROM nft_cards WHERE asset = ${asset}`;
    const row = rows[0];
    if (!row) return NextResponse.json({ error: 'This is not a SolClash card NFT.' }, { status: 404 });
    if (row.status === 'imported') return NextResponse.json({ error: 'This NFT was already imported.' }, { status: 409 });
    if (row.status !== 'minted' && row.status !== 'burning') return NextResponse.json({ error: 'This NFT is not ready to import.' }, { status: 409 });

    const state = await readAsset(asset);
    if (!state.live) return NextResponse.json({ error: 'This NFT no longer exists.' }, { status: 409 });
    if (!state.inCollection) return NextResponse.json({ error: 'This NFT is not from the SolClash collection.' }, { status: 400 });
    if (state.owner !== wallet) return NextResponse.json({ error: 'Your connected wallet does not hold this NFT.' }, { status: 403 });

    const have = await sql`SELECT quantity FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${row.card_id}`;
    if (Number(have[0]?.quantity ?? 0) >= MAX_COPIES_OWNED) {
      return NextResponse.json({ error: `You already own ${MAX_COPIES_OWNED} copies of this card. Importing would waste the NFT.` }, { status: 409 });
    }

    await sql`UPDATE nft_cards SET status = 'burning', importer = ${wallet}, updated_at = now() WHERE asset = ${asset} AND status IN ('minted', 'burning')`;
    return NextResponse.json({ asset, cardId: String(row.card_id), instructions: burnInstructions(wallet, asset) });
  } catch (err) {
    console.error('nft import prepare failed', err);
    return NextResponse.json({ error: 'Could not check the NFT. Try again.' }, { status: 502 });
  }
}
