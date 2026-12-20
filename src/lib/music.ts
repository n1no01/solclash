'use client';

import { useEffect, useSyncExternalStore } from 'react';

/**
 * Background music. The files are NOT stored in this repo: they live in Cloudflare R2, folder `music`,
 * as menu.mp3, fire.mp3, water.mp3, earth.mp3, wind.mp3, light.mp3 and dark.mp3.
 *
 * Where the folder is found:
 *   1. NEXT_PUBLIC_MUSIC_URL, e.g. https://pub-xxxxxxxx.r2.dev/music
 *   2. otherwise the same host as NEXT_PUBLIC_CARD_IMAGES_URL, plus /music
 * Without either, there is simply no music. After REPLACING a file set NEXT_PUBLIC_MUSIC_VERSION (e.g. 2).
 *
 * Screens ask for a track with `useMusic('menu')`. The most recently opened screen wins, and when it closes
 * the previous one's track comes back. Changing tracks crossfades, and a track loops with a crossfade too,
 * so the quiet fade-out at the end of a generated song is never heard as a gap.
 * Music starts only after the player's first tap or key press, because browsers do not allow it earlier.
 */
export type Track = 'menu' | 'fire' | 'water' | 'earth' | 'wind' | 'light' | 'dark';

function resolveBase(): string {
  const own = (process.env.NEXT_PUBLIC_MUSIC_URL ?? '').trim().replace(/\/+$/, '');
  if (own) return own;
  const cards = (process.env.NEXT_PUBLIC_CARD_IMAGES_URL ?? '').trim();
  if (!cards) return '';
  try {
    return `${new URL(cards).origin}/music`;
  } catch {
    return '';
  }
}

const BASE = resolveBase();
const VERSION = process.env.NEXT_PUBLIC_MUSIC_VERSION;
export const musicAvailable = BASE !== '';

const trackUrl = (t: Track) => `${BASE}/${t}.mp3${VERSION ? `?v=${encodeURIComponent(VERSION)}` : ''}`;

// ---------- settings (kept in this browser) ----------
interface MusicState {
  on: boolean;
  volume: number; // 0..1, the player's own slider
}
const DEFAULT_STATE: MusicState = { on: true, volume: 0.6 };
const KEY = 'solclash_music';
let state: MusicState = DEFAULT_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const p = JSON.parse(raw) as Partial<MusicState>;
    state = {
      on: typeof p.on === 'boolean' ? p.on : DEFAULT_STATE.on,
      volume: typeof p.volume === 'number' && Number.isFinite(p.volume) ? Math.min(1, Math.max(0, p.volume)) : DEFAULT_STATE.volume,
    };
  } catch {
    /* storage unavailable: defaults stay */
  }
}

export function setMusic(patch: Partial<MusicState>) {
  load();
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
  schedule();
}

export function useMusicSettings(): MusicState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      load();
      return state;
    },
    () => DEFAULT_STATE
  );
}

// ---------- player ----------
const GAIN = 0.55; // music sits under the sound effects
const IN_MS = 1500;
const OUT_MS = 1000;
const LOOP_XFADE_S = 4;

interface Voice {
  track: Track;
  el: HTMLAudioElement;
  level: number; // 0..1 fade level
  dir: 1 | 0 | -1;
  fadeMs: number;
  spawned: boolean; // the next loop copy has been started
}

let voices: Voice[] = [];
let requests: Array<{ id: number; track: Track }> = [];
let nextId = 1;
let ticker: ReturnType<typeof setInterval> | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let gestureArmed = false;
let canFade: boolean | null = null;
const failed = new Set<Track>();

function fadeSupported(): boolean {
  if (canFade === null) {
    // iPhones ignore element volume (it always reads back 1), so fades and the slider cannot work there.
    const t = new Audio();
    t.volume = 0.5;
    canFade = t.volume === 0.5;
  }
  return canFade;
}

function wantedTrack(): Track | null {
  if (!musicAvailable || !state.on || document.hidden) return null;
  const top = requests[requests.length - 1];
  if (!top) return null;
  if (!failed.has(top.track)) return top.track;
  return failed.has('menu') ? null : 'menu';
}

