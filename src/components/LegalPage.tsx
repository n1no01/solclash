import Link from 'next/link';
import type { ReactNode } from 'react';
import { CONTACT_EMAIL, LEGAL_UPDATED, SITE_NAME } from '@/lib/site';

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-300">
      <header className="max-w-3xl mx-auto px-5 py-5 flex items-center justify-between">
        <Link href="/" className="font-black tracking-[0.18em] text-white hover:text-violet-200 transition">
          {SITE_NAME.toUpperCase()}
        </Link>
        <nav className="flex gap-4 text-sm text-zinc-400">
          <Link href="/terms" className="hover:text-white underline-offset-4 hover:underline">Terms</Link>
          <Link href="/privacy" className="hover:text-white underline-offset-4 hover:underline">Privacy</Link>
        </nav>
      </header>
      <main className="max-w-3xl mx-auto px-5 pb-16">
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-zinc-500">Last updated {LEGAL_UPDATED}</p>
        <div className="mt-8 space-y-8 leading-relaxed [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:text-cyan-300 [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
        <p className="mt-12 pt-6 border-t border-white/10 text-sm text-zinc-500">
          Questions?{' '}
          {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : 'Contact us through the links on the home page.'}
        </p>
      </main>
    </div>
  );
}
