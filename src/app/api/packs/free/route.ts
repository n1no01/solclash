import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { rollFreePack } from '@/data/freePack';
import { rollBoosterPack } from '@/data/packs';
import { bumpCounter } from '@/lib/achievements';
import { grantCardStatements, readCollection, readEconomy } from '@/lib/collection';

/**
 * Opens one earned pack. Default: the free reward pack (ranked wins or invites, Common and Rare only).
 * Body { kind: 'overlord' }: an Overlord pack earned from invites.
 */
export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  const body = await req.json().catch(() => null);
  const overlord = body?.kind === 'overlord';
  const col = overlord ? 'overlord_packs' : 'free_packs';

  const before = await readEconomy(wallet);

  // Take the pack first: the conditional UPDATE guarantees a pack can be opened only once.
  const taken = overlord
    ? await sql`
        UPDATE players SET overlord_packs = overlord_packs - 1
        WHERE wallet_address = ${wallet} AND overlord_packs > 0
        RETURNING overlord_packs`
    : await sql`
        UPDATE players SET free_packs = free_packs - 1
        WHERE wallet_address = ${wallet} AND free_packs > 0
        RETURNING free_packs`;
  if (taken.length === 0) {
    return NextResponse.json(
      { error: overlord ? 'You have no Overlord packs.' : 'You have no free packs. Win ranked matches to earn them.' },
      { status: 400 }
    );
  }

  const giveBack = async () => {
    if (overlord) await sql`UPDATE players SET overlord_packs = overlord_packs + 1 WHERE wallet_address = ${wallet}`;
    else await sql`UPDATE players SET free_packs = free_packs + 1 WHERE wallet_address = ${wallet}`;
  };

  const pulledCards = overlord ? rollBoosterPack('elite') : rollFreePack();
  try {
    await sql.transaction(grantCardStatements(wallet, pulledCards.map((c) => c.id)));
  } catch (err) {
    // Give the pack back if the cards could not be granted.
    await giveBack();
    console.error('packs/free failed', col, err);
    return NextResponse.json({ error: 'Could not open the pack. Try again.' }, { status: 502 });
  }

  await bumpCounter(wallet, 'packs_opened').catch((e) => console.error('achievement counter failed', e));
  const collection = await readCollection(wallet);
  const eco = await readEconomy(wallet);
  return NextResponse.json({
    pulledCards,
    collection,
    economy: eco,
    shardsGained: Math.max(0, eco.shards - before.shards),
  });
}
