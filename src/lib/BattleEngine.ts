import { BoardCard, CardData, ElementType } from '@/types/game';

/** Extra ATK (as a share) a card gets in a clash against an element it beats. Change this to tune the whole game. */
export const ELEMENT_BONUS = 0.15;

/**
 * Element advantage: one closed circle, so every element beats exactly one and loses to exactly one.
 * Fire > Wind > Light > Dark > Earth > Water > Fire.
 */
export const ELEMENT_BEATS: Record<ElementType, ElementType> = {
  FIRE: 'WIND',
  WIND: 'LIGHT',
  LIGHT: 'DARK',
  DARK: 'EARTH',
  EARTH: 'WATER',
  WATER: 'FIRE',
};

export const hasElementEdge = (attacker: ElementType, defender: ElementType) => ELEMENT_BEATS[attacker] === defender;

/** ATK used in a clash: the current ATK, plus the element bonus when the card has the edge. */
export function clashAtk(card: BoardCard, foe: BoardCard): number {
  if (!hasElementEdge(card.element, foe.element)) return card.currentAtk;
  return Math.round((card.currentAtk * (1 + ELEMENT_BONUS)) / 10) * 10;
}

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

const cap = (e: string) => e.charAt(0) + e.slice(1).toLowerCase();

/** One visible moment of a round, with a full snapshot of both boards after it happened. */
export interface BattleStep {
  kind: StepKind;
  col: number; // 0..2
  text: string;
  playerBoard: (BoardCard | null)[];
  aiBoard: (BoardCard | null)[];
  playerLpDelta: number; // LP change caused by THIS step
  aiLpDelta: number;
  /** Who won the lane in a clash or strike. Used for hit effects. Missing for effects and ties. */
  winner?: 'player' | 'ai';
}

export interface RoundResult {
  playerBoard: (BoardCard | null)[];
  aiBoard: (BoardCard | null)[];
  playerLpDelta: number;
  aiLpDelta: number;
  logs: string[];
  steps: BattleStep[];
}

/**
 * Plays one round. Pass both players' LP from before the round so the round stops at the final blow:
 * once a step takes a player to 0 LP, nothing after it is played or counted.
 */
