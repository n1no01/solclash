/** Central place for site-wide facts used by metadata and the legal pages. */
export const SITE_NAME = 'SolClash';
export const SITE_TAGLINE = 'Three-lane card battler on Solana';
export const SITE_DESCRIPTION =
  'Build a deck, place up to three cards per round and win the lanes. SolClash is a free-to-try Solana card battler with ranked PvP, booster packs and crafting. Currently in public beta on Solana devnet.';

/** Public URL of the site. Set NEXT_PUBLIC_SITE_URL to your domain, e.g. https://solclash.xyz */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'http://localhost:3000'
).replace(/\/+$/, '');

/** Who runs the game. Set NEXT_PUBLIC_OPERATOR_NAME (your name or company) and NEXT_PUBLIC_CONTACT_EMAIL. */
export const OPERATOR_NAME = process.env.NEXT_PUBLIC_OPERATOR_NAME || 'the SolClash developer';
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
export const OPERATOR_COUNTRY = 'Bosnia and Herzegovina';

export const LEGAL_UPDATED = 'December 15, 2026';
