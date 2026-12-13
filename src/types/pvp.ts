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
  defender: { wallet: string; deckName: string; rating: number };
  status: 'active' | 'finished';
  result?: 'win' | 'loss' | 'draw';
  ratingDelta?: number;
  newRating?: number;
}

export interface PvpOpponent {
  wallet: string;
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
