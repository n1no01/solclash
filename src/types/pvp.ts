import type { CardData } from '@/types/game';

export const PVP_MAX_ROUNDS = 6;
export const PVP_START_LP = 8000;
export const PVP_HAND_SIZE = 5;

/** What the browser is allowed to know about a running match. The defender's deck stays on the server. */
export interface PvpClientState {
  matchId: number;
  round: number;
  attackerLp: number;
  defenderLp: number;
  hand: CardData[];
  deckCount: number;
  defender: { wallet: string; name: string; bot: boolean; deckName: string; rating: number };
  status: 'active' | 'finished';
  result?: 'win' | 'loss' | 'draw';
  ratingDelta?: number;
  newRating?: number;
  /** True when this win earned a free pack. */
  freePackEarned?: boolean;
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
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}
