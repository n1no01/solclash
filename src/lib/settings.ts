'use client';

import { useSyncExternalStore } from 'react';

/** Player settings that are kept in this browser. Sound lives in `sound.ts`. */
export interface Settings {
  /** Full screen scene when a Legendary card is revealed. */
  summon: boolean;
  /** Screen shake and phone vibration on strong hits. */
  shake: boolean;
  /** Colour flashes and particles on hits. */
  impact: boolean;
  /** Slow motion on the hit that ends the match. */
  slowmo: boolean;
  /** Painted background behind the arena. */
  arenaBg: boolean;
}

export const DEFAULT_SETTINGS: Settings = { summon: true, shake: true, impact: true, slowmo: true, arenaBg: true };

const KEY = 'solclash_settings';
const listeners = new Set<() => void>();
let current: Settings = DEFAULT_SETTINGS;
let loaded = false;

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const next = { ...DEFAULT_SETTINGS };
    for (const k of Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>) {
      if (typeof parsed[k] === 'boolean') next[k] = parsed[k];
    }
    current = next;
  } catch {
    /* storage unavailable or damaged: defaults stay */
  }
}

export function getSettings(): Settings {
  load();
  return current;
}

export function updateSettings(patch: Partial<Settings>) {
  load();
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Reactive settings. The server render always uses the defaults. */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** True when the device asks for less motion. Every effect below stays off then. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      m?.addEventListener('change', cb);
      return () => m?.removeEventListener('change', cb);
    },
    () => prefersReducedMotion(),
    () => false
  );
}

/** Should this effect play right now? Needs the setting on and no reduced-motion request. */
export function fxOn(key: keyof Settings): boolean {
  return getSettings()[key] && !prefersReducedMotion();
}
