export type ElementType = 'FIRE' | 'WATER' | 'EARTH' | 'WIND' | 'LIGHT' | 'DARK';
export type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type EffectType = 'NONE' | 'BOOST_ALL' | 'DESTROY_OPP' | 'PIERCE' | 'HEAL' | 'DRAIN' | 'SHIELD' | 'WEAKEN' | 'SYNERGY' | 'REFLECT' | 'RALLY' | 'SILENCE' | 'COMEBACK';

export interface CardEffect {
  type: EffectType;
  value: number;
  description: string;
}

export interface CardData {
  id: string;
  name: string;
  atk: number;
  element: ElementType;
  rarity: Rarity;
  image: string;
  effect: CardEffect;
}

export interface BoardCard extends CardData {
  instanceId: string;
  currentAtk: number;
  hasShield: boolean;
  isDestroyed?: boolean;
  /** An enemy Silence stopped this card's effect for the round. */
  silenced?: boolean;
}