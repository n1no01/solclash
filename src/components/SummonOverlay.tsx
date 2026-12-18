'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CardData } from '@/types/game';
import { Card } from '@/components/Card';
import { SUMMON_VIDEOS } from '@/data/summonVideos';
import { ELEMENT_COLOR } from '@/lib/elements';
import { fxOn } from '@/lib/settings';
import { sfx } from '@/lib/sound';

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

interface Ember {
  x: number;
  dx: number;
  size: number;
  dur: number;
  delay: number;
}

/**
 * The full screen scene for a Legendary card: the screen darkens, rings of the card's element collapse into one point,
 * a pillar of light rises, a shockwave hits, and the card appears with its name. A tap anywhere continues.
 */
export function SummonOverlay({ card, onClose }: { card: CardData; onClose: () => void }) {
  const color = ELEMENT_COLOR[card.element];
  const root = useRef<HTMLDivElement>(null);
  const [canClose, setCanClose] = useState(false);
  const [videoOk, setVideoOk] = useState(true);
  const video = SUMMON_VIDEOS[card.id];
  const [embers] = useState<Ember[]>(() =>
    Array.from({ length: 30 }, () => ({
      x: Math.random() * 100,
      dx: (Math.random() * 2 - 1) * 60,
      size: 2 + Math.random() * 4,
      dur: 2.4 + Math.random() * 2.6,
      delay: Math.random() * 3,
    }))
  );

  useEffect(() => {
    sfx('summon');
    const boom = setTimeout(() => {
      sfx('summonBoom');
      const el = root.current;
      if (fxOn('shake') && el && typeof el.animate === 'function') {
        const frames: Keyframe[] = Array.from({ length: 10 }, (_, i) => {
          const k = 1 - i / 10;
          return { transform: `translate(${(Math.random() * 2 - 1) * 12 * k}px, ${(Math.random() * 2 - 1) * 12 * k}px)` };
        });
        frames.push({ transform: 'translate(0, 0)' });
        el.animate(frames, { duration: 600, easing: 'ease-out' });
        try {
          navigator.vibrate?.([50, 40, 90]);
        } catch {
          /* optional */
        }
      }
    }, 1450);
    const unlock = setTimeout(() => setCanClose(true), 500);
    return () => {
      clearTimeout(boom);
      clearTimeout(unlock);
    };
  }, []);

  const close = () => canClose && onClose();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (canClose && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [canClose, onClose]);

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`Legendary card summoned: ${card.name}`}
      onClick={close}
      className="fixed inset-0 z-[70] overflow-hidden cursor-pointer select-none"
      style={{ ['--c' as string]: color, ['--rc' as string]: color }}
    >
      <div className="summon-bg" />
      {video && videoOk && (
        <video
          className="summon-video"
          src={video}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoOk(false)}
        />
      )}
      <div className="summon-rays" />
      {[0, 1, 2].map((i) => (
        <span key={i} className="summon-ring" style={{ ['--i' as string]: i }} />
      ))}
      <div className="summon-beam" />
      {embers.map((e, i) => (
        <span
          key={i}
          className="summon-ember"
          style={{
            left: `${e.x}%`,
            width: e.size,
            height: e.size,
            animationDuration: `${e.dur}s`,
            animationDelay: `${e.delay}s`,
            ['--dx' as string]: `${e.dx}px`,
          }}
        />
      ))}
      <span className="summon-shock" />
      <div className="summon-flash" />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-4">
        <div className="summon-card rarity-glow scale-[0.82] sm:scale-100">
          <Card card={card} size="lg" />
        </div>
        <div className="summon-title text-center">
          <p className="summon-rarity font-black text-sm" style={{ color }}>
            Legendary
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-black text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)]">{card.name}</h2>
          <p className="mt-1 text-sm text-zinc-300">
            {cap(card.element)} · {card.atk} ATK · {card.effect.description}
          </p>
        </div>
      </div>

      <p className="summon-hint absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs text-zinc-400">
        Tap to continue
      </p>
    </div>
  );
}

/**
 * Lets a pack screen play the scene before it turns a Legendary card over.
 * `play` returns false when the scene is switched off (or the device wants less motion): then flip the card at once.
 */
export function useSummon() {
  const [scene, setScene] = useState<{ card: CardData; after: () => void } | null>(null);
  const play = useCallback((card: CardData, after: () => void) => {
    if (!fxOn('summon')) return false;
    setScene({ card, after });
    return true;
  }, []);
  const overlay = scene ? (
    <SummonOverlay
      card={scene.card}
      onClose={() => {
        const after = scene.after;
        setScene(null);
        after();
      }}
    />
  ) : null;
  return { play, overlay };
}
