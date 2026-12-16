import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { claimBonus, claimQuest, readQuests } from '@/lib/quests';
import { readEconomy } from '@/lib/collection';

/** Body: { slot: 0 | 1 | 2 } for a quest, or { bonus: true } for the all-three bonus pack. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const body = await req.json().catch(() => null);

  let ok = false;
  if (body?.bonus === true) ok = await claimBonus(wallet);
  else if (Number.isInteger(body?.slot) && body.slot >= 0 && body.slot <= 2) ok = await claimQuest(wallet, body.slot);
  else return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });

  if (!ok) return NextResponse.json({ error: 'Nothing to collect right now.' }, { status: 409 });
  return NextResponse.json({ ...(await readQuests(wallet)), economy: await readEconomy(wallet) });
}
