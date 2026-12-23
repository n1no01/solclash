import type { BoardCard } from '@/types/game';
import type { StoryRule } from '@/data/story';

type Board = (BoardCard | null)[];

const scale = (atk: number, pct: number) => Math.round((atk * (1 + pct / 100)) / 10) * 10;

/**
 * Applies a level rule to a freshly built board, before the round is played.
 * Only the starting ATK changes, so every card effect still works as printed.
 */
export function applyRule(board: Board, side: 'me' | 'foe', rule: StoryRule | undefined): Board {
  if (!rule) return board;
  const all = side === 'me' ? rule.myAtkPct : rule.foeAtkPct;
  const el = side === 'me' ? rule.myElementPct : rule.foeElementPct;
  if (!all && !el) return board;
  return board.map((c) => {
    if (!c) return c;
    let pct = all ?? 0;
    if (el && c.element === el.element) pct += el.pct;
    return pct ? { ...c, currentAtk: scale(c.currentAtk, pct) } : c;
  });
}
