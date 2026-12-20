import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { claimAchievement, claimAllAchievements, readAchievements } from '@/lib/achievements';
import { readEconomy } from '@/lib/collection';

/** Body: { id: string } or { all: true }. Pays the reward once, and only if the achievement is really finished. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const body = await req.json().catch(() => null);
  if (body?.all === true) {
    const n = await claimAllAchievements(wallet);
    if (n === 0) return NextResponse.json({ error: 'Nothing to collect right now.' }, { status: 409 });
    return NextResponse.json({ ...(await readAchievements(wallet)), economy: await readEconomy(wallet), collected: n });
  }
  if (typeof body?.id !== 'string' || body.id.length > 40) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });

  const ok = await claimAchievement(wallet, body.id);
  if (!ok) return NextResponse.json({ error: 'Nothing to collect right now.' }, { status: 409 });
  return NextResponse.json({ ...(await readAchievements(wallet)), economy: await readEconomy(wallet) });
}
