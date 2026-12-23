import type { CardData } from '@/types/game';

export const PVP_MAX_ROUNDS = 6;
export const PVP_START_LP = 8000;
export const PVP_HAND_SIZE = 5;

/** What the browser is allowed to know about a running match. The defender's deck stays on the server. */
/** Progress of a Gauntlet run, sent with every Gauntlet fight. */
export interface GauntletSummary {
  wins: number;
  losses: number;
  maxWins: number;
  maxLosses: number;
  /** Stage of the next (or current) fight. */
  stage: number;
  over: boolean;
  /** Reward, only filled when the run is over. */
  shards: number;
  pack: number;
}

/** Result of a Story fight, sent with the final state. */
export interface StorySummary {
  levelId: string;
  levelName: string;
  /** Stars earned in this fight (0 on a loss). */
  stars: number;
  firstClear: boolean;
  shards: number;
  pack: number;
  /** Card id of the chapter reward, only when this win finished the chapter. */
  chapterCard?: string;
  /** Set when the player already owned the maximum copies: the card was paid as this many shards instead. */
  chapterCardShards?: number;
  /** Lines shown after a win. */
  after: string[];
  /** Id of the next level, when there is one. */
  nextLevelId?: string;
}

export interface PvpClientState {
  matchId: number;
  round: number;
  attackerLp: number;
  defenderLp: number;
  hand: CardData[];
  deckCount: number;
  /** My own display name (username or shortened wallet). */
  meName: string;
  defender: { wallet: string; name: string; bot: boolean; deckName: string; rating: number };
  status: 'active' | 'finished';
  result?: 'win' | 'loss' | 'draw';
  ratingDelta?: number;
  newRating?: number;
  /** True when this win earned a free pack. */
  freePackEarned?: boolean;
  /** Present in Gauntlet fights. */
  gauntlet?: GauntletSummary;
  /** Present in Story fights, filled when the fight is over. */
  story?: StorySummary;
}

export interface PvpOpponent {
  wallet: string;
  name: string;
  bot: boolean;
  deckName: string;
  rating: number;
  wins: number;
  losses: number;
}

export interface LeaderboardRow {
  wallet: string;
  /** Username, or the shortened wallet address when none is set. */
  name: string;
  /** Faction key (an element name), or null. */
  faction?: string | null;
  /** Title from the Story ending the player chose, or null. */
  title?: string | null;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}
