'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/Card';
import { CARDS_DATABASE } from '@/data/cards';
import { FACTIONS, LORE_TAGLINE, STORY } from '@/data/lore';
import { CHAPTERS } from '@/data/story';
import { ELEMENT_COLOR } from '@/lib/elements';
import type { CardData } from '@/types/game';

const ORDER = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'] as const;
const RANK: Record<string, number> = { COMMON: 0, RARE: 1, EPIC: 2, LEGENDARY: 3 };

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={el} className={`lore-reveal ${seen ? 'lore-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const STYLES = `
.lore-reveal { opacity: 0; transform: translateY(24px); transition: opacity 0.9s ease, transform 0.9s ease; }
.lore-reveal.lore-in { opacity: 1; transform: none; }
@keyframes lore-spin { to { transform: rotate(360deg); } }
@keyframes lore-breathe { 0%,100% { opacity: .55; transform: scale(1); } 50% { opacity: .95; transform: scale(1.06); } }
.lore-ring { background: conic-gradient(#ff6b3d, #d4994f, #2dd4bf, #fcd34d, #a78bfa, #38bdf8, #ff6b3d); animation: lore-spin 40s linear infinite; }
.lore-core { animation: lore-breathe 5s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .lore-reveal { opacity: 1; transform: none; transition: none; }
  .lore-ring, .lore-core { animation: none !important; }
}
`;

const CRACKS = [
  'M100 4 L92 30 L104 52 L90 78 L98 100',
  'M196 100 L170 94 L152 108 L128 98 L100 100',
  'M100 196 L108 170 L94 150 L106 126 L100 100',
  'M4 100 L30 108 L48 92 L72 104 L100 100',
  'M170 30 L148 52 L130 46 L112 70 L100 100',
  'M30 170 L52 148 L46 130 L70 112 L100 100',
];

const clamp01 = (v: string) => `clamp(0, ${v}, 1)`;

function ShatterStage() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = node.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      node.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={box} className="relative h-[340dvh]" style={{ ['--p' as string]: 0 }}>
      <div className="sticky top-0 h-dvh overflow-hidden">
        {/* Scroll progress bar  */}
        <div
          className="fixed top-0 left-0 h-[2px] z-30 bg-gradient-to-r from-orange-400 via-violet-400 to-cyan-300 origin-left"
          style={{ width: 'calc(var(--p) * 100%)' }}
          aria-hidden
        />

        <Link href="/" className="absolute top-5 left-5 z-20 font-black tracking-[0.18em] text-white hover:text-violet-200 transition">
          SOLCLASH
        </Link>
        <Link href="/" className="absolute top-5 right-5 z-20 text-sm text-zinc-400 hover:text-white underline-offset-4 hover:underline">
          Back to game
        </Link>

        {/* Captions */}
        <div className="absolute inset-x-0 top-12 sm:top-16 z-10 px-6 text-center pointer-events-none">
          <div className="max-w-md mx-auto relative">
            <div style={{ opacity: `calc(${clamp01('calc((0.2 - var(--p)) * 12)')})` }}>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">The Shattered Cradle</h1>
              <p className="mt-2 text-sm sm:text-base text-zinc-300 leading-snug">One living heart of power held all six elements in perfect balance.</p>
            </div>
            <div className="absolute inset-x-0 top-0" style={{ opacity: `calc(${clamp01('calc((var(--p) - 0.62) * 10)')})` }}>
              <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">The Shattering</h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-300 leading-snug">The Source cracked, then it shattered, and its pieces fell across the world.</p>
            </div>
          </div>
        </div>

        {/* Ring & cracks */}
        <div
          className="absolute left-1/2 top-[65%] w-48 h-48 sm:w-64 sm:h-64 -ml-24 sm:-ml-32 -mt-24 sm:-mt-32"
          aria-hidden
          style={{
            opacity: clamp01('calc(1 - (var(--p) - 0.3) * 12)'),
            transform: 'scale(calc(1 + clamp(0, calc((var(--p) - 0.1) * 0.5), 0.12)))',
          }}
        >
          <div className="lore-ring absolute inset-0 rounded-full blur-2xl opacity-70" />
          <div className="lore-ring absolute inset-6 rounded-full" />
          <div className="lore-core absolute inset-14 rounded-full bg-zinc-950 shadow-[0_0_60px_20px_rgba(255,255,255,0.18)]" />
          <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full">
            {CRACKS.map((d, i) => (
              <path
                key={i}
                d={d}
                pathLength={1}
                fill="none"
                stroke="#fff"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: 1,
                  strokeDashoffset: `calc(1 - ${clamp01(`calc((var(--p) - ${0.08 + i * 0.02}) / 0.16)`)})`,
                  filter: 'drop-shadow(0 0 4px #fff)',
                }}
              />
            ))}
          </svg>
        </div>

        {/* Break flash */}
        <div
          className="absolute inset-0 bg-white pointer-events-none"
          style={{ opacity: `calc(${clamp01('calc(1 - (var(--p) - 0.3) * 14)')} * ${clamp01('calc((var(--p) - 0.26) * 25)')} * 0.55)` }}
          aria-hidden
        />

        {/* Shards */}
        {ORDER.map((el, i) => {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const ox = Math.round(Math.cos(a) * 100);
          const oy = Math.round(Math.sin(a) * 100);
          const start = 0.3 + i * 0.035;
          const color = ELEMENT_COLOR[el];
          const landX = `${((i - 2.5) * 14).toFixed(1)}vw`;
          const ground = `${(27 + (i % 2) * 2).toFixed(0)}vh`;
          const t = `clamp(0, calc((var(--p) - ${start}) / 0.28), 1)`;
          const u = `clamp(0, calc((var(--p) - ${start + 0.28}) / 0.07), 1)`;
          return (
            <React.Fragment key={el}>
              <div
                className="absolute left-1/2 top-[59%] -ml-5 -mt-7 will-change-transform"
                aria-hidden
                style={{
                  opacity: clamp01(`calc((var(--p) - ${start - 0.02}) * 30)`),
                  transform: `translate(calc(${ox}px + ${t} * (${landX} - ${ox}px)), calc(${oy}px + ${t} * ${t} * (${ground} - ${oy}px))) rotate(calc(${t} * ${(i % 2 ? -1 : 1) * (200 + i * 40)}deg))`,
                }}
              >
                <span
                  className="block w-10 h-14"
                  style={{
                    background: color,
                    clipPath: 'polygon(50% 0, 100% 38%, 72% 100%, 18% 82%, 0 30%)',
                    filter: `drop-shadow(0 0 calc(10px + ${t} * 12px) ${color})`,
                  }}
                />
              </div>
              <div
                className="absolute left-1/2 top-[59%] w-16 h-16 -ml-8 -mt-8 rounded-full pointer-events-none"
                aria-hidden
                style={{
                  background: `radial-gradient(circle, ${color}, transparent 68%)`,
                  transform: `translate(${landX}, calc(${ground} + 20px)) scale(calc(0.3 + ${u} * 2.6))`,
                  opacity: `calc(${clamp01(`calc(${t} * 5 - 4)`)} * (1 - ${u}) * 0.9)`,
                }}
              />
              <div
                className="absolute left-1/2 top-[59%] w-20 h-4 -ml-10 rounded-full pointer-events-none blur-md"
                aria-hidden
                style={{
                  background: color,
                  transform: `translate(${landX}, calc(${ground} + 46px))`,
                  opacity: `calc(${clamp01(`calc(${t} * 5 - 4)`)} * 0.7)`,
                }}
              />
            </React.Fragment>
          );
        })}

        <p
          className="absolute bottom-6 inset-x-0 text-center text-xs uppercase tracking-[0.2em] text-zinc-500 animate-pulse"
          style={{ opacity: clamp01('calc(1 - var(--p) * 30)') }}
        >
          Scroll to witness
        </p>
      </div>
    </div>
  );
}

export function LoreStory() {
  const championCards = useMemo(() => {
    const map: Partial<Record<(typeof ORDER)[number], CardData>> = {};
    for (const el of ORDER) {
      map[el] = CARDS_DATABASE.filter((c) => c.element === el).sort(
        (a, b) => (RANK[b.rarity] ?? 0) - (RANK[a.rarity] ?? 0) || b.atk - a.atk,
      )[0];
    }
    return map;
  }, []);

  return (
    <div className="bg-zinc-950 text-zinc-300 overflow-x-clip">
      <style>{STYLES}</style>

      <ShatterStage />

      {/* Story chapters */}
      <section className="px-6 py-24 flex flex-col items-center gap-24 text-center">
        {[
          { t: 'A split world', p: STORY[2] },
          { t: 'The keepers', p: STORY[3] },
          { t: 'Six banners', p: STORY[4] },
        ].map((c) => (
          <Reveal key={c.t} className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{c.t}</h2>
            <p className="mt-4 text-lg text-zinc-300 leading-relaxed">{c.p}</p>
          </Reveal>
        ))}

        {/* Quick faction jump */}
        <Reveal className="flex flex-wrap justify-center gap-2.5 max-w-2xl">
          {FACTIONS.map((f) => {
            const color = ELEMENT_COLOR[f.element];
            return (
              <a
                key={f.element}
                href={`#faction-${f.element.toLowerCase()}`}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide border transition hover:scale-105"
                style={{ borderColor: `${color}66`, color, backgroundColor: `${color}14` }}
              >
                {f.name}
              </a>
            );
          })}
        </Reveal>
      </section>

      {/* Factions */}
      <section aria-label="Factions">
        {FACTIONS.map((f, i) => {
          const color = ELEMENT_COLOR[f.element];
          const card = championCards[f.element];
          const flip = i % 2 === 1;
          return (
            <div
              key={f.name}
              id={`faction-${f.element.toLowerCase()}`}
              className="relative scroll-mt-12 px-6 py-20 sm:py-28 overflow-hidden"
              style={{ background: `radial-gradient(ellipse at ${flip ? '25%' : '75%'} 50%, ${color}24, transparent 62%)` }}
            >
              <div className={`relative max-w-4xl mx-auto flex flex-col ${flip ? 'md:flex-row-reverse' : 'md:flex-row'} items-center gap-10 md:gap-16`}>
                <Reveal className="shrink-0">
                  {card && (
                    <div className="lore-card transition-transform duration-500 hover:-translate-y-1.5" style={{ filter: `drop-shadow(0 0 28px ${color}77)` }}>
                      <Card card={card} size="lg" />
                    </div>
                  )}
                </Reveal>
                <Reveal className="text-center md:text-left" delay={120}>
                  <p className="text-xs uppercase tracking-[0.24em] text-zinc-400 mb-2">{f.realm}</p>
                  <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight">{f.name}</h3>
                  <p className="mt-2 text-lg italic" style={{ color }}>
                    “{f.line}”
                  </p>
                  <p className="mt-4 text-base text-zinc-300 leading-relaxed max-w-md">{f.text}</p>
                </Reveal>
              </div>
            </div>
          );
        })}
      </section>

      {/* The world */}
      <section id="world" className="scroll-mt-12 px-4 sm:px-6 py-20 sm:py-28" aria-labelledby="world-title">
        <Reveal className="max-w-2xl mx-auto text-center">
          <h2 id="world-title" className="text-3xl sm:text-5xl font-black text-white tracking-tight">The world the Cradle left behind</h2>
          <p className="mt-5 text-lg text-zinc-300 leading-relaxed">
            Six realms grew around the places where the shards fell. At the heart of the map is the Cradle, where it all broke. You can walk this road yourself in Story mode.
          </p>
        </Reveal>
        <Reveal className="mt-12 max-w-6xl mx-auto" delay={120}>
          <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.6)]">
            {(['wide', 'tall'] as const).map((kind) => (
              <div key={kind} className={kind === 'wide' ? 'hidden md:block relative' : 'md:hidden relative'}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={kind === 'wide' ? '/story-map.webp' : '/story-map-tall.webp'}
                  alt="A fantasy map of the six realms around the Cradle"
                  loading="lazy"
                  className="block w-full h-auto"
                />
                {CHAPTERS.map((c) => {
                  const pos = kind === 'wide' ? c.tag : c.tagTall;
                  const el = c.element;
                  const final = !!c.endings;
                  return (
                    <span
                      key={c.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border bg-black/65 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs font-bold text-white"
                      style={{ left: `${Math.min(Math.max(pos.x, 15), 85)}%`, top: `${pos.y}%`, borderColor: `${ELEMENT_COLOR[el]}aa` }}
                    >
                      {final ? 'The Cradle' : c.faction}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal className="mt-10 text-center" delay={180}>
          <Link
            href="/"
            className="inline-flex items-center rounded-2xl border border-amber-300/40 bg-amber-300/10 hover:bg-amber-300/20 text-amber-100 font-bold px-6 py-3 transition"
          >
            Walk the map in Story mode
          </Link>
        </Reveal>
      </section>

      {/* Ending CTA */}
      <section className="min-h-[80dvh] flex flex-col items-center justify-center text-center px-6 py-24">
        <Reveal className="max-w-xl">
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">You are a new keeper</h2>
          <p className="mt-5 text-lg text-zinc-300 leading-relaxed">{STORY[5]}</p>
          <p className="mt-4 text-sm text-zinc-500">{LORE_TAGLINE}</p>
          <Link
            href="/"
            className="mt-10 inline-flex items-center rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-zinc-950 font-black px-8 py-4 hover:brightness-110 transition shadow-[0_0_44px_rgba(245,158,11,0.42)]"
          >
            Claim your shard
          </Link>
          <p className="mt-4 text-xs text-zinc-500">Sworn element can be changed once every 30 days.</p>
        </Reveal>
      </section>
    </div>
  );
}
