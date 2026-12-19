import type { ElementType } from '@/types/game';

/**
 * Arena backgrounds are NOT stored in this repo. They live in Cloudflare R2 next to the card images.
 *
 * Folder in the bucket: arena-backgrounds, with 12 files:
 *   fire-portrait.webp   fire-landscape.webp   (and the same for water, earth, wind, light, dark)
 *
 * Where the folder is found:
 *   1. NEXT_PUBLIC_ARENA_IMAGES_URL, e.g. https://pub-xxxxxxxx.r2.dev/arena-backgrounds
 *   2. otherwise the same host as NEXT_PUBLIC_CARD_IMAGES_URL, plus /arena-backgrounds
 * Without either, no background is shown and the arena keeps its plain dark look.
 * After REPLACING an image, set NEXT_PUBLIC_ARENA_IMAGES_VERSION (e.g. 2) to bypass caches.
 */
function resolveBase(): string {
  const own = (process.env.NEXT_PUBLIC_ARENA_IMAGES_URL ?? '').trim().replace(/\/+$/, '');
  if (own) return own;
  const cards = (process.env.NEXT_PUBLIC_CARD_IMAGES_URL ?? '').trim();
  if (!cards) return '';
  try {
    return `${new URL(cards).origin}/arena-backgrounds`;
  } catch {
    return '';
  }
}

const BASE = resolveBase();
const VERSION = process.env.NEXT_PUBLIC_ARENA_IMAGES_VERSION;

export const ARENA_ELEMENTS: ElementType[] = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'];

export const arenaBackgroundsAvailable = BASE !== '';

export function arenaImageUrl(element: ElementType, shape: 'portrait' | 'landscape'): string {
  return `${BASE}/${element.toLowerCase()}-${shape}.webp${VERSION ? `?v=${encodeURIComponent(VERSION)}` : ''}`;
}
