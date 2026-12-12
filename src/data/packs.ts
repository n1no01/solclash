import { CARDS_DATABASE } from './cards';
import { CardData, Rarity } from '@/types/game';

export interface BoosterPackConfig {
  id: 'standard' | 'elite';
  name: string;
  priceSol: number;
  cardCount: number;
  description: string;
  guaranteedSlots: Array<{
    allowedRarities: Rarity[];
    weights: Record<Rarity, number>;
  }>;
}

export const BOOSTER_PACKS: BoosterPackConfig[] = [
  {
    id: 'standard',
    name: 'SolClash Standard Pack',
    priceSol: 0.05,
    cardCount: 5,
    description: '5 cards per pack: 4 Common cards + 1 Rare or higher guaranteed.',
    guaranteedSlots: [
      { allowedRarities: ['COMMON'], weights: { COMMON: 100, RARE: 0, EPIC: 0, LEGENDARY: 0 } },
      { allowedRarities: ['COMMON'], weights: { COMMON: 100, RARE: 0, EPIC: 0, LEGENDARY: 0 } },
      { allowedRarities: ['COMMON'], weights: { COMMON: 100, RARE: 0, EPIC: 0, LEGENDARY: 0 } },
      { allowedRarities: ['COMMON'], weights: { COMMON: 100, RARE: 0, EPIC: 0, LEGENDARY: 0 } },
      {
        allowedRarities: ['RARE', 'EPIC', 'LEGENDARY'],
        weights: { COMMON: 0, RARE: 75, EPIC: 20, LEGENDARY: 5 },
      },
    ],
  },
  {
    id: 'elite',
    name: 'SolClash Overlord Pack',
    priceSol: 0.15,
    cardCount: 5,
    description: '5 cards per pack: 3 Rare+ cards and boosted Epic & Legendary drop rates.',
    guaranteedSlots: [
      { allowedRarities: ['COMMON', 'RARE'], weights: { COMMON: 40, RARE: 60, EPIC: 0, LEGENDARY: 0 } },
      { allowedRarities: ['COMMON', 'RARE'], weights: { COMMON: 40, RARE: 60, EPIC: 0, LEGENDARY: 0 } },
      { allowedRarities: ['RARE', 'EPIC'], weights: { COMMON: 0, RARE: 70, EPIC: 30, LEGENDARY: 0 } },
      { allowedRarities: ['EPIC', 'LEGENDARY'], weights: { COMMON: 0, RARE: 0, EPIC: 75, LEGENDARY: 25 } },
      { allowedRarities: ['EPIC', 'LEGENDARY'], weights: { COMMON: 0, RARE: 0, EPIC: 65, LEGENDARY: 35 } },
    ],
  },
];

function pickWeightedRarity(allowed: Rarity[], weights: Record<Rarity, number>): Rarity {
  const pool = allowed.map((r) => ({ rarity: r, weight: Math.max(0, weights[r] ?? 0) }));
  const total = pool.reduce((acc, item) => acc + item.weight, 0);
  if (total <= 0) return allowed[0];

  let roll = Math.random() * total;
  for (const item of pool) {
    roll -= item.weight;
    if (roll <= 0) return item.rarity;
  }
  return allowed[allowed.length - 1];
}

export function rollBoosterPack(packId: 'standard' | 'elite'): CardData[] {
  const pack = BOOSTER_PACKS.find((p) => p.id === packId) ?? BOOSTER_PACKS[0];
  const pulled: CardData[] = [];

  for (const slot of pack.guaranteedSlots) {
    const rarity = pickWeightedRarity(slot.allowedRarities, slot.weights);
    const candidates = CARDS_DATABASE.filter((c) => c.rarity === rarity);
    const pool = candidates.length > 0 ? candidates : CARDS_DATABASE;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    pulled.push(chosen);
  }

  return pulled;
}