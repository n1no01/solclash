import React from 'react';
import { ELEMENT_COLOR } from '@/lib/elements';
import { factionOf } from '@/lib/faction';

/** A small coloured dot and the faction name. Renders nothing for an unknown faction. */
export function FactionBadge({ faction, className = '' }: { faction: string | null | undefined; className?: string }) {
  const f = factionOf(faction);
  if (!f) return null;
  const color = ELEMENT_COLOR[f.element];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold ${className}`}
      style={{ borderColor: `${color}66`, background: `${color}1f`, color }}
      title={f.line}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      {f.name}
    </span>
  );
}