export function resolveBattleRound(
  pBoardInput: (BoardCard | null)[],
  aiBoardInput: (BoardCard | null)[],
  startPlayerLp?: number,
  startAiLp?: number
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
    aiDelta: number,
    winner?: 'player' | 'ai'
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
      winner,
    });
  };

  // PHASE 0: Silence. Both sides are marked first, so it does not matter who acts first.
  const silenced: Array<{ foe: BoardCard; text: string }> = [];
  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col];
    const aiCard = aiBoard[col];
    if (pCard?.effect.type === 'SILENCE' && aiCard) silenced.push({ foe: aiCard, text: `Your ${pCard.name} silences ${aiCard.name}` });
    if (aiCard?.effect.type === 'SILENCE' && pCard) silenced.push({ foe: pCard, text: `Enemy ${aiCard.name} silences ${pCard.name}` });
  }
  for (const { foe, text } of silenced) {
    foe.silenced = true;
    addStep('effect', pBoard.findIndex((c) => c === foe) >= 0 ? pBoard.findIndex((c) => c === foe) : aiBoard.findIndex((c) => c === foe), text, 0, 0);
  }

  // PHASE 1: Effects trigger left-to-right (Column 0, 1, 2)
  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col];
    const aiCard = aiBoard[col];

    // Comeback checks the LP as it stands right now, including heals and drains earlier in this round.
    const pLpNow = startPlayerLp === undefined ? null : startPlayerLp + playerLpDelta;
    const aiLpNow = startAiLp === undefined ? null : startAiLp + aiLpDelta;

    if (pCard && !pCard.isDestroyed) {
      const behind = pLpNow !== null && aiLpNow !== null && pLpNow < aiLpNow;
      applyEffect(pCard, pBoard, aiBoard, col, true, behind, (pDelta, aiDelta, msg) => {
        playerLpDelta += pDelta;
        aiLpDelta += aiDelta;
        if (msg) addStep('effect', col, msg, pDelta, aiDelta);
      });
    }

    if (aiCard && !aiCard.isDestroyed) {
      // The player's effect above may have changed the LP, so read it again for the enemy card.
      const pNow = startPlayerLp === undefined ? null : startPlayerLp + playerLpDelta;
      const aiNow = startAiLp === undefined ? null : startAiLp + aiLpDelta;
      const behind = pNow !== null && aiNow !== null && aiNow < pNow;
      applyEffect(aiCard, aiBoard, pBoard, col, false, behind, (aiDelta, pDelta, msg) => {
        playerLpDelta += pDelta;
        aiLpDelta += aiDelta;
        if (msg) addStep('effect', col, msg, pDelta, aiDelta);
      });
    }
  }

  // PHASE 2: Column Clashes. A card with the element edge fights with +ELEMENT_BONUS ATK.
  const pierceOf = (c: BoardCard) => (c.effect.type === 'PIERCE' && !c.silenced ? c.effect.value : 0);
  const reflectOf = (c: BoardCard) => (c.effect.type === 'REFLECT' && !c.silenced ? c.effect.value : 0);
  const edgeNote = (winner: BoardCard, loser: BoardCard) =>
    hasElementEdge(winner.element, loser.element) ? ` (${cap(winner.element)} edge +${Math.round(ELEMENT_BONUS * 100)}%)` : '';

  for (let col = 0; col < 3; col++) {
    const pCard = pBoard[col] && !pBoard[col]?.isDestroyed ? pBoard[col] : null;
    const aiCard = aiBoard[col] && !aiBoard[col]?.isDestroyed ? aiBoard[col] : null;

    if (pCard && !aiCard) {
      aiLpDelta -= pCard.currentAtk;
      addStep('strike', col, `${pCard.name} strikes directly!`, 0, -pCard.currentAtk, 'player');
    } else if (!pCard && aiCard) {
      playerLpDelta -= aiCard.currentAtk;
      addStep('strike', col, `Enemy ${aiCard.name} strikes directly!`, -aiCard.currentAtk, 0, 'ai');
    } else if (pCard && aiCard) {
      const pAtk = clashAtk(pCard, aiCard);
      const aAtk = clashAtk(aiCard, pCard);
      if (pAtk > aAtk) {
        const dmg = pAtk - aAtk + pierceOf(pCard);
        const back = reflectOf(aiCard); // thorns hurt the winner's owner
        aiLpDelta -= dmg;
        playerLpDelta -= back;
        const note = edgeNote(pCard, aiCard) + (back ? ` and takes ${back} reflected damage` : '');
        if (aiCard.hasShield) {
          aiCard.hasShield = false;
          addStep('shield', col, `${pCard.name} breaks ${aiCard.name}'s Shield${note}`, -back, -dmg, 'player');
        } else {
          aiCard.isDestroyed = true;
          addStep('clash', col, `${pCard.name} destroys ${aiCard.name}${note}`, -back, -dmg, 'player');
        }
      } else if (aAtk > pAtk) {
        const dmg = aAtk - pAtk + pierceOf(aiCard);
        const back = reflectOf(pCard);
        playerLpDelta -= dmg;
        aiLpDelta -= back;
        const note = edgeNote(aiCard, pCard) + (back ? ` and takes ${back} reflected damage` : '');
        if (pCard.hasShield) {
          pCard.hasShield = false;
          addStep('shield', col, `${aiCard.name} breaks your Shield${note}`, -dmg, -back, 'ai');
        } else {
          pCard.isDestroyed = true;
          addStep('clash', col, `${aiCard.name} destroys your ${pCard.name}${note}`, -dmg, -back, 'ai');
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

  if (startPlayerLp !== undefined && startAiLp !== undefined) {
    let me = startPlayerLp;
    let foe = startAiLp;
    for (let i = 0; i < steps.length; i++) {
      me += steps[i].playerLpDelta;
      foe += steps[i].aiLpDelta;
      if (me <= 0 || foe <= 0) {
        // The match ends here: drop the later steps and count only the LP changes up to this one.
        const kept = steps.slice(0, i + 1);
        return {
          playerBoard: kept[i].playerBoard,
          aiBoard: kept[i].aiBoard,
          playerLpDelta: kept.reduce((n, st) => n + st.playerLpDelta, 0),
          aiLpDelta: kept.reduce((n, st) => n + st.aiLpDelta, 0),
          logs: logs.slice(0, i + 1),
          steps: kept,
        };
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
  /** True when this card's owner has fewer life points than the opponent right now. */
  behind: boolean,
  callback: (selfLp: number, enemyLp: number, log: string) => void
) {
  const prefix = isPlayer ? 'Your' : 'Enemy';
  if (source.silenced) return; // an enemy Silence stopped this effect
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
    case 'RALLY': {
      // The cards in the lanes right next to this one gain +value ATK.
      let rallied = 0;
      for (const side of [col - 1, col + 1]) {
        const mate = allyBoard[side];
        if (mate && !mate.isDestroyed) {
          mate.currentAtk += source.effect.value;
          rallied++;
        }
      }
      if (rallied > 0) callback(0, 0, `${prefix} ${source.name} rallies ${rallied === 1 ? 'a neighbour' : 'both neighbours'} by +${source.effect.value} ATK`);
      break;
    }
    case 'COMEBACK': {
      // +value ATK while the owner has fewer life points than the opponent.
      if (behind) {
        source.currentAtk += source.effect.value;
        callback(0, 0, `${prefix} ${source.name} fights back: +${source.effect.value} ATK while behind on LP`);
      }
      break;
    }
    case 'DESTROY_OPP': {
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
}