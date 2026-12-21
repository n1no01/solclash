import { FACTIONS, type Faction } from '@/data/lore';

export const FACTION_COOLDOWN_DAYS = 30;

export type FactionKey = Faction['element'];

export function isFactionKey(v: unknown): v is FactionKey {
  return typeof v === 'string' && FACTIONS.some((f) => f.element === v);
}

export function factionOf(key: string | null | undefined): Faction | null {
  return FACTIONS.find((f) => f.element === key) ?? null;
}
