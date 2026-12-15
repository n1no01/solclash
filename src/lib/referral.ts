import { createHash, randomInt } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { sql } from '@/lib/db';
import { REFERRAL } from '@/data/referral';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L

function newCode(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function validCode(code: unknown): code is string {
  return typeof code === 'string' && /^[A-Z2-9]{8}$/.test(code);
}

/** The player's own code (created on first use). */
export async function ensureReferralCode(wallet: string): Promise<string> {
  const cur = await sql`SELECT referral_code FROM players WHERE wallet_address = ${wallet}`;
  const existing = cur[0]?.referral_code as string | null | undefined;
  if (existing) return existing;
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    try {
      const r = await sql`
        UPDATE players SET referral_code = ${code}
        WHERE wallet_address = ${wallet} AND referral_code IS NULL
        RETURNING referral_code`;
      if (r.length > 0) return r[0].referral_code as string;
      const again = await sql`SELECT referral_code FROM players WHERE wallet_address = ${wallet}`;
      if (again[0]?.referral_code) return again[0].referral_code as string;
    } catch {
      /* unique collision: try another code */
    }
  }
  throw new Error('Could not create a referral code');
}

/** Hash of the caller's network address. The raw IP is never stored. */
export function ipHash(req: NextRequest): string | null {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (!ip) return null;
  const secret = process.env.AUTH_SECRET ?? '';
  return createHash('sha256').update(`${ip}|${secret}|ref`).digest('hex').slice(0, 32);
}

export type ClaimResult = { ok: true } | { ok: false; reason: string };

/** Links a new player to the player who invited them. Every check is enforced here, on the server. */
export async function claimReferral(wallet: string, code: string, hash: string | null): Promise<ClaimResult> {
  const owner = await sql`SELECT wallet_address FROM players WHERE referral_code = ${code}`;
  const referrer = owner[0]?.wallet_address as string | undefined;
  if (!referrer) return { ok: false, reason: 'This invite link is not valid.' };
  if (referrer === wallet) return { ok: false, reason: 'You cannot use your own invite link.' };

  // One atomic statement: the account must be new, unplayed and not yet referred; the network must
  // not already have too many accounts; and the invite chain must not loop back (A invites B invites A).
  const r = await sql`
    UPDATE players SET referred_by = ${referrer}, referred_at = now(), referral_ip_hash = ${hash}
    WHERE wallet_address = ${wallet}
      AND referred_by IS NULL
      AND ranked_finished = 0
      AND created_at > now() - make_interval(hours => ${REFERRAL.claimWindowHours})
      AND (SELECT referred_by FROM players WHERE wallet_address = ${referrer}) IS DISTINCT FROM ${wallet}
      AND (${hash}::text IS NULL OR (SELECT count(*) FROM players WHERE referral_ip_hash = ${hash}) < ${REFERRAL.maxPerNetwork})
    RETURNING wallet_address`;
  if (r.length > 0) return { ok: true };
  return { ok: false, reason: 'Invite links work only for new accounts that have not played yet.' };
}

/**
 * Called after a ranked match ends normally (not a forfeit). Counts the match and, when the invited
 * player reaches the required number, credits the inviter once. Returns true if a referral was credited.
 */
export async function onRankedMatchFinished(wallet: string): Promise<boolean> {
  const done = await sql`
    UPDATE players SET ranked_finished = ranked_finished + 1,
      referral_qualified_at = CASE
        WHEN referred_by IS NOT NULL AND referral_qualified_at IS NULL AND ranked_finished + 1 >= ${REFERRAL.matchesToQualify}
        THEN now() ELSE referral_qualified_at END
    WHERE wallet_address = ${wallet}
    RETURNING referred_by, referral_qualified_at, ranked_finished`;
  const row = done[0];
  // Credit only on the exact match that qualified (the timestamp was set a moment ago).
  if (!row?.referred_by || Number(row.ranked_finished) !== REFERRAL.matchesToQualify) return false;
  if (!row.referral_qualified_at) return false;
  const credited = await sql`
    UPDATE players SET
      referral_count = referral_count + 1,
      free_packs = free_packs + CASE WHEN (referral_count + 1) % ${REFERRAL.freePackEvery} = 0 THEN 1 ELSE 0 END,
      overlord_packs = overlord_packs + CASE WHEN (referral_count + 1) % ${REFERRAL.overlordEvery} = 0 THEN 1 ELSE 0 END
    WHERE wallet_address = ${row.referred_by as string} AND referral_count < ${REFERRAL.maxReferrals}
    RETURNING referral_count`;
  return credited.length > 0;
}

export async function readReferral(wallet: string) {
  const code = await ensureReferralCode(wallet);
  const me = await sql`SELECT referral_count, referred_by FROM players WHERE wallet_address = ${wallet}`;
  const pend = await sql`
    SELECT count(*)::int AS n FROM players WHERE referred_by = ${wallet} AND referral_qualified_at IS NULL`;
  const count = Number(me[0]?.referral_count ?? 0);
  return {
    code,
    qualified: count,
    pending: Number(pend[0]?.n ?? 0),
    referred: Boolean(me[0]?.referred_by),
    nextFree: REFERRAL.freePackEvery - (count % REFERRAL.freePackEvery),
    nextOverlord: REFERRAL.overlordEvery - (count % REFERRAL.overlordEvery),
    capped: count >= REFERRAL.maxReferrals,
  };
}
