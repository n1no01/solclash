'use client';

import React, { useEffect } from 'react';
import { Pencil, Settings as SettingsIcon, X } from 'lucide-react';
import { sfx, setMuted, setVolume, useMuted, useVolume } from '@/lib/sound';
import { musicAvailable, setMusic, useMusicSettings } from '@/lib/music';
import { updateSettings, useReducedMotion, useSettings, type Settings } from '@/lib/settings';

interface SettingsModalProps {
  onClose: () => void;
  /** Shown only for a signed-in player. `null` means signed in without a name yet. */
  username?: string | null;
  signedIn?: boolean;
  onEditName?: () => void;
}

function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <div className={`flex items-start justify-between gap-4 py-3 ${disabled ? 'opacity-50' : ''}`}>
      <div className="min-w-0">
        <p className="text-sm font-bold">{label}</p>
        {hint && <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{hint}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full border transition cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
          checked ? 'bg-cyan-400/80 border-cyan-200/60' : 'bg-white/10 border-white/20'
        }`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

const EFFECTS: Array<{ key: keyof Settings; label: string; hint: string }> = [
  { key: 'summon', label: 'Legendary summon scene', hint: 'A full screen scene when a Legendary card comes out of a pack.' },
  { key: 'shake', label: 'Screen shake and vibration', hint: 'Strong hits shake the screen. Phones also vibrate.' },
  { key: 'impact', label: 'Hit flashes and particles', hint: 'A flash and sparks in the element colour of the winning card.' },
  { key: 'slowmo', label: 'Slow motion on the final blow', hint: 'The hit that ends a match plays slower, with black bars.' },
];

/** Player settings: name, sound and effects. Everything is stored in this browser. */
export function SettingsModal({ onClose, username, signedIn = false, onEditName }: SettingsModalProps) {
  const muted = useMuted();
  const volume = useVolume();
  const settings = useSettings();
  const music = useMusicSettings();
  const reduced = useReducedMotion();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-[60] p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        className="relative bg-zinc-900 text-zinc-100 border border-white/15 rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <h2 id="settings-title" className="flex items-center gap-2 text-xl font-black">
          <SettingsIcon className="w-5 h-5 text-cyan-300" />
          Settings
        </h2>

        <section className="mt-5" aria-label="Player">
          <h3 className="text-xs font-bold text-zinc-400">Player</h3>
          <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
            {signedIn ? (
              <>
                <div className="min-w-0">
                  <p className="text-xs text-zinc-400">Username</p>
                  <p className="font-bold truncate">{username ?? 'Not chosen yet'}</p>
                </div>
                {onEditName && (
                  <button
                    onClick={onEditName}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {username ? 'Change' : 'Choose'}
                  </button>
                )}
              </>
            ) : (
              <p className="text-sm text-zinc-400">Connect a wallet and sign in to choose a username.</p>
            )}
          </div>
        </section>

        <section className="mt-5" aria-label="Sound">
          <h3 className="text-xs font-bold text-zinc-400">Sound</h3>
          <div className="mt-1 divide-y divide-white/10">
            <Switch
              label="Sound effects"
              checked={!muted}
              onChange={(on) => {
                setMuted(!on);
                if (on) sfx('click');
              }}
            />
            <div className={`py-3 ${muted ? 'opacity-50' : ''}`}>
              <label htmlFor="volume" className="flex items-center justify-between text-sm font-bold">
                Volume
                <span className="font-mono text-xs text-zinc-400 tabular-nums">{Math.round(volume * 100)}%</span>
              </label>
              <input
                id="volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(volume * 100)}
                disabled={muted}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                onPointerUp={() => sfx('impact')}
                onKeyUp={() => sfx('click')}
                className="mt-2 w-full accent-cyan-300 cursor-pointer disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </section>

        {musicAvailable && (
          <section className="mt-5" aria-label="Music">
            <h3 className="text-xs font-bold text-zinc-400">Music</h3>
            <div className="mt-1 divide-y divide-white/10">
              <Switch label="Background music" checked={music.on} onChange={(on) => setMusic({ on })} />
              <div className={`py-3 ${music.on ? '' : 'opacity-50'}`}>
                <label htmlFor="music-volume" className="flex items-center justify-between text-sm font-bold">
                  Music volume
                  <span className="font-mono text-xs text-zinc-400 tabular-nums">{Math.round(music.volume * 100)}%</span>
                </label>
                <input
                  id="music-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(music.volume * 100)}
                  disabled={!music.on}
                  onChange={(e) => setMusic({ volume: Number(e.target.value) / 100 })}
                  className="mt-2 w-full accent-cyan-300 cursor-pointer disabled:cursor-not-allowed"
                />
                <p className="mt-1 text-xs text-zinc-500">On iPhone the volume follows the phone volume buttons.</p>
              </div>
            </div>
          </section>
        )}

        <section className="mt-5" aria-label="Display">
          <h3 className="text-xs font-bold text-zinc-400">Display</h3>
          <div className="mt-1 divide-y divide-white/10">
            <Switch
              label="Arena backgrounds"
              hint="A painted scene behind the battle. Turn it off for a plain dark arena and less data."
              checked={settings.arenaBg}
              onChange={(v) => updateSettings({ arenaBg: v })}
            />
          </div>
        </section>

        <section className="mt-5" aria-label="Effects">
          <h3 className="text-xs font-bold text-zinc-400">Effects</h3>
          {reduced && (
            <p className="mt-2 text-xs text-amber-200 bg-amber-300/10 border border-amber-300/25 rounded-xl px-3 py-2" role="status">
              Your device asks for reduced motion, so these effects stay off.
            </p>
          )}
          <div className="mt-1 divide-y divide-white/10">
            {EFFECTS.map((e) => (
              <Switch
                key={e.key}
                label={e.label}
                hint={e.hint}
                checked={settings[e.key] && !reduced}
                disabled={reduced}
                onChange={(v) => updateSettings({ [e.key]: v })}
              />
            ))}
          </div>
        </section>

        {musicAvailable && <p className="mt-5 text-center text-xs text-zinc-500">Music: Made with ElevenMusic</p>}

        <button
          onClick={onClose}
          className="mt-3 w-full font-bold py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
