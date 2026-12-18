'use client';

import React, { useCallback, useRef, useState } from 'react';
import type { BattleStep } from '@/lib/BattleEngine';
import { impactOf } from '@/lib/fx';
import { fxOn } from '@/lib/settings';
import { sfx } from '@/lib/sound';

interface Part {
  dx: number;
  dy: number;
  size: number;
  dur: number;
  delay: number;
  spark: boolean;
}
interface Burst {
  id: number;
  x: number;
  y: number;
  color: string;
  level: 1 | 2 | 3;
  lethal: boolean;
  /** Colour flash, ring and particles (the Impact effects setting). */
  flash: boolean;
  parts: Part[];
}

const AMP = [0, 3, 6, 11];
const SHAKE_MS = [0, 200, 300, 460];
const ALPHA = ['', '55', '77', 'a0'];

/** Centre of a lane clash on screen: halfway between the enemy lane and your lane of the same column. */
function clashPoint(col: number) {
  const rect = (s: string) => document.querySelector(`[data-lane="${s}"]`)?.getBoundingClientRect();
  const f = rect(`foe-${col}`);
  const m = rect(`me-${col}`);
  if (!f || !m) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  return { x: (f.left + f.width / 2 + m.left + m.width / 2) / 2, y: (f.top + f.height / 2 + m.top + m.height / 2) / 2 };
}

/**
 * Hit feel for the battle screens: sound, screen shake, a colour flash in the element of the winning card,
 * particles, and a letterboxed slow motion look for the hit that ends the match.
 * Give `shakeEl` to the ArenaShell, and render `layer` inside it. Call `playStep` when a step lands.
 */
export function useImpactFx() {
  const shakeNode = useRef<HTMLDivElement | null>(null);
  const shakeEl = useCallback((el: HTMLDivElement | null) => {
    shakeNode.current = el;
  }, []);
  const idRef = useRef(0);
  const [bursts, setBursts] = useState<Burst[]>([]);

  const playStep = useCallback((step: BattleStep, lethal: boolean) => {
    const imp = impactOf(step);

    // Sound: heavier hits get their own sounds, small ones keep the old ones.
    if (lethal || imp.level === 3) sfx('slam');
    else if (imp.level === 2) sfx('impact');
    else if (step.playerLpDelta < 0) sfx('hurt');
    else if (step.aiLpDelta < 0) sfx('hit');
    else if (step.playerLpDelta > 0 || step.aiLpDelta > 0) sfx('heal');
    else sfx('clash');

    const level = (lethal ? 3 : imp.level) as 0 | 1 | 2 | 3;
    if (level === 0) return;

    if (fxOn('shake')) {
      const el = shakeNode.current;
      const amp = AMP[level];
      if (el && typeof el.animate === 'function') {
        const n = 9;
        const frames: Keyframe[] = Array.from({ length: n }, (_, i) => {
          const k = 1 - i / n;
          return { transform: `translate(${(Math.random() * 2 - 1) * amp * k}px, ${(Math.random() * 2 - 1) * amp * k}px)` };
        });
        frames.push({ transform: 'translate(0, 0)' });
        el.animate(frames, { duration: SHAKE_MS[level], easing: 'ease-out' });
      }
      try {
        navigator.vibrate?.(level === 3 ? [40, 30, 70] : level === 2 ? 30 : 12);
      } catch {
        /* vibration is optional */
      }
    }

    if (fxOn('impact') || (lethal && fxOn('slowmo'))) {
      const { x, y } = clashPoint(step.col);
      const count = lethal ? 46 : [0, 10, 18, 28][level];
      const parts: Part[] = Array.from({ length: count }, () => {
        const a = Math.random() * Math.PI * 2;
        const d = (40 + Math.random() * 90) * (0.7 + level * 0.35);
        return {
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d - 12,
          size: 2 + Math.random() * (2 + level * 1.5),
          dur: 450 + Math.random() * 550,
          delay: Math.random() * 70,
          spark: Math.random() < 0.35,
        };
      });
      const id = ++idRef.current;
      const showParts = fxOn('impact');
      setBursts((b) => [...b, { id, x, y, color: imp.color, level: level as 1 | 2 | 3, lethal: lethal && fxOn('slowmo'), flash: showParts, parts: showParts ? parts : [] }]);
      setTimeout(() => setBursts((b) => b.filter((v) => v.id !== id)), lethal ? 2400 : 1300);
    }
  }, []);

  const layer =
    bursts.length === 0 ? null : (
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            {b.flash && (
              <>
                <div
                  className="fx-flash"
                  style={{ background: `radial-gradient(circle at ${b.x}px ${b.y}px, ${b.color}${ALPHA[b.level]} 0%, transparent 58%)` }}
                />
                <span
                  className="fx-ring"
                  style={{ left: b.x, top: b.y, borderColor: b.color, ['--s' as string]: 1.6 + b.level * 0.9 }}
                />
              </>
            )}
            {b.lethal && (
              <>
                <div className="fx-lethal-white" />
                <div className="fx-vignette" />
                <div className="fx-bar fx-bar-top" />
                <div className="fx-bar fx-bar-bottom">
                  <span className="fx-bar-text">Final blow</span>
                </div>
              </>
            )}
            {b.parts.map((p, i) => (
              <span
                key={i}
                className="fx-particle"
                style={{
                  left: b.x,
                  top: b.y,
                  width: p.size,
                  height: p.size,
                  background: p.spark ? '#fff' : b.color,
                  boxShadow: `0 0 ${p.size * 2.5}px ${b.color}`,
                  animationDuration: `${p.dur}ms`,
                  animationDelay: `${p.delay}ms`,
                  ['--dx' as string]: `${p.dx}px`,
                  ['--dy' as string]: `${p.dy}px`,
                }}
              />
            ))}
          </React.Fragment>
        ))}
      </div>
    );

  return { playStep, shakeEl, layer };
}
