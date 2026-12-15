'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Share2, UserPlus, X } from 'lucide-react';
import { SITE_NAME } from '@/lib/site';

interface ReferralInfo {
  code: string;
  qualified: number;
  pending: number;
  nextFree: number;
  nextOverlord: number;
  capped: boolean;
  rules: { matchesToQualify: number; freePackEvery: number; overlordEvery: number; maxReferrals: number };
}

function Progress({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="font-bold">{label}</span>
        <span className="text-zinc-400">{value}/{max}</span>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-amber-300 to-orange-400 transition-all" style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

export function ReferralModal({ onClose }: { onClose: () => void }) {
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const res = await fetch('/api/referral', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Could not load your invite link.');
        if (!off) setInfo(data);
      } catch (e) {
        if (!off) setError(e instanceof Error ? e.message : 'Could not load your invite link.');
      }
    })();
    return () => {
      off = true;
    };
  }, []);

  const link = info ? `${process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || window.location.origin}/?ref=${info.code}` : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy. Select the link and copy it by hand.');
    }
  };

  const share = () => {
    const text = `Come play ${SITE_NAME}, a three-lane card battler on Solana. Use my link and we both start fighting:`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const r = info?.rules;
  const inCycleFree = info && r ? r.freePackEvery - info.nextFree : 0;
  const inCycleOver = info && r ? r.overlordEvery - info.nextOverlord : 0;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-900 border border-white/15 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-emerald-300" />
            <h2 className="text-xl font-black">Invite friends</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/30 rounded-xl px-4 py-2.5">{error}</p>}
        {!info && !error && <Loader2 className="w-6 h-6 animate-spin mx-auto text-zinc-400" />}

        {info && r && (
          <>
            <div className="space-y-2">
              <p className="text-sm text-zinc-300 leading-relaxed">
                Every {r.freePackEvery} friends you invite gives you a free reward pack. Every {r.overlordEvery} gives you an Overlord pack.
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={link}
                  aria-label="Your invite link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-zinc-200"
                />
                <button onClick={() => void copy()} className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold cursor-pointer">
                  {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <button onClick={share} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-300 to-cyan-300 hover:brightness-110 text-zinc-950 font-black py-2.5 rounded-xl text-sm cursor-pointer">
                <Share2 className="w-4 h-4" />
                Share on X
              </button>
            </div>

            <div className="space-y-3 rounded-2xl bg-white/[0.04] border border-white/10 p-4">
              <Progress label={`Next free pack`} value={inCycleFree} max={r.freePackEvery} />
              <Progress label={`Next Overlord pack`} value={inCycleOver} max={r.overlordEvery} />
              <p className="text-xs text-zinc-400">
                {info.qualified} {info.qualified === 1 ? 'friend has' : 'friends have'} counted so far
                {info.pending > 0 && `, ${info.pending} still playing their first matches`}.
              </p>
              {info.capped && <p className="text-xs text-amber-300">You reached the limit of {r.maxReferrals} rewarded invites.</p>}
            </div>

            <ul className="text-xs text-zinc-400 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>A friend counts after they finish {r.matchesToQualify} ranked matches (bot matches count).</li>
              <li>Invite links work only for new accounts that have not played yet.</li>
              <li>Accounts made from the same network are limited, and you cannot use your own link.</li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
