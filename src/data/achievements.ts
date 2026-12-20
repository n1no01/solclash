/**
 * Achievements. Each one watches a single number (a "metric") that only ever goes up,
 * so a player can never lose progress. Rewards are paid once, when the player collects them.
 *
 * To add one: add a line to ACHIEVEMENTS below. Nothing else needs to change
 * (a brand new kind of goal also needs a metric in `Metric` and in `readMetrics`).
 * Never change an existing id: collected achievements are remembered by id.
 */
import { CARDS_DATABASE } from '@/data/cards';

export type ElementMetric = 'el_FIRE' | 'el_WATER' | 'el_EARTH' | 'el_WIND' | 'el_LIGHT' | 'el_DARK';

export type Metric =
  | 'wins' // ranked wins (against bots and players)
  | 'played' // ranked matches finished
  | 'losses'
  | 'draws'
  | 'bestStreak' // most ranked wins in a row
  | 'flawless' // wins without losing any LP
  | 'quick' // wins in 3 rounds or fewer
  | 'clutch' // wins with 2000 LP or less left
  | 'upset' // wins against a higher-rated opponent
  | 'rookie' // wins against Rookie Bot
  | 'veteran' // wins against Veteran Bot
  | 'champion' // wins against Champion Bot
  | 'playerWins' // wins against real players
  | 'defenseWins' // times your deck beat a challenger while you were away
  | 'peakRating' // highest rating reached
  | 'gauntlet' // Gauntlet runs finished with all wins
  | 'gauntletPerfect' // Gauntlet runs cleared without a single loss
  | 'gauntletWins' // Gauntlet fights won in total
  | 'owned' // different cards owned
  | 'epic' // different Epic cards owned
  | 'legendary' // different Legendary cards owned
  | 'playsets' // cards owned in 2 or more copies
  | 'elements' // the fewest cards owned in any one element
  | 'packs' // packs opened
  | 'crafts' // cards crafted
  | 'craftLegendary' // Legendary cards crafted
  | 'foils' // cards made foil
  | 'foilLegendary' // Legendary cards made foil
  | 'questsClaimed' // daily quests collected
  | 'bonusDays' // days with all three daily quests finished
  | 'decks' // decks saved
  | 'named' // 1 once a username is set
  | ElementMetric;

export type AchievementGroup = 'Battle' | 'Ranked' | 'Gauntlet' | 'Collection' | 'Elements' | 'Packs and crafting' | 'Daily and profile';

export const GROUP_ORDER: AchievementGroup[] = ['Battle', 'Ranked', 'Gauntlet', 'Collection', 'Elements', 'Packs and crafting', 'Daily and profile'];

export type Tier = 'bronze' | 'silver' | 'gold' | 'diamond';

/** Icon names the modal knows how to draw. */
export type IconKey =
  | 'swords' | 'flame' | 'shield' | 'zap' | 'trend' | 'heart' | 'crown' | 'users' | 'scale' | 'skull' | 'trophy'
  | 'flag' | 'book' | 'gem' | 'layers' | 'package' | 'hammer' | 'sparkles' | 'calendar' | 'user' | 'palette'
  | 'award' | 'medal' | 'star' | 'target' | 'check';

export interface AchievementDef {
  id: string;
  group: AchievementGroup;
  title: string;
  description: string;
  metric: Metric;
  target: number;
  tier: Tier;
  icon: IconKey;
  reward: { shards: number; packs?: number };
  /** Hidden until finished: the list shows "???" instead of the name. */
  secret?: boolean;
}

type Row = [id: string, group: AchievementGroup, tier: Tier, icon: IconKey, title: string, description: string, metric: Metric, target: number, shards: number, packs?: number, secret?: boolean];

const def = ([id, group, tier, icon, title, description, metric, target, shards, packs, secret]: Row): AchievementDef => ({
  id, group, tier, icon, title, description, metric, target, reward: { shards, ...(packs ? { packs } : {}) }, ...(secret ? { secret: true } : {}),
});

