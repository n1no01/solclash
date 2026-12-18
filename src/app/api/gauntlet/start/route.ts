import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { GAUNTLET_DAILY_RUNS } from '@/data/gauntlet';
import { loadRun, makeOffer, runsToday, stateResponse } from '@/lib/gauntlet';

export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  if (await loadRun(wallet)) {
    return NextResponse.json({ error: 'You already have a run in progress.' }, { status: 409 });
  }
  if ((await runsToday(wallet)) >= GAUNTLET_DAILY_RUNS) {
    return NextResponse.json({ error: `You can start ${GAUNTLET_DAILY_RUNS} Gauntlet runs per day.` }, { status: 429 });
  }

  try {
    await sql`
      INSERT INTO gauntlet_runs (wallet_address, status, offer)
      VALUES (${wallet}, 'draft', ${JSON.stringify(makeOffer([]))}::jsonb)`;
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return NextResponse.json({ error: 'You already have a run in progress.' }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json(await stateResponse(wallet));
}
