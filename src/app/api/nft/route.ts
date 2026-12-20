import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { explorerUrl, nftConfigured, NFT_MINT_FEE_SOL, readAsset } from '@/lib/nft';

/** The NFT cards this player made, and whether each one is still in their wallet. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  if (!nftConfigured()) return NextResponse.json({ enabled: false, items: [] });

  const rows = await sql`
    SELECT id, asset, card_id, status, tx_signature FROM nft_cards
    WHERE (minter = ${wallet} AND status IN ('reserved', 'paid', 'minted', 'burning'))
       OR (importer = ${wallet} AND status = 'burning')
    ORDER BY created_at DESC LIMIT 50`;
  const items = await Promise.all(
    rows.map(async (r) => {
      const asset = String(r.asset);
      let held: boolean | null = null;
      let burned = false;
      if (r.status === 'minted' || r.status === 'burning') {
        try {
          const s = await readAsset(asset);
          burned = !s.live;
          held = s.live && s.owner === wallet;
        } catch {
          held = null;
        }
      }
      return { id: String(r.id), asset, cardId: String(r.card_id), status: String(r.status), txSignature: r.tx_signature ? String(r.tx_signature) : null, held, burned, explorer: explorerUrl(asset) };
    })
  );
  return NextResponse.json({ enabled: true, feeSol: NFT_MINT_FEE_SOL, items });
}
