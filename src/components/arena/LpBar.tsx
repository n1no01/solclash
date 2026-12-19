import React from 'react';
import { Heart } from 'lucide-react';

export interface LpFloater {
  id: number | string;
  value: number;
}

/** A life bar. `compact` is the slim one used on phones held upright, where it sits next to the lanes. */
export function LpBar({
  label,
  lp,
  max,
  foe,
  floaters = [],
  compact = false,
}: {
  label: string;
  lp: number;
  max: number;
  foe: boolean;
  floaters?: LpFloater[];
  compact?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (lp / max) * 100));
  return (
    <div className={`relative flex items-center min-w-0 ${compact ? 'gap-2' : 'gap-3'}`}>
      <Heart
        className={`shrink-0 ${compact ? 'w-4 h-4' : 'hidden sm:block w-5 h-5'} ${foe ? 'text-rose-500 fill-rose-500' : 'text-emerald-400 fill-emerald-400'}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2 text-[11px] font-bold tracking-wider text-zinc-400">
          <span className="truncate">{label}</span>
          <span className={`font-mono font-black tabular-nums ${compact ? 'text-sm' : 'text-base'} ${foe ? 'text-rose-300' : 'text-emerald-300'}`}>
            {lp}
          </span>
        </div>
        <div className={`${compact ? 'h-2' : 'h-2.5'} rounded-full bg-white/10 overflow-hidden`}>
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              foe ? 'bg-gradient-to-r from-rose-600 to-orange-400' : 'bg-gradient-to-r from-emerald-500 to-teal-300'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      {floaters.map((f) => (
        <span
          key={f.id}
          className={`float-num absolute right-2 -top-1 font-black text-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${
            f.value < 0 ? 'text-red-400' : 'text-emerald-300'
          }`}
        >
          {f.value > 0 ? '+' : ''}
          {f.value}
        </span>
      ))}
    </div>
  );
}
