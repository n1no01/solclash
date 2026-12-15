import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { challengeIconUrl } from '@/lib/actions';
import { SITE_NAME } from '@/lib/site';

type Props = { params: Promise<{ player: string }> };

/** Link target for shared challenges. Social cards and the "play" button work without any database access. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const handle = decodeURIComponent((await params).player);
  const label = handle.length > 20 ? `${handle.slice(0, 4)}…${handle.slice(-4)}` : handle;
  const title = `Beat ${label}'s deck`;
  const description = `${label} challenged you on ${SITE_NAME}. Build your deck and win the lanes.`;
  const image = challengeIconUrl(handle);
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 800, height: 800 }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

async function Challenge({ params }: Props) {
  const handle = decodeURIComponent((await params).player);
  const label = handle.length > 20 ? `${handle.slice(0, 4)}…${handle.slice(-4)}` : handle;
  return (
    <main className="min-h-dvh bg-zinc-950 text-zinc-100 grid place-items-center px-5">
      <div className="max-w-md w-full text-center space-y-5">
        <p className="text-sm text-violet-300">{SITE_NAME} challenge</p>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{label} challenged you</h1>
        <p className="text-zinc-400">Connect your wallet, pick your deck and beat theirs in six rounds. It is free to play on Solana devnet.</p>
        <Link
          href={`/?challenge=${encodeURIComponent(handle)}`}
          className="inline-block bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 text-zinc-950 font-black px-7 py-3.5 rounded-2xl"
        >
          Accept the challenge
        </Link>
      </div>
    </main>
  );
}

export default function ChallengePage(props: Props) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-zinc-950" />}>
      <Challenge {...props} />
    </Suspense>
  );
}
