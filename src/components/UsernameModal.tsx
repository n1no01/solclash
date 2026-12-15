'use client';

import React, { useState } from 'react';
import { checkUsername, USERNAME_COOLDOWN_DAYS, USERNAME_MAX } from '@/lib/username';
import { Loader2, X } from 'lucide-react';

interface UsernameModalProps {
  current: string | null;
  onClose: () => void;
  /** Called when the player chooses to pick a name later (first-time prompt only). */
  onSkip?: () => void;
  onSaved: (name: string) => void;
}

export function UsernameModal({ current, onClose, onSkip, onSaved }: UsernameModalProps) {
  const [value, setValue] = useState(current ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = checkUsername(value);
  const unchanged = current !== null && value.trim() === current;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/username', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: check.name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not save the name.');
      onSaved(data.username as string);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the name.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form
        onSubmit={save}
        className="relative bg-zinc-900 text-zinc-100 border border-white/15 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
        aria-labelledby="username-title"
      >
        <button
          type="button"
          onClick={onSkip ?? onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <div>
          <h2 id="username-title" className="text-xl font-black">
            {current ? 'Change your name' : 'Choose your name'}
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            This is what other players see in the lobby, on the leaderboard and in matches.
          </p>
        </div>
        <div>
          <label htmlFor="username" className="text-xs text-zinc-400">
            Username
          </label>
          <input
            id="username"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            maxLength={USERNAME_MAX}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. CardShark_42"
            aria-invalid={Boolean(error) || (value.length > 0 && !check.ok)}
            aria-describedby="username-hint"
            className="mt-1 w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-cyan-300/60"
          />
          <p id="username-hint" className={`text-xs mt-1.5 ${error || (value && !check.ok) ? 'text-amber-300' : 'text-zinc-500'}`} role="status">
            {error ?? (value && !check.ok ? check.error : `3 to ${USERNAME_MAX} characters: letters, numbers, _ and -. You can change it once every ${USERNAME_COOLDOWN_DAYS} days.`)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={busy || !check.ok || unchanged}
            className="flex-1 flex items-center justify-center gap-2 font-bold py-3 rounded-xl bg-cyan-400/20 hover:bg-cyan-400/30 border border-cyan-300/40 text-cyan-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save name'}
          </button>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="text-sm text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Later
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
