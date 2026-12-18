import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { GAUNTLET_DECK_SIZE } from '@/data/gauntlet';
import { loadRun, makeOffer, newFight, saveRun, stateResponse } from '@/lib/gauntlet';

export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { index?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const run = await loadRun(wallet);
  if (!run || run.status !== 'draft') {
    return NextResponse.json({ error: 'There is no draft in progress.' }, { status: 404 });
  }
  const i = Number(body.index);
  const cardId = Number.isInteger(i) ? run.offer[i] : undefined;
  if (!cardId) return NextResponse.json({ error: 'Pick one of the offered cards.' }, { status: 400 });

  const picks = [...run.picks, cardId];
  const ok =
    picks.length >= GAUNTLET_DECK_SIZE
      ? await saveRun(run, { status: 'battle', picks, offer: [], match: newFight(picks, 1) })
      : await saveRun(run, { status: 'draft', picks, offer: makeOffer(picks), match: null });
  if (!ok) return NextResponse.json({ error: 'That pick was already made. Reload and try again.' }, { status: 409 });
  return NextResponse.json(await stateResponse(wallet));
}
