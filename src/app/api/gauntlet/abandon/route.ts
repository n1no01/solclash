import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { finishRun, loadRun, stateResponse } from '@/lib/gauntlet';

/** Gives up the run. The wins so far are paid, but the run does not come back. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const run = await loadRun(wallet);
  if (!run) return NextResponse.json({ error: 'There is no run to give up.' }, { status: 404 });
  const paid = await finishRun(run, run.wins, run.losses);
  if (paid === false) return NextResponse.json({ error: 'The run changed. Reload and try again.' }, { status: 409 });
  return NextResponse.json({ ...(await stateResponse(wallet)), reward: paid });
}
