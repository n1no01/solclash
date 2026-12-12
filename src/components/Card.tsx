'use client';

import React, { useState } from 'react';
import { BoardCard, CardData } from '@/types/game';
import { Shield, Sparkles } from 'lucide-react';

interface CardProps {
  card: CardData | BoardCard;
  isSelected?: boolean;
  onClick?: () => void;
  onHover?: (card: CardData | BoardCard | null) => void;
  size?: 'sm' | 'md' | 'lg';
}

const ELEMENT_STYLES: Record<
  string,
  { bg: string; border: string; badge: string; glow: string }
> = {
  FIRE: {
    bg: 'from-rose-950/90 via-red-950/80 to-zinc-950',
    border: 'border-rose-500/60',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    glow: 'shadow-rose-950/50',
  },
  WATER: {
    bg: 'from-sky-950/90 via-cyan-950/80 to-zinc-950',
    border: 'border-cyan-400/60',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
    glow: 'shadow-cyan-950/50',
  },
  EARTH: {
    bg: 'from-emerald-950/90 via-stone-900/85 to-zinc-950',
    border: 'border-emerald-500/60',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    glow: 'shadow-emerald-950/50',
  },
  WIND: {
    bg: 'from-teal-950/90 via-slate-900/85 to-zinc-950',
    border: 'border-teal-300/60',
    badge: 'bg-teal-500/20 text-teal-200 border-teal-300/30',
    glow: 'shadow-teal-950/50',
  },
  LIGHT: {
    bg: 'from-amber-950/90 via-yellow-950/75 to-zinc-950',
    border: 'border-amber-300/70',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    glow: 'shadow-amber-950/50',
  },
  DARK: {
    bg: 'from-purple-950/90 via-fuchsia-950/75 to-zinc-950',
    border: 'border-purple-400/60',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
    glow: 'shadow-purple-950/50',
  },
};

const RARITY_BADGE: Record<string, string> = {
  COMMON: 'bg-zinc-800 text-zinc-300 border-zinc-600/50',
  RARE: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  EPIC: 'bg-purple-500/20 text-purple-300 border-purple-400/50',
  LEGENDARY:
    'bg-gradient-to-r from-amber-500/25 to-yellow-500/25 text-amber-200 border-amber-400/60 shadow-[0_0_12px_rgba(251,191,36,0.25)]',
};

export const Card: React.FC<CardProps> = ({
  card,
  isSelected,
  onClick,
  onHover,
  size = 'md',
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgError = failedSrc === card.image;

  const currentAtk = 'currentAtk' in card ? card.currentAtk : card.atk;
  const isBoosted = currentAtk > card.atk;
  const hasShield = 'hasShield' in card && card.hasShield;
  const isDestroyed = 'isDestroyed' in card && card.isDestroyed;

  const style = ELEMENT_STYLES[card.element] ?? ELEMENT_STYLES.DARK;

  const sizeClasses = {
    sm: 'w-28 h-40 p-1.5 rounded-xl',
    md: 'w-36 h-52 md:w-40 md:h-56 p-2 rounded-2xl',
    lg: 'w-64 h-88 p-2.5 rounded-2xl',
  }[size];

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => onHover?.(card)}
      className={`group relative bg-gradient-to-b ${style.bg} border ${style.border} ${style.glow}
        ${sizeClasses} flex flex-col justify-between select-none transition-all duration-200 backdrop-blur-md
        ${onClick ? 'cursor-pointer' : ''}
        ${
          isSelected
            ? 'ring-2 ring-amber-300 -translate-y-2.5 scale-[1.03] shadow-[0_12px_30px_rgba(251,191,36,0.28)]'
            : onClick
              ? 'hover:-translate-y-1.5 hover:border-white/40'
              : ''
        }
        ${isDestroyed ? 'opacity-25 grayscale scale-95' : 'opacity-100'}
      `}
    >
      {/* Top Header: Name & Shield */}
      <div className="flex items-center justify-between gap-1.5 bg-black/55 border border-white/10 rounded-lg px-2 py-1">
        <span
          className={`font-bold text-white truncate ${
            size === 'lg' ? 'text-sm' : size === 'md' ? 'text-xs' : 'text-[11px]'
          }`}
        >
          {card.name}
        </span>
        {hasShield && (
          <span className="flex items-center justify-center rounded-md bg-cyan-500/20 border border-cyan-400/40 p-0.5 shrink-0" title="Shield Active">
            <Shield className={`${size === 'lg' ? 'w-4 h-4' : 'w-3 h-3'} text-cyan-300`} />
          </span>
        )}
      </div>

      {/* Artwork Window */}
      <div className="relative flex-1 my-1.5 rounded-xl overflow-hidden bg-black/60 border border-white/10 flex items-center justify-center">
        {!imgError && card.image ? (
          <img
            src={card.image}
            alt={card.name}
            onError={() => setFailedSrc(card.image)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-white/25 gap-1">
            <Sparkles className={size === 'lg' ? 'w-12 h-12' : 'w-7 h-7'} />
            <span className="text-[10px] font-semibold tracking-widest uppercase">
              {card.element}
            </span>
          </div>
        )}

        {/* Effect Tag */}
        {card.effect.type !== 'NONE' && (
          <span
            className={`absolute bottom-1.5 left-1.5 rounded-md border font-bold tracking-wide uppercase backdrop-blur-sm ${
              style.badge
            } ${size === 'lg' ? 'text-[11px] px-2 py-0.5' : 'text-[9px] px-1.5 py-0.5'}`}
          >
            {card.effect.type.replace('_', ' ')}
          </span>
        )}

        {/* Rarity Tag on lg */}
        {size === 'lg' && (
          <span
            className={`absolute top-1.5 right-1.5 rounded-md border font-bold text-[10px] px-2 py-0.5 uppercase ${
              RARITY_BADGE[card.rarity]
            }`}
          >
            {card.rarity}
          </span>
        )}
      </div>

      {/* Bottom Stats Bar: Element + ATK */}
      <div className="flex items-center justify-between bg-black/65 border border-white/10 rounded-lg px-2.5 py-1">
        <span
          className={`font-semibold tracking-wider uppercase text-zinc-400 ${
            size === 'lg' ? 'text-[11px]' : 'text-[9px]'
          }`}
        >
          {card.element}
        </span>
        <div className="flex items-baseline gap-1 font-mono font-black">
          <span className="text-[9px] text-zinc-500">ATK</span>
          <span
            className={`${
              isBoosted ? 'text-emerald-400' : 'text-white'
            } ${size === 'lg' ? 'text-lg' : size === 'md' ? 'text-sm' : 'text-xs'}`}
          >
            {currentAtk}
          </span>
        </div>
      </div>
    </div>
  );
};