import { sql } from '@/lib/db';
import { SITE_URL } from '@/lib/site';

/** CORS headers required by the Solana Actions spec so blink clients (X extension, dial.to, wallets) can call these endpoints. */
export const ACTIONS_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,Content-Encoding,Accept-Encoding,X-Action-Version,X-Blockchain-Ids',
  'Access-Control-Expose-Headers': 'X-Action-Version,X-Blockchain-Ids',
  'X-Action-Version': '2.1.3',
  'Content-Type': 'application/json',
};

export interface ChallengePlayer {
  wallet: string;
  /** Username, or the shortened wallet when none is set. */
  name: string;
  /** What goes into links: the username if it exists, else the wallet. */
  handle: string;
  rating: number;
  wins: number;
  losses: number;
  deckName: string;
}

/** Looks up a challengeable player by username (any case) or wallet. Only public data: name, rating, record, deck name. */
export async function findChallengePlayer(nameOrWallet: string): Promise<ChallengePlayer | null> {
  const key = nameOrWallet.trim();
  if (!key || key.length > 64) return null;
  const rows = await sql`
    SELECT p.wallet_address, p.username, p.rating, p.wins, p.losses, d.name AS deck_name
    FROM players p
    JOIN decks d ON d.wallet_address = p.wallet_address AND d.is_active AND cardinality(d.card_ids) = 20
    WHERE lower(p.username) = lower(${key}) OR p.wallet_address = ${key}
    LIMIT 1`;
  if (rows.length === 0) return null;
  const r = rows[0];
  const wallet = r.wallet_address as string;
  const username = (r.username as string | null) ?? null;
  return {
    wallet,
    name: username ?? `${wallet.slice(0, 4)}…${wallet.slice(-4)}`,
    handle: username ?? wallet,
    rating: Number(r.rating),
    wins: Number(r.wins),
    losses: Number(r.losses),
    deckName: r.deck_name as string,
  };
}

export const challengePageUrl = (handle: string) => `${SITE_URL}/challenge/${encodeURIComponent(handle)}`;
export const challengePlayUrl = (handle: string) => `${SITE_URL}/?challenge=${encodeURIComponent(handle)}`;
export const challengeIconUrl = (handle: string) => `${SITE_URL}/api/actions/challenge/${encodeURIComponent(handle)}/icon`;
