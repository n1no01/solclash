import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { cardById } from '@/lib/pvp';
import { assetAddressFor, nftConfigured, NFT_MINT_FEE_SOL } from '@/lib/nft';
import { feeLamports, releaseReservations, treasury } from '../_shared';

const MAX_OPEN = 5;

/**
 * Step 1 of turning a foil card into an NFT: the card is set aside (so it cannot be used or sold twice)
 * and the browser is told what to pay. Body: { cardId }.
 */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  if (!nftConfigured()) return NextResponse.json({ error: 'NFT cards are not switched on yet.' }, { status: 503 });

  const body = await req.json().catch(() => null);
  const card = typeof body?.cardId === 'string' ? cardById(body.cardId) : undefined;
  if (!card) return NextResponse.json({ error: 'Unknown card.' }, { status: 400 });

  await releaseReservations(wallet);
  const open = await sql`SELECT count(*)::int AS n FROM nft_cards WHERE minter = ${wallet} AND status = 'reserved'`;
  if (Number(open[0]?.n) >= MAX_OPEN) {
    return NextResponse.json({ error: 'Finish or cancel your open NFT orders first.' }, { status: 429 });
  }

  const id = randomUUID();
  const asset = assetAddressFor(id);
  const done = await sql`
    WITH lock AS (
      UPDATE player_cards SET quantity = quantity - 1, foil = (quantity - 1) > 0
      WHERE wallet_address = ${wallet} AND card_id = ${card.id} AND foil AND quantity > 0
        AND quantity - 1 >= COALESCE((
          SELECT max(c) FROM (
            SELECT count(*) AS c FROM decks d, unnest(d.card_ids) AS x
            WHERE d.wallet_address = ${wallet} AND x = ${card.id} GROUP BY d.id
          ) t), 0)
      RETURNING 1
    )
    INSERT INTO nft_cards (id, asset, card_id, minter) SELECT ${id}, ${asset}, ${card.id}, ${wallet} FROM lock
    RETURNING id`;

  if (done.length === 0) {
    const row = await sql`SELECT quantity, foil FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${card.id}`;
    const msg = !row[0] || Number(row[0].quantity) === 0
      ? `You do not own ${card.name}.`
      : !row[0].foil
        ? `Only foil cards can become NFTs. Make ${card.name} foil first.`
        : `${card.name} is used in one of your decks. Take it out of the deck first.`;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({ id, feeLamports: feeLamports().toString(), feeSol: NFT_MINT_FEE_SOL, treasury: treasury() });
}
