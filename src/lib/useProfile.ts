'use client';

import { useCallback, useEffect, useState } from 'react';
import type { SavedDeck } from '@/components/DeckBuilderModal';

export type Collection = Array<{ card_id: string; quantity: number; foil?: boolean }>;

interface Economy {
  wallet: string;
  shards: number;
  freePacks: number;
  overlordPacks: number;
  username: string | null;
}

/**
 * The signed-in player's collection, decks, balances and name. Everything is tagged with the wallet it
 * belongs to, so it is ignored as soon as another wallet connects or the wallet disconnects.
 */
export function useProfile(walletAddress: string | null, authed: boolean) {
  const [profile, setProfile] = useState<{ wallet: string; collection: Collection; decks: SavedDeck[] } | null>(null);
  const [economy, setEconomy] = useState<Economy | null>(null);
  const [loading, setLoading] = useState(false);

  const own = profile && profile.wallet === walletAddress ? profile : null;
  const eco = economy && economy.wallet === walletAddress ? economy : null;

  const apply = useCallback((wallet: string, data: Record<string, unknown>) => {
    const e = (data.economy ?? {}) as Partial<Economy>;
    setProfile({
      wallet,
      collection: (data.collection as Collection) ?? [],
      decks: (data.decks as SavedDeck[]) ?? [],
    });
    setEconomy({
      wallet,
      shards: e.shards ?? 0,
      freePacks: e.freePacks ?? 0,
      overlordPacks: e.overlordPacks ?? 0,
      username: (data.username as string | null) ?? null,
    });
  }, []);

  // Re-reads everything (after a pack, a craft, a quest or a ranked match).
  const refresh = useCallback(async () => {
    if (!walletAddress) return;
    try {
      const res = await fetch('/api/player', { cache: 'no-store' });
      if (!res.ok) return;
      apply(walletAddress, await res.json());
    } catch {
      /* the next refresh will try again */
    }
  }, [walletAddress, apply]);

  useEffect(() => {
    if (!walletAddress || !authed) return;
    let cancelled = false;

    const sync = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        let res = await fetch('/api/player', { cache: 'no-store' });
        // Someone who tried the game as a guest gets a welcome pack with their new account (once per wallet).
        let guestDone = false;
        try {
          guestDone = localStorage.getItem('solclash_guest_done') === '1';
        } catch {
          /* ignore */
        }
        if (res.ok && guestDone) {
          try {
            const w = await fetch('/api/welcome', { method: 'POST' });
            const wd = await w.json().catch(() => ({}));
            if (w.ok && wd.granted) res = await fetch('/api/player', { cache: 'no-store' });
            if (w.ok) localStorage.removeItem('solclash_guest_done');
          } catch {
            /* network error: the flag stays for the next visit */
          }
        }
        // A saved invite code is claimed once, right after the account exists.
        let ref: string | null = null;
        try {
          ref = localStorage.getItem('solclash_ref');
        } catch {
          /* ignore */
        }
        if (res.ok && ref) {
          try {
            await fetch('/api/referral/claim', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ code: ref }),
            });
          } catch {
            /* network error: the code stays saved for the next visit */
          }
          try {
            localStorage.removeItem('solclash_ref');
          } catch {
            /* ignore */
          }
        }
        if (res.ok && !cancelled) apply(walletAddress, await res.json());
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void sync();
    return () => {
      cancelled = true;
    };
  }, [walletAddress, authed, apply]);

  const setCollection = (collection: Collection) => {
    if (!walletAddress) return;
    setProfile((p) => ({ wallet: walletAddress, decks: p?.wallet === walletAddress ? p.decks : [], collection }));
  };
  const setDecks = (decks: SavedDeck[]) => {
    if (!walletAddress) return;
    setProfile((p) => ({ wallet: walletAddress, collection: p?.wallet === walletAddress ? p.collection : [], decks }));
  };
  const setUsername = (username: string | null) => {
    if (walletAddress) setEconomy((e) => (e ? { ...e, username } : e));
  };

  return {
    collection: own?.collection ?? ([] as Collection),
    decks: own?.decks ?? ([] as SavedDeck[]),
    shards: eco?.shards ?? 0,
    freePacks: eco?.freePacks ?? 0,
    overlordPacks: eco?.overlordPacks ?? 0,
    username: eco?.username ?? null,
    /** True once the economy for the connected wallet has been loaded. */
    loaded: eco !== null,
    loading,
    refresh,
    setCollection,
    setDecks,
    setUsername,
  };
}
