import type { Rarity } from '@/types/game';

/** A player owns at most this many copies of a card. Extra copies become shards. */
export const MAX_COPIES_OWNED = 2;

/** Shards a duplicate (a copy beyond the second) is worth. */
export const SHARD_VALUE: Record<Rarity, number> = {
  COMMON: 5,
  RARE: 20,
  EPIC: 100,
  LEGENDARY: 400,
};

/** Shards needed to craft one copy. null = cannot be crafted (for now). */
export const CRAFT_COST: Record<Rarity, number | null> = {
  COMMON: 40,
  RARE: 120,
  EPIC: 800,
  LEGENDARY: null,
};

/** Ranked wins needed for one free pack. */
export const FREE_PACK_WINS = 5;
/** Free packs a player can earn per week (the week starts on Monday, UTC). */
export const FREE_PACKS_PER_WEEK = 3;
