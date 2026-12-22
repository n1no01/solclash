import { NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/site';

/** Public. Describes the SolClash NFT collection for wallets and marketplaces. */
export async function GET() {
  return NextResponse.json(
    {
      name: 'SolClash Cards',
      symbol: 'SOLCLASH',
      description: 'Foil cards from SolClash, a three-lane card battler on Solana. Import a card back into the game at solclash.xyz.',
      image: `${SITE_URL}/nft-collection.webp`,
      external_url: SITE_URL,
    },
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } }
  );
}
