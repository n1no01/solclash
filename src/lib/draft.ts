import { CARDS_DATABASE, MAX_COPIES_PER_DECK } from '@/data/cards';
import type { CardData, Rarity } from '@/types/game';
import { DRAFT_WEIGHTS, GAUNTLET_DECK_SIZE, GAUNTLET_OFFER_SIZE, foeWeights } from '@/data/gauntlet';

/** Draft helpers with no server code in them, so the browser (guest Gauntlet) can use them too. */

function weightedPick<T>(items: T[], weight: (t: T) => number, rng = Math.random): T | null {
  const total = items.reduce((s, i) => s + weight(i), 0);
  if (items.length === 0 || total <= 0) return items[0] ?? null;
  let r = rng() * total;
  for (const i of items) {
    r -= weight(i);
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

function copiesIn(ids: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
  return m;
}

/** Three different cards the player can still take (at most 2 copies of a card in a deck). */
export function makeOffer(picks: string[], rng = Math.random): string[] {
  const have = copiesIn(picks);
  const pool = CARDS_DATABASE.filter((c) => (have.get(c.id) ?? 0) < MAX_COPIES_PER_DECK);
  const out: CardData[] = [];
  while (out.length < GAUNTLET_OFFER_SIZE && pool.length > 0) {
    const c = weightedPick(pool, (x) => DRAFT_WEIGHTS[x.rarity], rng);
    if (!c) break;
    out.push(c);
    pool.splice(pool.indexOf(c), 1);
  }
  return out.map((c) => c.id);
}

/** A 20 card deck for the opponent of a stage. Rarity weights rise with the stage. */
export function buildFoeDeck(stage: number, rng = Math.random): string[] {
  const w = foeWeights(stage);
  const deck: string[] = [];
  const have = new Map<string, number>();
  const pool = [...CARDS_DATABASE];
  while (deck.length < GAUNTLET_DECK_SIZE) {
    const c = weightedPick(pool, (x) => w[x.rarity as Rarity], rng);
    if (!c) break;
    deck.push(c.id);
    const n = (have.get(c.id) ?? 0) + 1;
    have.set(c.id, n);
    if (n >= MAX_COPIES_PER_DECK) pool.splice(pool.indexOf(c), 1);
  }
  return deck;
}

