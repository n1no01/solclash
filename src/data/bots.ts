import { CARDS_DATABASE } from './cards';

export interface BotDef {
  id: string;
  name: string;
  rating: number;
  deckName: string;
  /** card id -> copies. Exactly 20 cards, at most 2 copies each. */
  deck: Record<string, number>;
}

const two = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, 2]));

/** Practice opponents. They are always available, so the PvP lobby is never empty. */
export const BOTS: BotDef[] = [
  {
    id: 'rookie',
    name: 'Rookie Bot',
    rating: 800,
    deckName: 'Commons only',
    deck: two(['c07', 'c09', 'c11', 'c13', 'c19', 'c28', 'c36', 'c38', 'c44', 'c47']),
  },
  {
    id: 'veteran',
    name: 'Veteran Bot',
    rating: 1050,
    deckName: 'Rare arsenal',
    deck: two(['c03', 'c04', 'c05', 'c08', 'c14', 'c16', 'c24', 'c27', 'c33', 'c40']),
  },
  {
    id: 'champion',
    name: 'Champion Bot',
    rating: 1300,
    deckName: 'Epics and Legends',
    deck: {
      c01: 1, c10: 1, c18: 1, c22: 1, c30: 1,
      c02: 2, c06: 2, c12: 2, c15: 2, c17: 2,
      c21: 1, c37: 1, c42: 1, c48: 1, c50: 1,
    },
  },
];

export const BOT_PREFIX = 'bot:';
export const botWallet = (id: string) => `${BOT_PREFIX}${id}`;
export const isBotWallet = (wallet: string) => wallet.startsWith(BOT_PREFIX);
export const getBot = (wallet: string): BotDef | undefined =>
  BOTS.find((b) => botWallet(b.id) === wallet);

/** The bot's deck as a flat list of 20 card ids, or null if a card no longer exists. */
export function botDeckIds(bot: BotDef): string[] | null {
  const ids = Object.entries(bot.deck).flatMap(([id, n]) => Array(n).fill(id) as string[]);
  if (ids.length !== 20) return null;
  if (!ids.every((id) => CARDS_DATABASE.some((c) => c.id === id))) return null;
  return ids;
}
