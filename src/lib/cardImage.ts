/**
 * Card images are NOT stored in this repo. They live in Cloudflare R2 and are served from a CDN URL.
 *
 * Set NEXT_PUBLIC_CARD_IMAGES_URL (Vercel env + .env.local), e.g.
 *   https://pub-xxxxxxxx.r2.dev            (images in the bucket root)
 *   https://pub-xxxxxxxx.r2.dev/cards      (images in a "cards" folder)
 * The file name comes from `image` in src/data/cards.ts (e.g. '/cards/inferno-dragon.png').
 *
 * Without the variable the path from cards.ts is used as is (nothing is shipped in /public,
 * so you will see the placeholder art).
 * After REPLACING an existing image, set NEXT_PUBLIC_CARD_IMAGES_VERSION (e.g. 2) to bypass caches.
 */
const BASE = (process.env.NEXT_PUBLIC_CARD_IMAGES_URL ?? '').trim().replace(/\/+$/, '');
const VERSION = process.env.NEXT_PUBLIC_CARD_IMAGES_VERSION;

export function cardImageUrl(image: string): string {
  if (!image) return '';
  if (!BASE) return image;
  const file = image.split('/').pop() ?? image;
  return `${BASE}/${file}${VERSION ? `?v=${encodeURIComponent(VERSION)}` : ''}`;
}
