'use client';

import React, { useState } from 'react';
import { Card } from '@/components/Card';
import { rollFreePack } from '@/data/freePack';
import { flipSfx, sfx } from '@/lib/sound';

/** A pack to open with a tap on every card. In the guest flow it only shows what a free pack feels like. */
export function RewardReveal({ onAllFlipped }: { onAllFlipped?: () => void }) {
  const [cards] = useState(() => rollFreePack());
  const [flipped, setFlipped] = useState<boolean[]>(() => cards.map(() => false));

  const flip = (i: number) => {
    if (flipped[i]) return;
    sfx(flipSfx(cards[i].rarity));
    const next = flipped.map((f, idx) => (idx === i ? true : f));
    setFlipped(next);
    if (next.every(Boolean)) onAllFlipped?.();
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 justify-items-center">
        {cards.map((c, i) => (
          <button
            key={`${c.id}-${i}`}
            onClick={() => flip(i)}
            aria-label={flipped[i] ? c.name : `Reveal card ${i + 1}`}
            className="cursor-pointer rounded-xl"
          >
            <Card
              card={c}
              size="sm"
              faceDown={!flipped[i]}
              className={`!w-[34vw] max-w-40 !h-auto aspect-[28/40] sm:!w-28 ${flipped[i] ? 'card-pop' : 'hover:-translate-y-1 transition'}`}
            />
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-zinc-400">
        {flipped.every(Boolean) ? 'That is what a free pack feels like.' : 'Tap each card to reveal it.'}
      </p>
    </div>
  );
}
