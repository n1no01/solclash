'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { setMuted, sfx, useMuted } from '@/lib/sound';

export function SoundToggle() {
  const muted = useMuted();
  return (
    <button
      onClick={() => {
        setMuted(!muted);
        if (muted) sfx('click');
      }}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      aria-pressed={!muted}
      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
    >
      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
    </button>
  );
}
