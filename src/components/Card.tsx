'use client';

import React, { useState } from 'react';
import { BoardCard, CardData } from '@/types/game';
import { BellOff, Crosshair, Droplet, Flame, HeartPulse, Link2, Megaphone, Shield, Skull, Sparkles, TrendingDown, TrendingUp, Undo2 } from 'lucide-react';
import { cardImageUrl } from '@/lib/cardImage';

interface CardProps {
  card: CardData | BoardCard;
  isSelected?: boolean;
  onClick?: () => void;
  onHover?: (card: CardData | BoardCard | null) => void;
  size?: 'sm' | 'md' | 'lg' | 'board' | 'hand';
  /** Visual state used by the battle animation. */
  anim?: 'deploy' | 'active' | 'hit' | 'destroyed' | null;
  faceDown?: boolean;
  /** A foil card gets a holographic finish. It changes nothing in the game. */
  foil?: boolean;
  className?: string;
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

/** Short effect text for the tag on a card: the name, plus the number when the effect has one. */
export function effectTag(card: CardData | BoardCard): string {
  const { type, value } = card.effect;
  const name = type === 'BOOST_ALL' ? 'BOOST' : type === 'DESTROY_OPP' ? 'DESTROY' : type;
  const hasNumber = value > 0 && type !== 'SHIELD';
  return hasNumber ? `${name} ${value}` : name;
}

/** Icons for the effect chip on small hand cards: easier to read at that size than text. */
const EFFECT_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  BOOST_ALL: TrendingUp,
  DESTROY_OPP: Skull,
  PIERCE: Crosshair,
  HEAL: HeartPulse,
  DRAIN: Droplet,
  SHIELD: Shield,
  WEAKEN: TrendingDown,
  SYNERGY: Link2,
  REFLECT: Undo2,
  RALLY: Megaphone,
  SILENCE: BellOff,
  COMEBACK: Flame,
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
  anim = null,
  faceDown = false,
  foil = false,
  className = '',
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = cardImageUrl(card.image);
  const imgError = failedSrc === imgSrc;

  const currentAtk = 'currentAtk' in card ? card.currentAtk : card.atk;
  const isBoosted = currentAtk > card.atk;
  const hasShield = 'hasShield' in card && card.hasShield;

  const style = ELEMENT_STYLES[card.element] ?? ELEMENT_STYLES.DARK;

  const sizeClasses = {
    sm: 'w-28 h-40 p-1.5 rounded-xl',
    md: 'w-36 h-52 md:w-40 md:h-56 p-2 rounded-2xl',
    lg: 'w-64 h-88 p-2.5 rounded-2xl',
    // Scale with the viewport height so the whole arena fits on one screen.
    board: 'p-1.5 rounded-xl',
    hand: 'p-1 rounded-lg',
  }[size];
  const dynamicSize: React.CSSProperties | undefined =
    size === 'board'
      ? { width: 'var(--board-w)', aspectRatio: '9.5 / 13.3' }
      : size === 'hand'
        ? { width: 'var(--hand-w)', aspectRatio: '6.8 / 9.5' }
        : undefined;
  
  const animClass = anim
    ? { deploy: 'card-deploy', active: 'card-active', hit: 'card-hit', destroyed: 'card-destroyed' }[anim]
    : '';

