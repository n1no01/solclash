import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { findChallengePlayer } from '@/lib/actions';

/** Resolves ?name= (username or wallet) from a challenge link to a player the signed-in user can fight. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const name = req.nextUrl.searchParams.get('name') ?? '';
  const p = await findChallengePlayer(name);
  if (!p) return NextResponse.json({ error: 'That player has no active deck to challenge.' }, { status: 404 });
  if (p.wallet === wallet) return NextResponse.json({ error: 'This is your own challenge link. Share it with a friend!' }, { status: 400 });
  return NextResponse.json({
    opponent: { wallet: p.wallet, name: p.name, bot: false, deckName: p.deckName, rating: p.rating, wins: p.wins, losses: p.losses },
  });
}
