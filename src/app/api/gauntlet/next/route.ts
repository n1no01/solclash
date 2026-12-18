import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { loadRun, newFight, saveRun, stageOf, stateResponse } from '@/lib/gauntlet';

/** Starts the next fight after a win or a loss. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const run = await loadRun(wallet);
  if (!run || run.status !== 'between') {
    return NextResponse.json({ error: 'There is no fight waiting.' }, { status: 404 });
  }
  const ok = await saveRun(run, { status: 'battle', match: newFight(run.picks, stageOf(run)) });
  if (!ok) return NextResponse.json({ error: 'The fight already started. Reload and try again.' }, { status: 409 });
  return NextResponse.json(await stateResponse(wallet));
}
