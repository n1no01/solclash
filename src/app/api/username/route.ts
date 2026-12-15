import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { checkUsername, USERNAME_COOLDOWN_DAYS } from '@/lib/username';

/** Set or change my username. Unique (ignoring case), and it can be changed once every 7 days. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { username?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const check = checkUsername(body.username);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  try {
    const rows = await sql`
      UPDATE players
      SET username = ${check.name}, username_changed_at = now()
      WHERE wallet_address = ${wallet}
        AND (username_changed_at IS NULL OR username_changed_at < now() - make_interval(days => ${USERNAME_COOLDOWN_DAYS}))
      RETURNING username`;
    if (rows.length === 0) {
      const cur = await sql`
        SELECT username_changed_at + make_interval(days => ${USERNAME_COOLDOWN_DAYS}) AS next
        FROM players WHERE wallet_address = ${wallet}`;
      if (cur.length === 0) return NextResponse.json({ error: 'Open the game once before choosing a name.' }, { status: 404 });
      const next = new Date(cur[0].next as string);
      return NextResponse.json(
        { error: `You can change your name again on ${next.toISOString().slice(0, 10)}.` },
        { status: 429 }
      );
    }
    return NextResponse.json({ username: rows[0].username });
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return NextResponse.json({ error: 'That name is taken. Pick another one.' }, { status: 409 });
    }
    console.error('username update failed', err);
    return NextResponse.json({ error: 'Could not save the name. Try again.' }, { status: 500 });
  }
}
