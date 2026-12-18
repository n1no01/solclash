import type { BattleStep } from '@/lib/BattleEngine';
import { ELEMENT_COLOR } from '@/lib/elements';

export interface StepImpact {
  /** 0 = no hit effects (an effect step), 3 = the heaviest hit. */
  level: 0 | 1 | 2 | 3;
  color: string;
}

const NEUTRAL = '#e4e4e7';

/**
 * How hard a step hits, and in which colour. The level grows with the damage, and a Legendary or a very strong
 * card winning its lane hits one level harder. The colour is the element of the card that won the lane.
 */
export function impactOf(step: BattleStep): StepImpact {
  if (step.kind === 'effect') return { level: 0, color: NEUTRAL };
  if (step.kind === 'tie' || !step.winner) return { level: 1, color: NEUTRAL };

  const card = step.winner === 'player' ? step.playerBoard[step.col] : step.aiBoard[step.col];
  const dmg = Math.max(0, step.winner === 'player' ? -step.aiLpDelta : -step.playerLpDelta);
  const color = step.kind === 'shield' ? '#67e8f9' : card ? ELEMENT_COLOR[card.element] : NEUTRAL;
  if (step.kind === 'shield') return { level: 1, color };

  const base = dmg >= 1000 ? 3 : dmg >= 400 ? 2 : 1;
  const strong = card ? card.rarity === 'LEGENDARY' || card.currentAtk >= 2300 : false;
  return { level: Math.min(3, base + (strong ? 1 : 0)) as 1 | 2 | 3, color };
}

/** Index of the step that takes a player to 0 LP, or -1 when nobody falls this round. */
export function lethalIndex(steps: BattleStep[], startMe: number, startFoe: number): number {
  let me = startMe;
  let foe = startFoe;
  for (let i = 0; i < steps.length; i++) {
    me += steps[i].playerLpDelta;
    foe += steps[i].aiLpDelta;
    if (me <= 0 || foe <= 0) return i;
  }
  return -1;
}
