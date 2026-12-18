import React from 'react';
import { Flame, Moon, Mountain, Sun, Waves, Wind } from 'lucide-react';
import { ELEMENT_BEATS, ELEMENT_BONUS } from '@/lib/BattleEngine';
import { ELEMENT_COLOR } from '@/lib/elements';
import type { ElementType } from '@/types/game';

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** Clockwise from the top. Each element beats the next one; the order is read from the game rules, not repeated here. */
const ORDER: ElementType[] = (() => {
  const out: ElementType[] = ['LIGHT'];
  while (out.length < 6) out.push(ELEMENT_BEATS[out[out.length - 1]]);
  return out;
})();

const ICON: Record<ElementType, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  FIRE: Flame,
  WATER: Waves,
  EARTH: Mountain,
  WIND: Wind,
  LIGHT: Sun,
  DARK: Moon,
};

const C = 320; // centre of the 640 x 640 drawing
const R = 224; // radius of the ring the elements sit on
const NODE = 50; // radius of an element badge
const rad = (deg: number) => (deg * Math.PI) / 180;
// Rounded: the server and the browser can differ in the last digits of sin and cos, which would break hydration.
const round = (n: number) => Math.round(n * 100) / 100;
const at = (deg: number, r = R) => ({ x: round(C + r * Math.cos(rad(deg))), y: round(C + r * Math.sin(rad(deg))) });
const pct = Math.round(ELEMENT_BONUS * 100);

/**
 * The six elements on a ring. An arrow from one element to the next means "beats": the card in front gets +15% ATK.
 */
export function ElementWheel({ className = '' }: { className?: string }) {
  const gap = ((NODE + 12) / R) * (180 / Math.PI); // degrees of the ring hidden behind a badge, plus a little air
  const label = ORDER.map((e, i) => `${cap(e)} beats ${cap(ORDER[(i + 1) % 6])}`).join(', ');

  return (
    <svg viewBox="0 0 640 640" className={className} role="img" aria-label={`Element matchup circle. ${label}. The winner gets ${pct} percent more ATK.`}>
      <defs>
        <radialGradient id="ew-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1a1530" />
          <stop offset="100%" stopColor="#07060f" />
        </radialGradient>
        <radialGradient id="ew-node" cx="50%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#1d1a2e" />
          <stop offset="100%" stopColor="#09080f" />
        </radialGradient>
        {ORDER.map((e, i) => {
          const from = at(-90 + i * 60 + gap);
          const to = at(-90 + (i + 1) * 60 - gap);
          return (
            <React.Fragment key={e}>
              <linearGradient id={`ew-g-${e}`} gradientUnits="userSpaceOnUse" x1={from.x} y1={from.y} x2={to.x} y2={to.y}>
                <stop offset="0%" stopColor={ELEMENT_COLOR[e]} />
                <stop offset="100%" stopColor={ELEMENT_COLOR[ORDER[(i + 1) % 6]]} />
              </linearGradient>
              <marker id={`ew-m-${e}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M0 0 L10 5 L0 10 L3 5 Z" fill={ELEMENT_COLOR[ORDER[(i + 1) % 6]]} />
              </marker>
            </React.Fragment>
          );
        })}
      </defs>

      <circle cx={C} cy={C} r={R + 8} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
      <circle cx={C} cy={C} r={R - 96} fill="url(#ew-core)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
      <text x={C} y={C - 2} textAnchor="middle" fontSize="27" fontWeight="900" letterSpacing="5" fill="#f4f1ff">
        SOLCLASH
      </text>
      <text x={C} y={C + 26} textAnchor="middle" fontSize="15" fill="#a1a1aa" letterSpacing="1">
        +{pct}% ATK for the winner
      </text>

      {ORDER.map((e, i) => {
        const a0 = -90 + i * 60 + gap;
        const a1 = -90 + (i + 1) * 60 - gap;
        const p0 = at(a0);
        const p1 = at(a1);
        const d = `M ${p0.x} ${p0.y} A ${R} ${R} 0 0 1 ${p1.x} ${p1.y}`;
        const mid = -90 + i * 60 + 30;
        const lp = at(mid, R + 34);
        let rot = mid + 90;
        if (rot > 90 && rot < 270) rot += 180; // keep the text upright on the lower half
        return (
          <g key={`arc-${e}`}>
            <path d={d} fill="none" stroke={`url(#ew-g-${e})`} strokeWidth="5" strokeLinecap="round" markerEnd={`url(#ew-m-${e})`} opacity="0.95" />
            <path d={d} fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" className="ew-flow" opacity="0.35" />
            <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" transform={`rotate(${rot} ${lp.x} ${lp.y})`} fontSize="19" fill="#b4b4be" letterSpacing="0.5">
              +{pct}% ATK
            </text>
          </g>
        );
      })}

      {ORDER.map((e, i) => {
        const { x, y } = at(-90 + i * 60);
        const Icon = ICON[e];
        const col = ELEMENT_COLOR[e];
        return (
          <g key={e} style={{ filter: `drop-shadow(0 0 14px ${col}66)` }}>
            <circle cx={x} cy={y} r={NODE} fill="url(#ew-node)" stroke={col} strokeWidth="3" />
            <Icon x={x - 15} y={y - 29} width={30} height={30} stroke={col} strokeWidth={1.8} />
            <text x={x} y={y + 25} textAnchor="middle" fontSize="17" fontWeight="800" letterSpacing="1.5" fill={col}>
              {e}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The same rules as plain text, for the list next to the circle. */
export const MATCHUPS = ORDER.map((e, i) => ({ winner: e, loser: ORDER[(i + 1) % 6] }));
