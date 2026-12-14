import { CARDS_DATABASE } from './cards';
import type { CardData, Rarity } from '@/types/game';

export const FREE_PACK = {
  name: 'Free Reward Pack',
  description: '4 cards: 3 Common and 1 Common or Rare. Earned from ranked wins.',
  slots: [
    { COMMON: 100, RARE: 0 },
    { COMMON: 100, RARE: 0 },
    { COMMON: 100, RARE: 0 },
    { COMMON: 75, RARE: 25 },
  ] as Array<{ COMMON: number; RARE: number }>,
};

/** Free packs only ever contain Common and Rare cards. */
export function rollFreePack(): CardData[] {
  return FREE_PACK.slots.map((slot) => {
    const rarity: Rarity = Math.random() * 100 < slot.RARE ? 'RARE' : 'COMMON';
    const pool = CARDS_DATABASE.filter((c) => c.rarity === rarity);
    const list = pool.length > 0 ? pool : CARDS_DATABASE.filter((c) => c.rarity === 'COMMON');
    return list[Math.floor(Math.random() * list.length)];
  });
}
