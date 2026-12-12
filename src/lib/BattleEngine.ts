import { BoardCard, CardData } from '@/types/game';

export function toBoardCard(card: CardData): BoardCard {
  return {
    ...card,
    instanceId: `${card.id}-${Math.random().toString(36).substring(2, 9)}`,
    currentAtk: card.atk,
    hasShield: card.effect.type === 'SHIELD',
    isDestroyed: false,
  };
}

export interface RoundResult {
  playerBoard: (BoardCard | null)[];
  aiBoard: (BoardCard | null)[];
  playerLpDelta: number;
  aiLpDelta: number;
  logs: string[];
}

export function resolveBattleRound(
  pBoardInput: (BoardCard | null)[],
  aiBoardInput: (BoardCard | null)[]
): RoundResult {
  const pBoard = pBoardInput.map((c) => (c ? { ...c } : null));
  const aiBoard = aiBoardInput.map((c) => (c ? { ...c } : null));
  
  let playerLpDelta = 0;
  let aiLpDelta = 0;
  const logs: string[] = [];

  // PHASE 1: Effects trigger left-to-right (Column 0, 1, 2)
  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col];
    const aiCard = aiBoard[col];

    if (pCard && !pCard.isDestroyed) {
      applyEffect(pCard, pBoard, aiBoard, col, true, (pDelta, aiDelta, msg) => {
        playerLpDelta += pDelta;
        aiLpDelta += aiDelta;
        if (msg) logs.push(msg);
      });
    }

    if (aiCard && !aiCard.isDestroyed) {
      applyEffect(aiCard, aiBoard, pBoard, col, false, (aiDelta, pDelta, msg) => {
        playerLpDelta += pDelta;
        aiLpDelta += aiDelta;
        if (msg) logs.push(msg);
      });
    }
  }

  // PHASE 2: Column Clashes
  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col] && !pBoard[col]?.isDestroyed ? pBoard[col] : null;
    const aiCard = aiBoard[col] && !aiBoard[col]?.isDestroyed ? aiBoard[col] : null;

    if (pCard && !aiCard) {
      aiLpDelta -= pCard.currentAtk;
      logs.push(`[C${col + 1}] ${pCard.name} strikes directly (-${pCard.currentAtk} LP)`);
    } else if (!pCard && aiCard) {
      playerLpDelta -= aiCard.currentAtk;
      logs.push(`[C${col + 1}] Enemy ${aiCard.name} strikes directly (-${aiCard.currentAtk} LP)`);
    } else if (pCard && aiCard) {
      if (pCard.currentAtk > aiCard.currentAtk) {
        const diff = pCard.currentAtk - aiCard.currentAtk;
        const pierce = pCard.effect.type === 'PIERCE' ? pCard.effect.value : 0;
        aiLpDelta -= (diff + pierce);

        if (aiCard.hasShield) {
          aiCard.hasShield = false;
          logs.push(`[C${col + 1}] ${pCard.name} breaks ${aiCard.name}'s Shield (-${diff + pierce} LP)`);
        } else {
          aiCard.isDestroyed = true;
          logs.push(`[C${col + 1}] ${pCard.name} destroys ${aiCard.name} (-${diff + pierce} LP)`);
        }
      } else if (aiCard.currentAtk > pCard.currentAtk) {
        const diff = aiCard.currentAtk - pCard.currentAtk;
        const pierce = aiCard.effect.type === 'PIERCE' ? aiCard.effect.value : 0;
        playerLpDelta -= (diff + pierce);

        if (pCard.hasShield) {
          pCard.hasShield = false;
          logs.push(`[C${col + 1}] ${aiCard.name} breaks your Shield (-${diff + pierce} LP)`);
        } else {
          pCard.isDestroyed = true;
          logs.push(`[C${col + 1}] ${aiCard.name} destroys your ${pCard.name} (-${diff + pierce} LP)`);
        }
      } else {
        if (!pCard.hasShield) pCard.isDestroyed = true;
        else pCard.hasShield = false;

        if (!aiCard.hasShield) aiCard.isDestroyed = true;
        else aiCard.hasShield = false;

        logs.push(`[C${col + 1}] Tie! Both cards fall.`);
      }
    }
  }

  return { playerBoard: pBoard, aiBoard, playerLpDelta, aiLpDelta, logs };
}

function applyEffect(
  source: BoardCard,
  allyBoard: (BoardCard | null)[],
  enemyBoard: (BoardCard | null)[],
  col: number,
  isPlayer: boolean,
  callback: (selfLp: number, enemyLp: number, log: string) => void
) {
  const prefix = isPlayer ? 'Your' : 'Enemy';
  switch (source.effect.type) {
    case 'BOOST_ALL':
      allyBoard.forEach((c) => {
        if (c && !c.isDestroyed) c.currentAtk += source.effect.value;
      });
      callback(0, 0, `${prefix} ${source.name} boosts allies by +${source.effect.value} ATK`);
      break;
    case 'HEAL':
      callback(source.effect.value, 0, `${prefix} ${source.name} heals +${source.effect.value} LP`);
      break;
    case 'DRAIN':
      callback(source.effect.value, -source.effect.value, `${prefix} ${source.name} drains ${source.effect.value} LP`);
      break;
    case 'DESTROY_OPP':
      const target = enemyBoard[col];
      if (target && !target.isDestroyed) {
        if (target.hasShield) {
          target.hasShield = false;
          callback(0, 0, `${prefix} ${source.name} strips ${target.name}'s Shield`);
        } else {
          target.isDestroyed = true;
          callback(0, 0, `${prefix} ${source.name} destroys ${target.name} by effect`);
        }
      }
      break;
  }
}