function applyVolume(v: Voice) {
  if (fadeSupported()) v.el.volume = Math.min(1, Math.max(0, v.level * state.volume * GAIN));
}

function tryPlay(v: Voice) {
  v.el.play().catch(() => armGesture());
}

function armGesture() {
  if (gestureArmed || typeof window === 'undefined') return;
  gestureArmed = true;
  const go = () => {
    gestureArmed = false;
    window.removeEventListener('pointerdown', go);
    window.removeEventListener('keydown', go);
    voices.forEach((v) => {
      if (v.dir >= 0) tryPlay(v);
    });
  };
  window.addEventListener('pointerdown', go, { once: true });
  window.addEventListener('keydown', go, { once: true });
}

function startVoice(track: Track, fadeMs: number) {
  const el = new Audio(trackUrl(track));
  el.preload = 'auto';
  el.loop = !fadeSupported(); // no crossfade on iPhone: plain loop
  const v: Voice = { track, el, level: fadeSupported() ? 0 : 1, dir: fadeSupported() ? 1 : 0, fadeMs, spawned: false };
  el.addEventListener('error', () => {
    failed.add(track);
    voices = voices.filter((x) => x !== v);
    el.pause();
    schedule();
  });
  applyVolume(v);
  voices.push(v);
  tryPlay(v);
  ensureTicker();
}

function ensureTicker() {
  if (ticker) return;
  ticker = setInterval(() => {
    for (const v of voices) {
      if (v.dir !== 0) {
        v.level += (v.dir * 100) / v.fadeMs;
        if (v.level >= 1) {
          v.level = 1;
          v.dir = 0;
        }
        if (v.level <= 0) v.level = 0;
      }
      applyVolume(v);
      // Near the end: start the next copy and fade this one out, so the loop has no gap.
      if (fadeSupported() && v.dir >= 0 && !v.spawned && Number.isFinite(v.el.duration) && v.el.duration - v.el.currentTime <= LOOP_XFADE_S) {
        v.spawned = true;
        v.dir = -1;
        v.fadeMs = LOOP_XFADE_S * 1000;
        startVoice(v.track, LOOP_XFADE_S * 1000);
      }
    }
    for (const v of voices) {
      if ((v.dir === -1 && v.level <= 0) || v.el.ended) v.el.pause();
    }
    voices = voices.filter((v) => !(v.el.paused && v.dir === -1) && !v.el.ended);
    if (voices.length === 0 && ticker) {
      clearInterval(ticker);
      ticker = null;
    }
  }, 100);
}

function sync() {
  syncTimer = null;
  if (typeof window === 'undefined') return;
  const want = wantedTrack();
  if (want === null) {
    for (const v of voices) {
      if (!fadeSupported() || document.hidden) v.el.pause();
      v.dir = -1;
      v.fadeMs = OUT_MS;
    }
    if (voices.length) ensureTicker();
    return;
  }
  const live = voices.find((v) => v.track === want && v.dir >= 0);
  for (const v of voices) {
    if (v !== live && v.track !== want && v.dir >= 0) {
      v.dir = -1;
      v.fadeMs = OUT_MS;
      if (!fadeSupported()) v.el.pause();
    }
  }
  if (live) {
    if (live.el.paused) tryPlay(live);
  } else {
    startVoice(want, IN_MS);
  }
  voices = voices.filter((v) => !(v.el.paused && v.dir === -1));
}

/** Coalesces changes made in the same moment (one screen closing and the next opening). */
function schedule() {
  if (typeof window === 'undefined') return;
  load();
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(sync, 60);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) voices.forEach((v) => v.el.pause());
    schedule();
  });
}

/** Ask for a track while this component is on screen. Pass null for none. */
export function useMusic(track: Track | null) {
  useEffect(() => {
    if (!track) return;
    const id = nextId++;
    requests.push({ id, track });
    schedule();
    return () => {
      requests = requests.filter((r) => r.id !== id);
      schedule();
    };
  }, [track]);
}
