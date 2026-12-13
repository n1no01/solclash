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

export type StepKind = 'effect' | 'strike' | 'clash' | 'tie' | 'shield';

/** One visible moment of a round, with a full snapshot of both boards after it happened. */
export interface BattleStep {
  kind: StepKind;
  col: number; // 0..2
  text: string;
  playerBoard: (BoardCard | null)[];
  aiBoard: (BoardCard | null)[];
  playerLpDelta: number; // LP change caused by THIS step
  aiLpDelta: number;
}

export interface RoundResult {
  playerBoard: (BoardCard | null)[];
  aiBoard: (BoardCard | null)[];
  playerLpDelta: number;
  aiLpDelta: number;
  logs: string[];
  steps: BattleStep[];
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
  const steps: BattleStep[] = [];
  const clone = (b: (BoardCard | null)[]) => b.map((c) => (c ? { ...c } : null));
  const addStep = (
    kind: StepKind,
    col: number,
    text: string,
    playerDelta: number,
    aiDelta: number
  ) => {
    logs.push(text);
    steps.push({
      kind,
      col,
      text,
      playerBoard: clone(pBoard),
      aiBoard: clone(aiBoard),
      playerLpDelta: playerDelta,
      aiLpDelta: aiDelta,
    });
  };

  // PHASE 1: Effects trigger left-to-right (Column 0, 1, 2)
  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col];
    const aiCard = aiBoard[col];

    if (pCard && !pCard.isDestroyed) {
      applyEffect(pCard, pBoard, aiBoard, col, true, (pDelta, aiDelta, msg) => {
        playerLpDelta += pDelta;
        aiLpDelta += aiDelta;
        if (msg) addStep('effect', col, msg, pDelta, aiDelta);
      });
    }

    if (aiCard && !aiCard.isDestroyed) {
      applyEffect(aiCard, aiBoard, pBoard, col, false, (aiDelta, pDelta, msg) => {
        playerLpDelta += pDelta;
        aiLpDelta += aiDelta;
        if (msg) addStep('effect', col, msg, pDelta, aiDelta);
      });
    }
  }

  // PHASE 2: Column Clashes
  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col] && !pBoard[col]?.isDestroyed ? pBoard[col] : null;
    const aiCard = aiBoard[col] && !aiBoard[col]?.isDestroyed ? aiBoard[col] : null;

    if (pCard && !aiCard) {
      aiLpDelta -= pCard.currentAtk;
      addStep('strike', col, `${pCard.name} strikes directly!`, 0, -pCard.currentAtk);
    } else if (!pCard && aiCard) {
      playerLpDelta -= aiCard.currentAtk;
      addStep('strike', col, `Enemy ${aiCard.name} strikes directly!`, -aiCard.currentAtk, 0);
    } else if (pCard && aiCard) {
      if (pCard.currentAtk > aiCard.currentAtk) {
        const diff = pCard.currentAtk - aiCard.currentAtk;
        const pierce = pCard.effect.type === 'PIERCE' ? pCard.effect.value : 0;
        aiLpDelta -= (diff + pierce);

        if (aiCard.hasShield) {
          aiCard.hasShield = false;
          addStep('shield', col, `${pCard.name} breaks ${aiCard.name}'s Shield`, 0, -(diff + pierce));
        } else {
          aiCard.isDestroyed = true;
          addStep('clash', col, `${pCard.name} destroys ${aiCard.name}`, 0, -(diff + pierce));
        }
      } else if (aiCard.currentAtk > pCard.currentAtk) {
        const diff = aiCard.currentAtk - pCard.currentAtk;
        const pierce = aiCard.effect.type === 'PIERCE' ? aiCard.effect.value : 0;
        playerLpDelta -= (diff + pierce);

        if (pCard.hasShield) {
          pCard.hasShield = false;
          addStep('shield', col, `${aiCard.name} breaks your Shield`, -(diff + pierce), 0);
        } else {
          pCard.isDestroyed = true;
          addStep('clash', col, `${aiCard.name} destroys your ${pCard.name}`, -(diff + pierce), 0);
        }
      } else {
        if (!pCard.hasShield) pCard.isDestroyed = true;
        else pCard.hasShield = false;

        if (!aiCard.hasShield) aiCard.isDestroyed = true;
        else aiCard.hasShield = false;

        addStep('tie', col, 'Tie! Equal ATK, both cards fall.', 0, 0);
      }
    }
  }

  return { playerBoard: pBoard, aiBoard, playerLpDelta, aiLpDelta, logs, steps };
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
    case 'WEAKEN': {
      // Lowers the ATK of the opposing card in the same column. Shield does not stop it.
      const foe = enemyBoard[col];
      if (foe && !foe.isDestroyed) {
        const before = foe.currentAtk;
        foe.currentAtk = Math.max(0, foe.currentAtk - source.effect.value);
        const lost = before - foe.currentAtk;
        callback(0, 0, `${prefix} ${source.name} weakens ${foe.name} by -${lost} ATK`);
      }
      break;
    }
    case 'SYNERGY': {
      // +value ATK for every OTHER living card of the same element on the same side.
      const mates = allyBoard.filter(
        (c) => c && c !== source && !c.isDestroyed && c.element === source.element
      ).length;
      if (mates > 0) {
        const bonus = mates * source.effect.value;
        source.currentAtk += bonus;
        callback(
          0,
          0,
          `${prefix} ${source.name} gains +${bonus} ATK from ${mates} ${source.element} ally${mates > 1 ? ' cards' : ''}`
        );
      }
      break;
    }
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