const ELEMENT_LIST = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'] as const;
const elementTotal = (el: string) => CARDS_DATABASE.filter((c) => c.element === el).length;
const NAME: Record<string, string> = { FIRE: 'Fire', WATER: 'Water', EARTH: 'Earth', WIND: 'Wind', LIGHT: 'Light', DARK: 'Dark' };
const FLAVOUR: Record<string, [title: string, icon: IconKey]> = {
  FIRE: ['Pyromancer', 'flame'], WATER: ['Tidecaller', 'sparkles'], EARTH: ['Stonekeeper', 'shield'],
  WIND: ['Stormrider', 'zap'], LIGHT: ['Dawnbringer', 'star'], DARK: ['Nightweaver', 'skull'],
};

const ROWS: Row[] = [
  // ---- Battle
  ['first_win', 'Battle', 'bronze', 'swords', 'First blood', 'Win a ranked match.', 'wins', 1, 25],
  ['wins_5', 'Battle', 'bronze', 'swords', 'Warming up', 'Win 5 ranked matches.', 'wins', 5, 40],
  ['wins_10', 'Battle', 'bronze', 'swords', 'Getting the hang of it', 'Win 10 ranked matches.', 'wins', 10, 75],
  ['wins_25', 'Battle', 'silver', 'swords', 'Regular', 'Win 25 ranked matches.', 'wins', 25, 120],
  ['wins_50', 'Battle', 'silver', 'medal', 'Veteran', 'Win 50 ranked matches.', 'wins', 50, 250, 1],
  ['wins_100', 'Battle', 'gold', 'medal', 'Centurion', 'Win 100 ranked matches.', 'wins', 100, 400, 1],
  ['wins_200', 'Battle', 'gold', 'crown', 'Warlord', 'Win 200 ranked matches.', 'wins', 200, 600, 1],
  ['wins_500', 'Battle', 'diamond', 'crown', 'Living legend', 'Win 500 ranked matches.', 'wins', 500, 1000, 2],
  ['played_10', 'Battle', 'bronze', 'flag', 'Taking part', 'Finish 10 ranked matches.', 'played', 10, 30],
  ['played_50', 'Battle', 'silver', 'flag', 'Seasoned', 'Finish 50 ranked matches.', 'played', 50, 100],
  ['played_100', 'Battle', 'gold', 'flag', 'Battle-worn', 'Finish 100 ranked matches.', 'played', 100, 200],
  ['played_250', 'Battle', 'diamond', 'flag', 'Arena regular', 'Finish 250 ranked matches.', 'played', 250, 500, 1],
  ['streak_3', 'Battle', 'bronze', 'flame', 'On a roll', 'Win 3 ranked matches in a row.', 'bestStreak', 3, 50],
  ['streak_5', 'Battle', 'silver', 'flame', 'Hot streak', 'Win 5 ranked matches in a row.', 'bestStreak', 5, 100],
  ['streak_7', 'Battle', 'gold', 'flame', 'Unstoppable', 'Win 7 ranked matches in a row.', 'bestStreak', 7, 200],
  ['streak_10', 'Battle', 'diamond', 'flame', 'Untouchable', 'Win 10 ranked matches in a row.', 'bestStreak', 10, 500, 1],
  ['flawless', 'Battle', 'silver', 'shield', 'Untouched', 'Win a match without losing any LP.', 'flawless', 1, 75],
  ['flawless_5', 'Battle', 'gold', 'shield', 'Spotless', 'Win 5 matches without losing any LP.', 'flawless', 5, 200],
  ['flawless_25', 'Battle', 'diamond', 'shield', 'Perfectionist', 'Win 25 matches without losing any LP.', 'flawless', 25, 600, 1],
  ['quick', 'Battle', 'bronze', 'zap', 'Blitz', 'Win a match in 3 rounds or fewer.', 'quick', 1, 50],
  ['quick_10', 'Battle', 'gold', 'zap', 'Lightning war', 'Win 10 matches in 3 rounds or fewer.', 'quick', 10, 250],
  ['clutch_1', 'Battle', 'silver', 'heart', 'Close call', 'Win a match with 2000 LP or less left.', 'clutch', 1, 75],
  ['clutch_5', 'Battle', 'gold', 'heart', 'Nerves of steel', 'Win 5 matches with 2000 LP or less left.', 'clutch', 5, 250],
  ['upset', 'Battle', 'silver', 'trend', 'Giant slayer', 'Beat an opponent rated higher than you.', 'upset', 1, 75],
  ['upset_5', 'Battle', 'gold', 'trend', 'Underdog', 'Beat higher-rated opponents 5 times.', 'upset', 5, 200],
  ['upset_25', 'Battle', 'diamond', 'trend', 'Giant hunter', 'Beat higher-rated opponents 25 times.', 'upset', 25, 600, 1],
  ['rookie_1', 'Battle', 'bronze', 'target', 'Rookie down', 'Beat Rookie Bot.', 'rookie', 1, 25],
  ['rookie_10', 'Battle', 'silver', 'target', 'Rookie hunter', 'Beat Rookie Bot 10 times.', 'rookie', 10, 100],
  ['veteran_1', 'Battle', 'silver', 'target', 'Veteran down', 'Beat Veteran Bot.', 'veteran', 1, 60],
  ['veteran_10', 'Battle', 'gold', 'target', 'Veteran hunter', 'Beat Veteran Bot 10 times.', 'veteran', 10, 200],
  ['champion', 'Battle', 'gold', 'crown', 'Champion breaker', 'Beat Champion Bot.', 'champion', 1, 100],
  ['champion_10', 'Battle', 'diamond', 'crown', 'Champion slayer', 'Beat Champion Bot 10 times.', 'champion', 10, 400, 1],
  ['player_win', 'Battle', 'bronze', 'users', 'Player versus player', 'Beat another player.', 'playerWins', 1, 50],
  ['player_5', 'Battle', 'silver', 'users', 'Rival', 'Beat other players 5 times.', 'playerWins', 5, 120],
  ['player_25', 'Battle', 'diamond', 'users', 'Nemesis', 'Beat other players 25 times.', 'playerWins', 25, 500, 1],
  ['draw_1', 'Battle', 'bronze', 'scale', 'Stalemate', 'Finish a match in a draw.', 'draws', 1, 50, 0, true],
  ['loss_1', 'Battle', 'bronze', 'skull', 'Lesson learned', 'Lose a ranked match.', 'losses', 1, 20, 0, true],
  ['loss_10', 'Battle', 'silver', 'heart', 'Never give up', 'Lose 10 ranked matches and keep playing.', 'losses', 10, 100, 0, true],

  // ---- Ranked
  ['rating_1100', 'Ranked', 'bronze', 'trend', 'Climbing', 'Reach a rating of 1100.', 'peakRating', 1100, 40],
  ['rating_1250', 'Ranked', 'silver', 'trend', 'Rising star', 'Reach a rating of 1250.', 'peakRating', 1250, 120],
  ['rating_1500', 'Ranked', 'gold', 'trophy', 'Elite', 'Reach a rating of 1500.', 'peakRating', 1500, 300, 1],
  ['rating_1750', 'Ranked', 'diamond', 'trophy', 'Master', 'Reach a rating of 1750.', 'peakRating', 1750, 600, 1],
  ['rating_2000', 'Ranked', 'diamond', 'crown', 'Grandmaster', 'Reach a rating of 2000.', 'peakRating', 2000, 1000, 2],
  ['defense_1', 'Ranked', 'bronze', 'shield', 'Guard duty', 'Your deck wins a defence while you are away.', 'defenseWins', 1, 50],
  ['defense_10', 'Ranked', 'silver', 'shield', 'Fortress', 'Your deck wins 10 defences.', 'defenseWins', 10, 150],
  ['defense_25', 'Ranked', 'gold', 'shield', 'Iron wall', 'Your deck wins 25 defences.', 'defenseWins', 25, 350, 1],

  // ---- Gauntlet
  ['gauntlet_1', 'Gauntlet', 'silver', 'flag', 'Gauntlet cleared', 'Finish a Gauntlet run with all wins.', 'gauntlet', 1, 150],
  ['gauntlet_3', 'Gauntlet', 'gold', 'flag', 'Gauntlet master', 'Clear the Gauntlet 3 times.', 'gauntlet', 3, 300, 1],
  ['gauntlet_10', 'Gauntlet', 'diamond', 'trophy', 'Gauntlet legend', 'Clear the Gauntlet 10 times.', 'gauntlet', 10, 800, 2],
  ['gauntlet_perfect', 'Gauntlet', 'gold', 'star', 'Flawless run', 'Clear the Gauntlet without losing a fight.', 'gauntletPerfect', 1, 400, 1, true],
  ['gauntlet_w10', 'Gauntlet', 'bronze', 'swords', 'Drafter', 'Win 10 Gauntlet fights.', 'gauntletWins', 10, 60],
  ['gauntlet_w50', 'Gauntlet', 'silver', 'swords', 'Draft expert', 'Win 50 Gauntlet fights.', 'gauntletWins', 50, 200],
  ['gauntlet_w100', 'Gauntlet', 'gold', 'swords', 'Draft champion', 'Win 100 Gauntlet fights.', 'gauntletWins', 100, 400, 1],

  // ---- Collection
  ['own_10', 'Collection', 'bronze', 'book', 'First shelf', 'Own 10 different cards.', 'owned', 10, 30],
  ['own_25', 'Collection', 'bronze', 'book', 'Collector', 'Own 25 different cards.', 'owned', 25, 50],
  ['own_50', 'Collection', 'silver', 'book', 'Hoarder', 'Own 50 different cards.', 'owned', 50, 100],
  ['own_60', 'Collection', 'silver', 'book', 'Curator', 'Own 60 different cards.', 'owned', 60, 150],
  ['own_100', 'Collection', 'gold', 'layers', 'Archivist', 'Own 100 different cards.', 'owned', 100, 400, 1],
  ['own_150', 'Collection', 'diamond', 'layers', 'Grand library', 'Own 150 different cards.', 'owned', 150, 700, 1],
  ['own_all', 'Collection', 'diamond', 'crown', 'Complete collection', 'Own every card in the game.', 'owned', CARDS_DATABASE.length, 1500, 3],
  ['epic_1', 'Collection', 'silver', 'gem', 'Purple haze', 'Own an Epic card.', 'epic', 1, 50],
  ['epic_5', 'Collection', 'silver', 'gem', 'Epic taste', 'Own 5 different Epic cards.', 'epic', 5, 150],
  ['epic_15', 'Collection', 'gold', 'gem', 'Epic hoard', 'Own 15 different Epic cards.', 'epic', 15, 400],
  ['legendary_1', 'Collection', 'gold', 'crown', 'Legend found', 'Own a Legendary card.', 'legendary', 1, 100],
  ['legendary_3', 'Collection', 'gold', 'crown', 'Legend trio', 'Own 3 different Legendary cards.', 'legendary', 3, 250],
  ['legendary_5', 'Collection', 'gold', 'crown', 'Hall of legends', 'Own 5 different Legendary cards.', 'legendary', 5, 400],
  ['legendary_10', 'Collection', 'diamond', 'crown', 'Pantheon', 'Own 10 different Legendary cards.', 'legendary', 10, 900, 2],
  ['playsets_5', 'Collection', 'bronze', 'layers', 'Doubles', 'Own 2 copies of 5 different cards.', 'playsets', 5, 60],
  ['playsets_20', 'Collection', 'silver', 'layers', 'Full playsets', 'Own 2 copies of 20 different cards.', 'playsets', 20, 200],

  // ---- Elements (the "complete" goals follow the number of cards of that element, so they grow with the game)
  ['elements_3', 'Elements', 'silver', 'palette', 'Master of all six', 'Own at least 3 cards of every element.', 'elements', 3, 100],
  ['elements_8', 'Elements', 'gold', 'palette', 'Balanced collection', 'Own at least 8 cards of every element.', 'elements', 8, 350, 1],
  ...ELEMENT_LIST.map((el): Row => [
    `complete_${el.toLowerCase()}`, 'Elements', 'diamond', FLAVOUR[el][1], FLAVOUR[el][0],
    `Own every ${NAME[el]} card.`, `el_${el}` as ElementMetric, Math.max(1, elementTotal(el)), 500, 1,
  ]),

  // ---- Packs and crafting
  ['packs_1', 'Packs and crafting', 'bronze', 'package', 'First pack', 'Open a pack.', 'packs', 1, 20],
  ['packs_10', 'Packs and crafting', 'bronze', 'package', 'Pack opener', 'Open 10 packs.', 'packs', 10, 75],
  ['packs_25', 'Packs and crafting', 'silver', 'package', 'Pack fan', 'Open 25 packs.', 'packs', 25, 120],
  ['packs_50', 'Packs and crafting', 'silver', 'package', 'Pack hoarder', 'Open 50 packs.', 'packs', 50, 250],
  ['packs_100', 'Packs and crafting', 'gold', 'package', 'Pack addict', 'Open 100 packs.', 'packs', 100, 500, 1],
  ['craft_1', 'Packs and crafting', 'bronze', 'hammer', 'Artisan', 'Craft a card with shards.', 'crafts', 1, 50],
  ['craft_5', 'Packs and crafting', 'silver', 'hammer', 'Smith', 'Craft 5 cards.', 'crafts', 5, 120],
  ['craft_25', 'Packs and crafting', 'gold', 'hammer', 'Master smith', 'Craft 25 cards.', 'crafts', 25, 400, 1],
  ['craft_legendary', 'Packs and crafting', 'gold', 'crown', 'Forged legend', 'Craft a Legendary card.', 'craftLegendary', 1, 300],
  ['foil_1', 'Packs and crafting', 'bronze', 'sparkles', 'Shiny', 'Make a card foil.', 'foils', 1, 75],
  ['foil_5', 'Packs and crafting', 'silver', 'sparkles', 'Gilded collection', 'Make 5 cards foil.', 'foils', 5, 300],
  ['foil_10', 'Packs and crafting', 'gold', 'sparkles', 'Glittering', 'Make 10 cards foil.', 'foils', 10, 450, 1],
  ['foil_25', 'Packs and crafting', 'diamond', 'sparkles', 'Golden age', 'Make 25 cards foil.', 'foils', 25, 800, 1],
  ['foil_legendary', 'Packs and crafting', 'diamond', 'crown', 'Gilded legend', 'Make a Legendary card foil.', 'foilLegendary', 1, 400],

  // ---- Daily and profile
  ['named', 'Daily and profile', 'bronze', 'user', 'Making a name', 'Choose a username.', 'named', 1, 30],
  ['deck_1', 'Daily and profile', 'bronze', 'layers', 'Deckbuilder', 'Save a deck.', 'decks', 1, 20],
  ['deck_3', 'Daily and profile', 'silver', 'layers', 'Strategist', 'Save 3 decks.', 'decks', 3, 60],
  ['deck_5', 'Daily and profile', 'gold', 'layers', 'Tinkerer', 'Save 5 decks.', 'decks', 5, 120],
  ['quests_1', 'Daily and profile', 'bronze', 'calendar', 'Daily habit', 'Collect a daily quest.', 'questsClaimed', 1, 25],
  ['quests_10', 'Daily and profile', 'bronze', 'calendar', 'Quest runner', 'Collect 10 daily quests.', 'questsClaimed', 10, 75],
  ['quests_50', 'Daily and profile', 'silver', 'calendar', 'Quest veteran', 'Collect 50 daily quests.', 'questsClaimed', 50, 250],
  ['quests_100', 'Daily and profile', 'gold', 'calendar', 'Quest legend', 'Collect 100 daily quests.', 'questsClaimed', 100, 500, 1],
  ['bonus_1', 'Daily and profile', 'silver', 'check', 'Clean sweep', 'Finish all three daily quests in one day.', 'bonusDays', 1, 60],
  ['bonus_7', 'Daily and profile', 'gold', 'check', 'Dedicated', 'Finish all three daily quests on 7 different days.', 'bonusDays', 7, 250, 1],
  ['bonus_30', 'Daily and profile', 'diamond', 'check', 'Devoted', 'Finish all three daily quests on 30 different days.', 'bonusDays', 30, 800, 2],
];

export const ACHIEVEMENTS: AchievementDef[] = ROWS.map(def);

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
