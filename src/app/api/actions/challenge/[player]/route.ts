import { NextRequest, NextResponse } from 'next/server';
import { ACTIONS_CORS_HEADERS, challengeIconUrl, findChallengePlayer } from '@/lib/actions';
import { SITE_URL } from '@/lib/site';

/**
 * Solana Action (blink): "Beat <player>'s deck".
 * GET describes the card shown in the post. The button is an external link that opens the game.
 * Nothing here moves funds or asks for a signature.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ player: string }> }) {
  const { player } = await ctx.params;
  const p = await findChallengePlayer(decodeURIComponent(player));
  if (!p) {
    return NextResponse.json({ message: 'This player has no active deck to challenge.' }, { status: 404, headers: ACTIONS_CORS_HEADERS });
  }
  const body = {
    type: 'action',
    icon: challengeIconUrl(p.handle),
    title: `Beat ${p.name}'s deck on SolClash`,
    description: `${p.name} is rated ${p.rating} (${p.wins}W / ${p.losses}L) with "${p.deckName}". Three lanes, six rounds, one winner. Free to play on Solana devnet.`,
    label: 'Accept the challenge',
    links: {
      actions: [
        {
          type: 'external-link',
          label: 'Accept the challenge',
          href: `${SITE_URL}/api/actions/challenge/${encodeURIComponent(p.handle)}/accept`,
        },
      ],
    },
  };
  return NextResponse.json(body, { headers: ACTIONS_CORS_HEADERS });
}

export const OPTIONS = () => new NextResponse(null, { status: 204, headers: ACTIONS_CORS_HEADERS });
