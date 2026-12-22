import type { Metadata } from 'next';
import { LoreStory } from '@/components/LoreStory';
import { SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: `The Shattered Cradle | ${SITE_NAME}`,
  description: `The story behind ${SITE_NAME}: the Source shattered, and six factions fight over its shards.`,
  openGraph: {
    title: `The Shattered Cradle — ${SITE_NAME}`,
    description: 'Once, one Source held six elements in balance. Then it shattered.',
    type: 'article',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: `The Shattered Cradle — ${SITE_NAME}`,
    description: 'Six factions. Six shards. One clash. Choose your element.',
    images: ['/og-image.png'],
  },
};

export default function LorePage() {
  return <LoreStory />;
}
