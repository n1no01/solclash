import { NextRequest, NextResponse } from 'next/server';
import { ACTIONS_CORS_HEADERS, challengePlayUrl, findChallengePlayer } from '@/lib/actions';

/** The blink button calls this; the answer sends the player to the game with the challenge open. No transaction is involved. */
export async function POST(_req: NextRequest, ctx: { params: Promise<{ player: string }> }) {
  const { player } = await ctx.params;
  const p = await findChallengePlayer(decodeURIComponent(player));
  if (!p) {
    return NextResponse.json({ message: 'This player has no active deck to challenge.' }, { status: 404, headers: ACTIONS_CORS_HEADERS });
  }
  return NextResponse.json(
    { type: 'external-link', externalLink: challengePlayUrl(p.handle), message: 'Opening SolClash…' },
    { headers: ACTIONS_CORS_HEADERS }
  );
}

export const OPTIONS = () => new NextResponse(null, { status: 204, headers: ACTIONS_CORS_HEADERS });
