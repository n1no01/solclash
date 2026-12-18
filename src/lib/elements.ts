import type { ElementType } from '@/types/game';

/** One colour per element, used for impact flashes, particles and the summon scene. */
export const ELEMENT_COLOR: Record<ElementType, string> = {
  FIRE: '#ff6b3d',
  WATER: '#38bdf8',
  EARTH: '#d4994f',
  WIND: '#2dd4bf',
  LIGHT: '#fcd34d',
  DARK: '#a78bfa',
};
