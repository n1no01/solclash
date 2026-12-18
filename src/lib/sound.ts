'use client';

import { useSyncExternalStore } from 'react';

/**
 * Sound effects made with the Web Audio API. There are no audio files, so nothing to download or license.
 * The browser only allows sound after a click or tap, so the audio context is created on the first effect.
 */

export type Sfx =
  | 'click'
  | 'place'
  | 'deploy'
  | 'clash'
  | 'hit'
  | 'hurt'
  | 'heal'
  | 'packOpen'
  | 'flip'
  | 'flipRare'
  | 'flipEpic'
  | 'flipLegend'
  | 'coin'
  | 'craft'
  | 'win'
  | 'lose'
  | 'draw'
  | 'error'
  | 'impact'
  | 'slam'
  | 'summon'
  | 'summonBoom';

const KEY = 'solclash_muted';
const VOL_KEY = 'solclash_volume';
const listeners = new Set<() => void>();
let muted = false;
let volume = 1;
let loaded = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function load() {
  if (loaded) return;
  loaded = true;
  try {
    muted = localStorage.getItem(KEY) === '1';
    const v = Number(localStorage.getItem(VOL_KEY));
    if (localStorage.getItem(VOL_KEY) !== null && Number.isFinite(v)) volume = Math.min(1, Math.max(0, v));
  } catch {
    /* storage unavailable: sound stays on */
  }
}

export function isMuted(): boolean {
  load();
  return muted;
}

export function setMuted(value: boolean) {
  load();
  muted = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function getVolume(): number {
  load();
  return volume;
}

/** Master volume from 0 to 1. */
export function setVolume(value: number) {
  load();
  volume = Math.min(1, Math.max(0, value));
  if (master) master.gain.value = 0.5 * volume;
  try {
    localStorage.setItem(VOL_KEY, String(volume));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useVolume(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => getVolume(),
    () => 1
  );
}

/** Reactive mute state for the toggle button. The server render always shows "sound on". */
export function useMuted(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => isMuted(),
    () => false
  );
}

function audio(): { c: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5 * volume;
      master.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return master ? { c: ctx, out: master } : null;
}

interface Tone {
  /** Start time in seconds from now. */
  at?: number;
  freq: number;
  /** Frequency to slide to by the end of the tone. */
  to?: number;
  dur: number;
  type?: OscillatorType;
  vol?: number;
}

function tone(a: { c: AudioContext; out: GainNode }, t: Tone) {
  const start = a.c.currentTime + (t.at ?? 0);
  const osc = a.c.createOscillator();
  const gain = a.c.createGain();
  osc.type = t.type ?? 'sine';
  osc.frequency.setValueAtTime(t.freq, start);
  if (t.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, t.to), start + t.dur);
  const vol = t.vol ?? 0.3;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + t.dur);
  osc.connect(gain).connect(a.out);
  osc.start(start);
  osc.stop(start + t.dur + 0.02);
}

