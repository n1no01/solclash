import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { FINAL_CHAPTER } from '@/data/story';
import { loadProgress, stateResponse } from '@/lib/story';

/** Saves the ending. Needs the last level of the final chapter to be won. The player can change it later. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as { ending?: unknown };
  const endings = FINAL_CHAPTER?.endings ?? [];
  const ending = endings.find((e) => e.id === body.ending);
  if (!FINAL_CHAPTER || !ending) return NextResponse.json({ error: 'Unknown ending.' }, { status: 400 });
  const last = FINAL_CHAPTER.levels[FINAL_CHAPTER.levels.length - 1];
  const progress = await loadProgress(wallet);
  if ((progress[last.id]?.stars ?? 0) === 0) {
    return NextResponse.json({ error: 'Win the final level first.' }, { status: 403 });
  }
  await sql`
    INSERT INTO story_endings (wallet_address, ending) VALUES (${wallet}, ${ending.id})
    ON CONFLICT (wallet_address) DO UPDATE SET ending = EXCLUDED.ending, chosen_at = now()`;
  // A history of every ending ever chosen, for achievements. Never blocks the choice.
  await sql`
    INSERT INTO story_ending_seen (wallet_address, ending) VALUES (${wallet}, ${ending.id})
    ON CONFLICT DO NOTHING`.catch((e) => console.error('ending history failed', e));
  return NextResponse.json(await stateResponse(wallet));
}
