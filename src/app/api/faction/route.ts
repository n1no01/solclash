import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { FACTION_COOLDOWN_DAYS, isFactionKey } from '@/lib/faction';

/** My faction and the date I can change it. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const rows = await sql`
    SELECT faction, faction_changed_at + make_interval(days => ${FACTION_COOLDOWN_DAYS}) AS next
    FROM players WHERE wallet_address = ${wallet}`;
  const r = rows[0];
  const next = r?.faction && r.next ? new Date(r.next as string) : null;
  return NextResponse.json({
    faction: (r?.faction as string | null) ?? null,
    changeableAt: next && next.getTime() > Date.now() ? next.toISOString() : null,
  });
}

/** Pick or change my faction. The first pick is free of cooldown; after that it can change once every 30 days. */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { faction?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  if (!isFactionKey(body.faction)) return NextResponse.json({ error: 'Unknown faction.' }, { status: 400 });

  try {
    const rows = await sql`
      UPDATE players
      SET faction = ${body.faction},
          faction_changed_at = CASE WHEN faction IS DISTINCT FROM ${body.faction} THEN now() ELSE faction_changed_at END
      WHERE wallet_address = ${wallet}
        AND (faction IS NULL OR faction = ${body.faction}
             OR faction_changed_at IS NULL
             OR faction_changed_at < now() - make_interval(days => ${FACTION_COOLDOWN_DAYS}))
      RETURNING faction`;
    if (rows.length === 0) {
      const cur = await sql`
        SELECT faction_changed_at + make_interval(days => ${FACTION_COOLDOWN_DAYS}) AS next
        FROM players WHERE wallet_address = ${wallet}`;
      if (cur.length === 0) return NextResponse.json({ error: 'Open the game once before choosing a faction.' }, { status: 404 });
      const next = new Date(cur[0].next as string);
      return NextResponse.json({ error: `You can change your faction again on ${next.toISOString().slice(0, 10)}.` }, { status: 429 });
    }
    return NextResponse.json({ faction: rows[0].faction });
  } catch (err) {
    console.error('faction update failed', err);
    return NextResponse.json({ error: 'Could not save the faction. Try again.' }, { status: 500 });
  }
}
