'use client';

import React, { useState } from 'react';
import { INTRO_SLIDES } from '@/data/lore';
import { ArrowLeft, ArrowRight, BookOpen, Gem, Gift, Heart, Layers, Swords, Trophy, X } from 'lucide-react';

const SLIDES = [
  ...INTRO_SLIDES.map((s) => ({ icon: BookOpen, title: s.title, text: s.text })),
  {
    icon: Layers,
    title: 'Three lanes, five cards in hand',
    text: 'Every round you pick up to three cards from your hand and place each one in a lane. Tap a card, then tap a lane. Double-tap a card to place it in the first free lane. The enemy deploys its cards in the lanes across from yours.',
  },
  {
    icon: Swords,
    title: 'Effects first, then clashes',
    text: 'The lanes resolve from left to right. In each lane the card effects fire first (heal, drain, weaken, destroy and so on), then the two cards clash. The card with the higher ATK wins the lane, and the difference in ATK is dealt to the loser’s life points.',
  },
  {
    icon: Swords,
    title: 'Element advantage',
    text: 'In a clash, a card gets +15% ATK against the element it beats. Every element beats one and loses to one, in a circle: Fire beats Wind, Wind beats Light, Light beats Dark, Dark beats Earth, Earth beats Water and Water beats Fire. Direct strikes into an empty lane are not affected, and the lane text tells you when an edge decided the clash.',
  },
  {
    icon: Heart,
    title: 'Drain the life points',
    text: 'Both players start with 8000 life points. If a lane is empty, the card across from it hits the opponent directly. A match lasts at most 6 rounds. Reduce your opponent to 0, or have more life points when round 6 ends.',
  },
  {
    icon: Gem,
    title: 'Build, collect, craft',
    text: 'You start with 12 different cards. Build decks of 20 with at most 2 copies of a card. Packs give you new cards. Copies beyond your second turn into shards, and shards craft the Common, Rare and Epic cards you are missing.',
  },
  {
    icon: Trophy,
    title: 'Ranked and free packs',
    text: 'Connect your wallet and sign in to play ranked matches against other players’ decks or practice bots. Every 5 ranked wins earns a free pack, up to 3 per week.',
  },
];

export function TutorialModal({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  const Icon = slide.icon;
  const last = i === SLIDES.length - 1;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label="How to play">
      <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="text-sm text-zinc-400">
            How to play · {i + 1} of {SLIDES.length}
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div key={i} className="banner-in space-y-4 min-h-[13rem]">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 text-zinc-950 flex items-center justify-center">
            <Icon className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black tracking-tight">{slide.title}</h2>
          <p className="text-zinc-300 leading-relaxed">{slide.text}</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden>
            {SLIDES.map((_, idx) => (
              <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-6 bg-cyan-300' : 'w-1.5 bg-white/20'}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {i > 0 && (
              <button
                onClick={() => setI(i - 1)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}
            <button
              onClick={() => (last ? onClose() : setI(i + 1))}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-black bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-300 text-zinc-950 hover:brightness-110 cursor-pointer"
            >
              {last ? (
                <>
                  <Gift className="w-4 h-4" />
                  Let&apos;s play
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
