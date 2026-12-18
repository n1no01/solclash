import type { Rarity } from '@/types/game';

/** Cards a Gauntlet deck is built from (one pick each). */
export const GAUNTLET_DECK_SIZE = 20;
/** The run ends after this many lost (or drawn) fights. The first loss ends it. */
export const GAUNTLET_MAX_LOSSES = 1;
/** Fights in a run. Winning all of them is a perfect run. */
export const GAUNTLET_MAX_WINS = 5;
/** Runs a player can start per 24 hours. */
export const GAUNTLET_DAILY_RUNS = 3;
/** Cards per offer. */
export const GAUNTLET_OFFER_SIZE = 3;

/** Chance weights for a card to show up in a draft offer. */
export const DRAFT_WEIGHTS: Record<Rarity, number> = { COMMON: 45, RARE: 35, EPIC: 15, LEGENDARY: 5 };

/** Shards for every win. Change these to tune the economy. */
export const SHARDS_PER_WIN = 5;
/** Wins needed for a free pack (a perfect run). */
export const PACK_AT_WINS = 5;

export function rewardFor(wins: number): { shards: number; pack: number } {
  return { shards: wins * SHARDS_PER_WIN, pack: wins >= PACK_AT_WINS ? 1 : 0 };
}

/** Opponents get tougher with every win. Fight n uses stage n (1 to 5). */
export const FOE_NAMES = ['Scavenger', 'Duelist', 'Knight', 'Warlord', 'Gauntlet Master'];

/** Rarity weights for the opponent deck: from mostly Common at stage 1 to many Epic and Legendary at the last stage. */
export function foeWeights(stage: number): Record<Rarity, number> {
  const t = Math.min(1, Math.max(0, (stage - 1) / (GAUNTLET_MAX_WINS - 1)));
  return {
    COMMON: 70 - 60 * t,
    RARE: 25 + 5 * t,
    EPIC: 5 + 35 * t,
    LEGENDARY: 20 * t,
  };
}
