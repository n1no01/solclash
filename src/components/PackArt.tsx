import React from 'react';

type PackId = 'standard' | 'elite';

const THEME: Record<
  PackId,
  { a: string; b: string; c: string; accent: string; label: string; sub: string; stars: number }
> = {
  standard: {
    a: '#4c1d95',
    b: '#1e1b4b',
    c: '#10b981',
    accent: '#a78bfa',
    label: 'STANDARD',
    sub: '4 Common · 1 Rare+',
    stars: 1,
  },
  elite: {
    a: '#7f1d1d',
    b: '#1c1917',
    c: '#f59e0b',
    accent: '#fbbf24',
    label: 'OVERLORD',
    sub: '3 Rare+ · Boosted Epic/Legendary',
    stars: 3,
  },
};

/** Booster pack wrapper drawn in SVG, with a moving foil shine. */
export function PackArt({
  id,
  className = '',
  shake = false,
}: {
  id: PackId;
  className?: string;
  shake?: boolean;
}) {
  const t = THEME[id];
  const uid = `pk-${id}`;
  return (
    <div className={`pack-art relative h-fit ${shake ? 'pack-shake' : ''} ${className}`}>
      <svg viewBox="0 0 200 290" className="block w-full h-auto drop-shadow-[0_18px_30px_rgba(0,0,0,0.6)]">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={t.a} />
            <stop offset="1" stopColor={t.b} />
          </linearGradient>
          <linearGradient id={`${uid}-foil`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={t.accent} />
            <stop offset="0.5" stopColor={t.c} />
            <stop offset="1" stopColor={t.accent} />
          </linearGradient>
          <radialGradient id={`${uid}-glow`} cx="50%" cy="45%" r="55%">
            <stop offset="0" stopColor={t.c} stopOpacity="0.55" />
            <stop offset="1" stopColor={t.c} stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${uid}-clip`}>
            <path d="M14 14 L186 14 L186 276 L14 276 Z" />
          </clipPath>
        </defs>

        {/* crimped top and bottom edges */}
        <path
          d="M10 10 h180 v10 h-180 z M10 270 h180 v10 h-180 z"
          fill={`url(#${uid}-foil)`}
          opacity="0.9"
        />
        <g stroke="#00000055" strokeWidth="1">
          {Array.from({ length: 36 }).map((_, i) => (
            <path key={i} d={`M${14 + i * 5} 10 v10 M${14 + i * 5} 270 v10`} />
          ))}
        </g>

        {/* body */}
        <rect x="10" y="20" width="180" height="250" fill={`url(#${uid}-bg)`} />
        <rect x="10" y="20" width="180" height="250" fill={`url(#${uid}-glow)`} />
        <g clipPath={`url(#${uid}-clip)`} opacity="0.35" stroke={t.accent} strokeWidth="1" fill="none">
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M-20 ${40 + i * 34} L220 ${i * 34 - 60}`} />
          ))}
        </g>
        <rect x="18" y="28" width="164" height="234" rx="8" fill="none" stroke={`url(#${uid}-foil)`} strokeWidth="2" />

        {/* emblem: bolt inside hexagon */}
        <g transform="translate(100 118)">
          <polygon
            points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26"
            fill="#00000066"
            stroke={`url(#${uid}-foil)`}
            strokeWidth="3"
          />
          <polygon
            points="6,-34 -18,6 -2,6 -8,34 18,-8 2,-8"
            fill={`url(#${uid}-foil)`}
          />
        </g>

        {/* title */}
        <text x="100" y="205" textAnchor="middle" fontSize="12" letterSpacing="5" fill="#ffffffaa" fontWeight="700">
          SOLCLASH
        </text>
        <text x="100" y="228" textAnchor="middle" fontSize="22" letterSpacing="3" fill={`url(#${uid}-foil)`} fontWeight="900">
          {t.label}
        </text>
        <text x="100" y="246" textAnchor="middle" fontSize="8.5" fill="#ffffff99">
          {t.sub}
        </text>
        <g fill={t.accent}>
          {Array.from({ length: t.stars }).map((_, i) => (
            <text key={i} x={100 + (i - (t.stars - 1) / 2) * 16} y="260" textAnchor="middle" fontSize="11">
              ★
            </text>
          ))}
        </g>
      </svg>
      <div className="pack-shine pointer-events-none absolute inset-[5%] overflow-hidden rounded-md" />
    </div>
  );
}