function noise(a: { c: AudioContext; out: GainNode }, at: number, dur: number, vol: number, lowpass: number, highpass = 0) {
  const start = a.c.currentTime + at;
  const len = Math.max(1, Math.floor(a.c.sampleRate * dur));
  const buf = a.c.createBuffer(1, len, a.c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = a.c.createBufferSource();
  src.buffer = buf;
  const lp = a.c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = lowpass;
  const gain = a.c.createGain();
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  let node: AudioNode = src;
  if (highpass > 0) {
    const hp = a.c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = highpass;
    src.connect(hp);
    node = hp;
  }
  node.connect(lp).connect(gain).connect(a.out);
  src.start(start);
}

// Note frequencies (Hz) for the short melodies.
const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5, G6 = 1568, A4 = 440, D5 = 587.33;

const RECIPES: Record<Sfx, (a: { c: AudioContext; out: GainNode }) => void> = {
  click: (a) => tone(a, { freq: 620, to: 420, dur: 0.06, type: 'triangle', vol: 0.18 }),
  place: (a) => {
    tone(a, { freq: 180, to: 90, dur: 0.12, type: 'sine', vol: 0.4 });
    noise(a, 0, 0.05, 0.15, 1800);
  },
  deploy: (a) => {
    noise(a, 0, 0.35, 0.18, 2600, 300);
    tone(a, { freq: 220, to: 520, dur: 0.3, type: 'sawtooth', vol: 0.08 });
  },
  clash: (a) => {
    noise(a, 0, 0.14, 0.3, 4000, 800);
    tone(a, { freq: 900, to: 300, dur: 0.12, type: 'square', vol: 0.1 });
  },
  hit: (a) => {
    tone(a, { freq: 140, to: 50, dur: 0.22, type: 'sine', vol: 0.55 });
    noise(a, 0, 0.12, 0.3, 2200);
  },
  hurt: (a) => {
    tone(a, { freq: 200, to: 70, dur: 0.3, type: 'sawtooth', vol: 0.25 });
    noise(a, 0, 0.1, 0.2, 1500);
  },
  heal: (a) => {
    tone(a, { freq: C5, dur: 0.18, vol: 0.2 });
    tone(a, { at: 0.09, freq: E5, dur: 0.18, vol: 0.2 });
    tone(a, { at: 0.18, freq: G5, dur: 0.3, vol: 0.2 });
  },
  packOpen: (a) => {
    noise(a, 0, 0.5, 0.25, 7000, 1500);
    tone(a, { freq: 120, to: 480, dur: 0.5, type: 'sawtooth', vol: 0.12 });
    tone(a, { at: 0.5, freq: 90, to: 40, dur: 0.25, type: 'sine', vol: 0.45 });
  },
  flip: (a) => {
    noise(a, 0, 0.06, 0.12, 6000, 2000);
    tone(a, { freq: 700, to: 900, dur: 0.07, type: 'triangle', vol: 0.12 });
  },
  flipRare: (a) => {
    noise(a, 0, 0.06, 0.12, 6000, 2000);
    tone(a, { at: 0.04, freq: E5, dur: 0.25, vol: 0.2 });
    tone(a, { at: 0.12, freq: G5, dur: 0.35, vol: 0.2 });
  },
  flipEpic: (a) => {
    noise(a, 0, 0.08, 0.15, 6000, 2000);
    [C5, E5, G5, C6].forEach((f, i) => tone(a, { at: 0.05 + i * 0.07, freq: f, dur: 0.4, type: 'triangle', vol: 0.2 }));
  },
  flipLegend: (a) => {
    noise(a, 0, 0.4, 0.2, 9000, 3000);
    [C5, E5, G5, C6, E6, G6].forEach((f, i) => tone(a, { at: 0.05 + i * 0.08, freq: f, dur: 0.7, type: 'triangle', vol: 0.18 }));
    tone(a, { at: 0.1, freq: 110, dur: 1, type: 'sine', vol: 0.25 });
  },
  coin: (a) => {
    tone(a, { freq: 988, dur: 0.07, type: 'square', vol: 0.12 });
    tone(a, { at: 0.07, freq: 1319, dur: 0.22, type: 'square', vol: 0.12 });
  },
  craft: (a) => {
    tone(a, { freq: 160, to: 110, dur: 0.2, type: 'square', vol: 0.15 });
    noise(a, 0.05, 0.1, 0.25, 5000, 1500);
    tone(a, { at: 0.2, freq: C6, dur: 0.3, vol: 0.2 });
  },
  win: (a) => {
    [C5, E5, G5, C6].forEach((f, i) => tone(a, { at: i * 0.12, freq: f, dur: 0.3, type: 'triangle', vol: 0.28 }));
    tone(a, { at: 0.5, freq: G5, dur: 0.7, type: 'triangle', vol: 0.22 });
    tone(a, { at: 0.5, freq: C6, dur: 0.7, type: 'triangle', vol: 0.22 });
    tone(a, { at: 0.5, freq: E6, dur: 0.7, type: 'triangle', vol: 0.22 });
  },
  lose: (a) => {
    [G5, E5, C5, A4 / 2].forEach((f, i) => tone(a, { at: i * 0.2, freq: f, dur: 0.45, type: 'sine', vol: 0.3 }));
  },
  draw: (a) => {
    tone(a, { freq: D5, dur: 0.3, type: 'triangle', vol: 0.25 });
    tone(a, { at: 0.25, freq: D5, dur: 0.5, type: 'triangle', vol: 0.25 });
  },
  impact: (a) => {
    tone(a, { freq: 95, to: 40, dur: 0.32, type: 'sine', vol: 0.65 });
    noise(a, 0, 0.18, 0.38, 2600);
    tone(a, { freq: 220, to: 60, dur: 0.2, type: 'sawtooth', vol: 0.12 });
  },
  slam: (a) => {
    tone(a, { freq: 70, to: 26, dur: 0.7, type: 'sine', vol: 0.85 });
    noise(a, 0, 0.55, 0.5, 3400);
    tone(a, { at: 0.02, freq: 420, to: 90, dur: 0.28, type: 'square', vol: 0.15 });
    tone(a, { at: 0.14, freq: 55, dur: 0.9, type: 'sine', vol: 0.4 });
  },
  summon: (a) => {
    noise(a, 0, 1.5, 0.14, 1400);
    noise(a, 0.3, 1.2, 0.12, 9000, 2500);
    tone(a, { freq: 80, to: 440, dur: 1.5, type: 'sawtooth', vol: 0.1 });
    tone(a, { freq: 50, to: 120, dur: 1.5, type: 'sine', vol: 0.3 });
  },
  summonBoom: (a) => {
    tone(a, { freq: 62, to: 28, dur: 1.1, type: 'sine', vol: 0.85 });
    noise(a, 0, 0.7, 0.45, 3800);
    [C5, E5, G5, C6, G6].forEach((f, i) => tone(a, { at: 0.04 + i * 0.05, freq: f, dur: 1.7, type: 'triangle', vol: 0.15 }));
    noise(a, 0.1, 1.2, 0.12, 12000, 4000);
  },
  error: (a) => {
    tone(a, { freq: 200, dur: 0.12, type: 'square', vol: 0.15 });
    tone(a, { at: 0.13, freq: 150, dur: 0.2, type: 'square', vol: 0.15 });
  },
};

/** Plays one effect. Does nothing when muted, when audio is blocked or when the browser has no Web Audio. */
export function sfx(name: Sfx) {
  load();
  if (muted) return;
  try {
    const a = audio();
    if (a) RECIPES[name](a);
  } catch {
    /* sound is never allowed to break the game */
  }
}

/** The effect for flipping a card of this rarity. */
export function flipSfx(rarity: string): Sfx {
  if (rarity === 'LEGENDARY') return 'flipLegend';
  if (rarity === 'EPIC') return 'flipEpic';
  if (rarity === 'RARE') return 'flipRare';
  return 'flip';
}

const RANK = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
/** The best rarity in a list of cards (used for the "reveal all" sound). */
export function bestRarity(cards: ReadonlyArray<{ rarity: string }> | null): string {
  let best = 'COMMON';
  for (const c of cards ?? []) if (RANK.indexOf(c.rarity) > RANK.indexOf(best)) best = c.rarity;
  return best;
}