  if (faceDown) {
    return (
      <div
        style={dynamicSize}
        className={`${sizeClasses} ${className} relative border border-violet-400/40 bg-gradient-to-br from-violet-950 via-zinc-950 to-emerald-950 flex items-center justify-center ${animClass}`}
      >
        <div className="absolute inset-1.5 rounded-lg border border-white/10 bg-[repeating-linear-gradient(45deg,rgba(139,92,246,0.12)_0_6px,transparent_6px_12px)]" />
        <Sparkles className="w-7 h-7 text-violet-300/60 relative" />
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      title={card.name}
      onMouseEnter={() => onHover?.(card)}
      style={dynamicSize}
      className={`${animClass} ${className} ${foil ? 'card-foil' : ''} group relative bg-gradient-to-b ${style.bg} border ${style.border} ${style.glow}
        ${sizeClasses} flex flex-col justify-between select-none transition-all duration-200 backdrop-blur-md
        ${onClick ? 'cursor-pointer' : ''}
        ${
          isSelected
            ? 'z-20 ring-2 ring-amber-300 -translate-y-2.5 scale-[1.03] shadow-[0_12px_30px_rgba(251,191,36,0.28)]'
            : onClick
              ? 'hover:-translate-y-1.5 hover:border-white/40'
              : ''
        }
      `}
    >
      {/* Header: only the large card shows the full name up front (it wraps, never cut off).
          Smaller cards leave the room to the artwork and reveal the name on hover. */}
      {size === 'lg' && (
        <div className="flex items-start justify-between gap-1.5 bg-black/55 border border-white/10 rounded-lg px-2 py-1">
          <span className="font-bold text-white text-sm leading-tight break-words">{card.name}</span>
          {hasShield && (
            <span className="flex items-center justify-center rounded-md bg-cyan-500/20 border border-cyan-400/40 p-0.5 shrink-0" title="Shield Active">
              <Shield className="w-4 h-4 text-cyan-300" />
            </span>
          )}
        </div>
      )}

      {/* Artwork Window */}
      <div className={`relative flex-1 ${size === 'lg' ? 'my-1.5' : 'mb-1'} rounded-xl overflow-hidden bg-black/60 border border-white/10 flex items-center justify-center`}>
        {!imgError && imgSrc ? (
          <img
            src={imgSrc}
            alt={card.name}
            onError={() => setFailedSrc(imgSrc)}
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


        {/* Name on hover (smaller cards). Wraps over the artwork, so long names stay readable. */}
        {size !== 'lg' && (
          <span
            className={`pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/90 via-black/70 to-transparent px-1.5 pt-1 pb-3 font-bold text-white leading-tight text-center break-words opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 ${
              size === 'md' ? 'text-xs' : size === 'sm' ? 'text-[11px]' : 'text-[10px]'
            }`}
          >
            {card.name}
          </span>
        )}
        {size !== 'lg' && hasShield && (
          <span className="absolute top-1 right-1 z-20 flex items-center justify-center rounded-md bg-cyan-500/30 border border-cyan-400/50 p-0.5" title="Shield Active">
            <Shield className="w-3 h-3 text-cyan-200" />
          </span>
        )}

        {/* Effect tag. Hand cards are small, so they show an icon and the number. */}
        {card.effect.type !== 'NONE' && (size === 'hand' || size === 'board') && (() => {
          const Icon = EFFECT_ICON[card.effect.type];
          const hasNumber = card.effect.value > 0 && card.effect.type !== 'SHIELD';
          return (
            <span
              title={effectTag(card)}
              className={`${size === 'board' ? 'hidden phone:flex' : 'flex'} absolute bottom-0.5 right-0.5 items-center gap-0.5 rounded-md border font-black text-[10px] leading-none px-1 py-0.5 backdrop-blur-sm ${style.badge}`}
            >
              {Icon && <Icon className="w-3 h-3" />}
              {hasNumber && card.effect.value}
            </span>
          );
        })()}
        {card.effect.type !== 'NONE' && size !== 'hand' && (
          <span
            className={`${size === 'board' ? 'phone:hidden' : ''} absolute rounded-md border font-bold tracking-wide uppercase backdrop-blur-sm whitespace-nowrap ${
              style.badge
            } ${
              size === 'lg'
                ? 'bottom-1.5 left-1.5 text-[11px] px-2 py-0.5'
                : 'bottom-1.5 left-1.5 text-[9px] px-1.5 py-0.5'
            }`}
          >
            {effectTag(card)}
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
      <div className={`flex items-center justify-between gap-1 bg-black/65 border border-white/10 rounded-lg py-1 ${size === 'md' || size === 'lg' ? 'px-2.5 gap-2' : 'px-1.5'}`}>
        <span
          className={`${size === 'hand' ? 'hidden' : size === 'board' ? 'phone:hidden' : ''} font-semibold tracking-wider uppercase text-zinc-400 ${
            size === 'lg' ? 'text-[11px]' : 'text-[9px]'
          }`}
        >
          {card.element}
        </span>
        <div className="flex items-baseline gap-1 font-mono font-black">
          <span className={`text-[9px] text-zinc-500 ${size === 'hand' || size === 'board' || size === 'sm' ? 'hidden' : ''}`}>ATK</span>
          <span
            className={`${
              isBoosted ? 'text-emerald-400' : 'text-white'
            } ${size === 'lg' ? 'text-lg' : size === 'md' || size === 'board' || size === 'hand' ? 'text-sm' : 'text-xs'}`}
          >
            {currentAtk}
          </span>
        </div>
      </div>
      {foil && <span aria-hidden="true" className="card-foil-layer" />}
    </div>
  );
};
