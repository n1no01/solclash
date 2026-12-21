import type { Metadata } from 'next';
import { LoreStory } from '@/components/LoreStory';
import { SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: 'The Shattered Cradle',
  description: `The story behind ${SITE_NAME}: the Source shattered, and six factions fight over its shards.`,
};

export default function LorePage() {
  return <LoreStory />;
}
