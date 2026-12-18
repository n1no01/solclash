import { Card } from '@/components/Card';
import type { CardData } from '@/types/game';

const RANK: Record<string, number> = { COMMON: 0, RARE: 1, EPIC: 2, LEGENDARY: 3 };

/** The strongest cards first: rarity, then ATK. */
export function pickShowcase(cards: CardData[], n = 5): CardData[] {
  return [...cards].sort((a, b) => (RANK[b.rarity] ?? 0) - (RANK[a.rarity] ?? 0) || b.atk - a.atk).slice(0, n);
}

// The best card goes in the middle, the next ones to its sides.
const ORDER = [3, 1, 0, 2, 4];
const TILT = [-14, -7, 0, 7, 14];

/** A hand of cards fanned out. Shows 3 cards on small screens and 5 from the sm breakpoint. */
export function CardFan({ cards }: { cards: CardData[] }) {
  const ordered = ORDER.map((i) => cards[i]).filter((c): c is CardData => Boolean(c));
  // With fewer than five cards, keep the middle ones.
  const start = Math.floor((5 - ordered.length) / 2);
  return (
    <div className="relative flex justify-center items-end h-[17rem] sm:h-[19rem] pt-6 mb-8" aria-label="Featured cards">
      <div className="absolute inset-x-6 bottom-0 top-8 rounded-full bg-gradient-to-tr from-violet-600/35 to-cyan-400/25 blur-3xl" />
      {ordered.map((card, i) => {
        const slot = start + i;
        const mid = slot === 2;
        return (
          <div
            key={`${card.id}-${slot}`}
            className={`relative -mx-8 transition-transform duration-300 hover:-translate-y-3 hover:z-30 ${
              slot === 0 || slot === 4 ? 'hidden sm:block' : ''
            } ${mid ? 'z-20 scale-105 float-slow' : slot === 1 || slot === 3 ? 'z-10' : 'z-0'}`}
            style={{ rotate: `${TILT[slot]}deg`, translate: `0 ${Math.abs(slot - 2) * 14}px` }}
          >
            <Card card={card} size="md" />
          </div>
        );
      })}
    </div>
  );
}
