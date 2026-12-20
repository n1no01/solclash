'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { ARENA_ELEMENTS, arenaBackgroundsAvailable, arenaImageUrl } from '@/lib/arenaImage';
import { useSettings } from '@/lib/settings';
import type { ElementType } from '@/types/game';

/**
 * Painted scene behind the arena. One element per match (random unless `element` is given).
 * It is dimmed, so numbers and cards stay readable, and it fades in once loaded.
 * If the image is missing or the setting is off, nothing is drawn and the plain arena shows.
 */
export function useArenaElement(element?: ElementType): ElementType | null {
  // The random pick is only made in the browser (never while the page is prerendered), once per arena.
  const [box] = useState<{ v: ElementType | null }>(() => ({ v: null }));
  const picked = useSyncExternalStore(
    () => () => {},
    () => (box.v ??= ARENA_ELEMENTS[Math.floor(Math.random() * ARENA_ELEMENTS.length)]),
    () => null
  );
  return element ?? picked;
}

export function ArenaBackground({ element }: { element: ElementType | null }) {
  const settings = useSettings();
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const el = element;

  if (!el || !arenaBackgroundsAvailable || !settings.arenaBg || state === 'failed') return null;

  return (
    <div aria-hidden="true" className="absolute inset-0">
      <picture>
        <source media="(orientation: landscape)" srcSet={arenaImageUrl(el, 'landscape')} />
        <img
          key={el}
          src={arenaImageUrl(el, 'portrait')}
          alt=""
          decoding="async"
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        />
      </picture>
      {/* Dimming: strong in the middle where the lanes are, lighter at the edges so the scene still shows. */}
      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.35),transparent_75%)]" />
    </div>
  );
}
