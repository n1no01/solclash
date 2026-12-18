import { CARDS_DATABASE } from './cards';
import type { CardData } from '@/types/game';

/** A scripted practice match for new players: fixed hands, fixed enemy lanes and a tip for every round. */
export interface GuidedScript {
  rounds: number;
  /** The hand the player gets in each round. */
  hands: CardData[][];
  /** What the enemy plays in each round, lane by lane. */
  foeBoards: Array<Array<CardData | null>>;
  tips: string[];
  foeName: string;
}

const pick = (ids: string[]): CardData[] =>
  ids.map((id) => CARDS_DATABASE.find((c) => c.id === id)).filter((c): c is CardData => Boolean(c));

const lanes = (ids: Array<string | null>): Array<CardData | null> =>
  ids.map((id) => (id ? (CARDS_DATABASE.find((c) => c.id === id) ?? null) : null));

/**
 * Three rounds. The cards are all from the original set (c01 to c50), so the script keeps working
 * however the card list grows.
 *  1. Placing cards, and what an empty lane means.
 *  2. Element advantage (Water against Fire).
 *  3. Boost effects, and finishing the fight.
 */
export function buildGuidedScript(): GuidedScript {
  return {
    rounds: 3,
    foeName: 'Training Bot',
    hands: [
      pick(['c01', 'c13', 'c09', 'c11', 'c05']),
      pick(['c09', 'c14', 'c04', 'c07', 'c11']),
      pick(['c10', 'c28', 'c02', 'c12', 'c08']),
    ],
    foeBoards: [
      lanes(['c19', null, null]),
      lanes(['c44', 'c19', null]),
      lanes(['c47', null, 'c25']),
    ],
    tips: [
      'Round 1: tap Inferno Dragon, then tap a lane. Fill two or three lanes and press BATTLE. A card with an empty lane across from it hits the enemy life points directly.',
      'Round 2: the enemy plays Fire cards. Water beats Fire, so a Water card gets +15% ATK in a clash. Try Tidal Guardian and Frost Archmage, then press BATTLE.',
      'Final round: Solana Champion boosts every card you place by +500 ATK. Play it with two more strong cards and finish the fight.',
    ],
  };
}
