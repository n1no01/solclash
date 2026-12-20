import { NextResponse } from 'next/server';
import { nftMetadata } from '@/lib/nft';

/** Public. Wallets and marketplaces read this to show the card. */
export async function GET(_req: Request, ctx: { params: Promise<{ cardId: string }> }) {
  const { cardId } = await ctx.params;
  const meta = nftMetadata(cardId);
  if (!meta) return NextResponse.json({ error: 'Unknown card.' }, { status: 404 });
  return NextResponse.json(meta, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
}
