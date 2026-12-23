/**
 * Achievements. Each one watches a single number (a "metric") that only ever goes up,
 * so a player can never lose progress. Rewards are paid once, when the player collects them.
 *
 * To add one: add a line to ACHIEVEMENTS below. Nothing else needs to change
 * (a brand new kind of goal also needs a metric in `Metric` and in `readMetrics`).
 * Never change an existing id: collected achievements are remembered by id.
 */
import { CARDS_DATABASE } from '@/data/cards';
import { CHAPTERS, LEVEL_ORDER } from '@/data/story';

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
  | 'faction' // 1 once a faction is picked
  | 'storyLevels' // Story levels won at least once
  | 'storyStars' // Story stars earned in total
  | 'storyThree' // Story levels finished with 3 stars
  | 'storyChapters' // Story chapters finished
  | 'endingChosen' // 1 once an ending is chosen
  | 'endingsSeen' // different endings chosen so far
  | 'end_restore' // 1 once that ending was chosen
  | 'end_broken'
  | 'end_free'
  | `ch_${string}` // 1 once that Story chapter is finished
  | ElementMetric;

export type AchievementGroup = 'Story' | 'Battle' | 'Ranked' | 'Gauntlet' | 'Collection' | 'Elements' | 'Packs and crafting' | 'Daily and profile';

export const GROUP_ORDER: AchievementGroup[] = ['Story', 'Battle', 'Ranked', 'Gauntlet', 'Collection', 'Elements', 'Packs and crafting', 'Daily and profile'];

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

const STORY_LEVELS = LEVEL_ORDER.length;
const STORY_STARS = STORY_LEVELS * 3;
const STORY_CHAPTERS = CHAPTERS.length;
const CHAPTER_ICON: Record<string, IconKey> = { FIRE: 'flame', WATER: 'sparkles', EARTH: 'shield', WIND: 'zap', LIGHT: 'star', DARK: 'skull' };
/** One goal per Story chapter, made from the chapter list. */
const CHAPTER_ROWS: Row[] = CHAPTERS.map((c): Row => [
  `story_ch_${c.id}`, 'Story', c.endings ? 'diamond' : 'gold', c.endings ? 'crown' : CHAPTER_ICON[c.element] ?? 'flag',
  c.name, `Finish chapter ${c.number}, ${c.name}.`, `ch_${c.id}` as Metric, 1, c.endings ? 150 : 60, c.endings ? 1 : 0,
]);

const ROWS: Row[] = [
  // ---- Story (the goals follow the number of levels and chapters, so they grow with the Story)
  ['story_l1', 'Story', 'bronze', 'flag', 'First steps', 'Win your first Story level.', 'storyLevels', 1, 10],
  ['story_l5', 'Story', 'bronze', 'flag', 'On the road', 'Win 5 Story levels.', 'storyLevels', 5, 10],
  ['story_l15', 'Story', 'silver', 'flag', 'Wayfarer', 'Win 15 Story levels.', 'storyLevels', 15, 25],
  ['story_l25', 'Story', 'silver', 'flag', 'Cartographer', 'Win 25 Story levels.', 'storyLevels', 25, 25],
  ['story_l35', 'Story', 'gold', 'flag', 'Trailblazer', 'Win 35 Story levels.', 'storyLevels', 35, 60],
  ['story_l45', 'Story', 'gold', 'flag', 'Realm walker', 'Win 45 Story levels.', 'storyLevels', 45, 60],
  ['story_all', 'Story', 'diamond', 'crown', 'The whole road', 'Win every Story level.', 'storyLevels', STORY_LEVELS, 150, 1],
  ['story_s10', 'Story', 'bronze', 'star', 'Stargazer', 'Earn 10 stars in the Story.', 'storyStars', 10, 10],
  ['story_s30', 'Story', 'silver', 'star', 'Constellation', 'Earn 30 stars in the Story.', 'storyStars', 30, 25],
  ['story_s60', 'Story', 'silver', 'star', 'Night sky', 'Earn 60 stars in the Story.', 'storyStars', 60, 25],
  ['story_s100', 'Story', 'gold', 'star', 'Starlit', 'Earn 100 stars in the Story.', 'storyStars', 100, 60],
  ['story_s140', 'Story', 'gold', 'star', 'Radiant', 'Earn 140 stars in the Story.', 'storyStars', 140, 60],
  ['story_smax', 'Story', 'diamond', 'star', 'Every star', 'Earn every star in the Story.', 'storyStars', STORY_STARS, 150, 1],
  ['story_t1', 'Story', 'silver', 'medal', 'Textbook win', 'Finish a Story level with 3 stars.', 'storyThree', 1, 25],
  ['story_t10', 'Story', 'silver', 'medal', 'Clean sweep', 'Finish 10 Story levels with 3 stars.', 'storyThree', 10, 25],
  ['story_t25', 'Story', 'gold', 'medal', 'Master tactician', 'Finish 25 Story levels with 3 stars.', 'storyThree', 25, 60],
  ['story_t40', 'Story', 'gold', 'medal', 'Flawless general', 'Finish 40 Story levels with 3 stars.', 'storyThree', 40, 60],
  ['story_tmax', 'Story', 'diamond', 'award', 'Perfect campaign', 'Finish every Story level with 3 stars.', 'storyThree', STORY_LEVELS, 150, 1],
  ['story_c3', 'Story', 'silver', 'book', 'Lorekeeper', 'Finish 3 Story chapters.', 'storyChapters', 3, 25],
  ['story_c5', 'Story', 'gold', 'book', 'Chronicler', 'Finish 5 Story chapters.', 'storyChapters', 5, 60],
  ['story_call', 'Story', 'diamond', 'book', 'Keeper of the tale', 'Finish every Story chapter.', 'storyChapters', STORY_CHAPTERS, 150, 1],
  ...CHAPTER_ROWS,
  ['ending_any', 'Story', 'silver', 'scale', 'Decision made', 'Choose an ending for the Story.', 'endingChosen', 1, 25],
  ['ending_restore', 'Story', 'gold', 'shield', 'Keeper of the Whole', 'Choose to restore the Source.', 'end_restore', 1, 60, 0, true],
  ['ending_broken', 'Story', 'gold', 'skull', 'Warden of the Shards', 'Choose to leave the Source broken.', 'end_broken', 1, 60, 0, true],
  ['ending_free', 'Story', 'gold', 'sparkles', 'Liberator of the Source', 'Choose to free the Source.', 'end_free', 1, 60, 0, true],
  ['ending_all', 'Story', 'diamond', 'crown', 'Every road', 'Choose all three endings, one after another.', 'endingsSeen', 3, 150, 1, true],

  // ---- Battle
  ['first_win', 'Battle', 'bronze', 'swords', 'First blood', 'Win a ranked match.', 'wins', 1, 10],
  ['wins_5', 'Battle', 'bronze', 'swords', 'Warming up', 'Win 5 ranked matches.', 'wins', 5, 10],
  ['wins_10', 'Battle', 'bronze', 'swords', 'Getting the hang of it', 'Win 10 ranked matches.', 'wins', 10, 10],
  ['wins_25', 'Battle', 'silver', 'swords', 'Regular', 'Win 25 ranked matches.', 'wins', 25, 25],
  ['wins_50', 'Battle', 'silver', 'medal', 'Veteran', 'Win 50 ranked matches.', 'wins', 50, 25],
  ['wins_100', 'Battle', 'gold', 'medal', 'Centurion', 'Win 100 ranked matches.', 'wins', 100, 60],
  ['wins_200', 'Battle', 'gold', 'crown', 'Warlord', 'Win 200 ranked matches.', 'wins', 200, 60],
  ['wins_500', 'Battle', 'diamond', 'crown', 'Living legend', 'Win 500 ranked matches.', 'wins', 500, 150, 1],
  ['played_10', 'Battle', 'bronze', 'flag', 'Taking part', 'Finish 10 ranked matches.', 'played', 10, 10],
  ['played_50', 'Battle', 'silver', 'flag', 'Seasoned', 'Finish 50 ranked matches.', 'played', 50, 25],
  ['played_100', 'Battle', 'gold', 'flag', 'Battle-worn', 'Finish 100 ranked matches.', 'played', 100, 60],
  ['played_250', 'Battle', 'diamond', 'flag', 'Arena regular', 'Finish 250 ranked matches.', 'played', 250, 150, 1],
  ['streak_3', 'Battle', 'bronze', 'flame', 'On a roll', 'Win 3 ranked matches in a row.', 'bestStreak', 3, 10],
  ['streak_5', 'Battle', 'silver', 'flame', 'Hot streak', 'Win 5 ranked matches in a row.', 'bestStreak', 5, 25],
  ['streak_7', 'Battle', 'gold', 'flame', 'Unstoppable', 'Win 7 ranked matches in a row.', 'bestStreak', 7, 60],
  ['streak_10', 'Battle', 'diamond', 'flame', 'Untouchable', 'Win 10 ranked matches in a row.', 'bestStreak', 10, 150, 1],
  ['flawless', 'Battle', 'silver', 'shield', 'Untouched', 'Win a match without losing any LP.', 'flawless', 1, 25],
  ['flawless_5', 'Battle', 'gold', 'shield', 'Spotless', 'Win 5 matches without losing any LP.', 'flawless', 5, 60],
  ['flawless_25', 'Battle', 'diamond', 'shield', 'Perfectionist', 'Win 25 matches without losing any LP.', 'flawless', 25, 150, 1],
  ['quick', 'Battle', 'bronze', 'zap', 'Blitz', 'Win a match in 3 rounds or fewer.', 'quick', 1, 10],
  ['quick_10', 'Battle', 'gold', 'zap', 'Lightning war', 'Win 10 matches in 3 rounds or fewer.', 'quick', 10, 60],
  ['clutch_1', 'Battle', 'silver', 'heart', 'Close call', 'Win a match with 2000 LP or less left.', 'clutch', 1, 25],
  ['clutch_5', 'Battle', 'gold', 'heart', 'Nerves of steel', 'Win 5 matches with 2000 LP or less left.', 'clutch', 5, 60],
  ['upset', 'Battle', 'silver', 'trend', 'Giant slayer', 'Beat an opponent rated higher than you.', 'upset', 1, 25],
  ['upset_5', 'Battle', 'gold', 'trend', 'Underdog', 'Beat higher-rated opponents 5 times.', 'upset', 5, 60],
  ['upset_25', 'Battle', 'diamond', 'trend', 'Giant hunter', 'Beat higher-rated opponents 25 times.', 'upset', 25, 150, 1],
  ['rookie_1', 'Battle', 'bronze', 'target', 'Rookie down', 'Beat Rookie Bot.', 'rookie', 1, 10],
  ['rookie_10', 'Battle', 'silver', 'target', 'Rookie hunter', 'Beat Rookie Bot 10 times.', 'rookie', 10, 25],
  ['veteran_1', 'Battle', 'silver', 'target', 'Veteran down', 'Beat Veteran Bot.', 'veteran', 1, 25],
  ['veteran_10', 'Battle', 'gold', 'target', 'Veteran hunter', 'Beat Veteran Bot 10 times.', 'veteran', 10, 60],
  ['champion', 'Battle', 'gold', 'crown', 'Champion breaker', 'Beat Champion Bot.', 'champion', 1, 60],
  ['champion_10', 'Battle', 'diamond', 'crown', 'Champion slayer', 'Beat Champion Bot 10 times.', 'champion', 10, 150, 1],
  ['player_win', 'Battle', 'bronze', 'users', 'Player versus player', 'Beat another player.', 'playerWins', 1, 10],
  ['player_5', 'Battle', 'silver', 'users', 'Rival', 'Beat other players 5 times.', 'playerWins', 5, 25],
  ['player_25', 'Battle', 'diamond', 'users', 'Nemesis', 'Beat other players 25 times.', 'playerWins', 25, 150, 1],
  ['draw_1', 'Battle', 'bronze', 'scale', 'Stalemate', 'Finish a match in a draw.', 'draws', 1, 10, 0, true],
  ['loss_1', 'Battle', 'bronze', 'skull', 'Lesson learned', 'Lose a ranked match.', 'losses', 1, 10, 0, true],
  ['loss_10', 'Battle', 'silver', 'heart', 'Never give up', 'Lose 10 ranked matches and keep playing.', 'losses', 10, 25, 0, true],

  // ---- Ranked
  ['rating_1100', 'Ranked', 'bronze', 'trend', 'Climbing', 'Reach a rating of 1100.', 'peakRating', 1100, 10],
  ['rating_1250', 'Ranked', 'silver', 'trend', 'Rising star', 'Reach a rating of 1250.', 'peakRating', 1250, 25],
  ['rating_1500', 'Ranked', 'gold', 'trophy', 'Elite', 'Reach a rating of 1500.', 'peakRating', 1500, 60],
  ['rating_1750', 'Ranked', 'diamond', 'trophy', 'Master', 'Reach a rating of 1750.', 'peakRating', 1750, 150, 1],
  ['rating_2000', 'Ranked', 'diamond', 'crown', 'Grandmaster', 'Reach a rating of 2000.', 'peakRating', 2000, 150, 1],
  ['defense_1', 'Ranked', 'bronze', 'shield', 'Guard duty', 'Your deck wins a defence while you are away.', 'defenseWins', 1, 10],
  ['defense_10', 'Ranked', 'silver', 'shield', 'Fortress', 'Your deck wins 10 defences.', 'defenseWins', 10, 25],
  ['defense_25', 'Ranked', 'gold', 'shield', 'Iron wall', 'Your deck wins 25 defences.', 'defenseWins', 25, 60],

  // ---- Gauntlet
  ['gauntlet_1', 'Gauntlet', 'silver', 'flag', 'Gauntlet cleared', 'Finish a Gauntlet run with all wins.', 'gauntlet', 1, 25],
  ['gauntlet_3', 'Gauntlet', 'gold', 'flag', 'Gauntlet master', 'Clear the Gauntlet 3 times.', 'gauntlet', 3, 60],
  ['gauntlet_10', 'Gauntlet', 'diamond', 'trophy', 'Gauntlet legend', 'Clear the Gauntlet 10 times.', 'gauntlet', 10, 150, 1],
  ['gauntlet_perfect', 'Gauntlet', 'gold', 'star', 'Flawless run', 'Clear the Gauntlet without losing a fight.', 'gauntletPerfect', 1, 60, 0, true],
  ['gauntlet_w10', 'Gauntlet', 'bronze', 'swords', 'Drafter', 'Win 10 Gauntlet fights.', 'gauntletWins', 10, 10],
  ['gauntlet_w50', 'Gauntlet', 'silver', 'swords', 'Draft expert', 'Win 50 Gauntlet fights.', 'gauntletWins', 50, 25],
  ['gauntlet_w100', 'Gauntlet', 'gold', 'swords', 'Draft champion', 'Win 100 Gauntlet fights.', 'gauntletWins', 100, 60],

  // ---- Collection
  ['own_10', 'Collection', 'bronze', 'book', 'First shelf', 'Own 10 different cards.', 'owned', 10, 10],
  ['own_25', 'Collection', 'bronze', 'book', 'Collector', 'Own 25 different cards.', 'owned', 25, 10],
  ['own_50', 'Collection', 'silver', 'book', 'Hoarder', 'Own 50 different cards.', 'owned', 50, 25],
  ['own_60', 'Collection', 'silver', 'book', 'Curator', 'Own 60 different cards.', 'owned', 60, 25],
  ['own_100', 'Collection', 'gold', 'layers', 'Archivist', 'Own 100 different cards.', 'owned', 100, 60],
  ['own_150', 'Collection', 'diamond', 'layers', 'Grand library', 'Own 150 different cards.', 'owned', 150, 150, 1],
  ['own_all', 'Collection', 'diamond', 'crown', 'Complete collection', 'Own every card in the game.', 'owned', CARDS_DATABASE.length, 500, 2],
  ['epic_1', 'Collection', 'silver', 'gem', 'Purple haze', 'Own an Epic card.', 'epic', 1, 25],
  ['epic_5', 'Collection', 'silver', 'gem', 'Epic taste', 'Own 5 different Epic cards.', 'epic', 5, 25],
  ['epic_15', 'Collection', 'gold', 'gem', 'Epic hoard', 'Own 15 different Epic cards.', 'epic', 15, 60],
  ['legendary_1', 'Collection', 'gold', 'crown', 'Legend found', 'Own a Legendary card.', 'legendary', 1, 60],
  ['legendary_3', 'Collection', 'gold', 'crown', 'Legend trio', 'Own 3 different Legendary cards.', 'legendary', 3, 60],
  ['legendary_5', 'Collection', 'gold', 'crown', 'Hall of legends', 'Own 5 different Legendary cards.', 'legendary', 5, 60],
  ['legendary_10', 'Collection', 'diamond', 'crown', 'Pantheon', 'Own 10 different Legendary cards.', 'legendary', 10, 150, 1],
  ['playsets_5', 'Collection', 'bronze', 'layers', 'Doubles', 'Own 2 copies of 5 different cards.', 'playsets', 5, 10],
  ['playsets_20', 'Collection', 'silver', 'layers', 'Full playsets', 'Own 2 copies of 20 different cards.', 'playsets', 20, 25],

  // ---- Elements (the "complete" goals follow the number of cards of that element, so they grow with the game)
  ['elements_3', 'Elements', 'silver', 'palette', 'Master of all six', 'Own at least 3 cards of every element.', 'elements', 3, 25],
  ['elements_8', 'Elements', 'gold', 'palette', 'Balanced collection', 'Own at least 8 cards of every element.', 'elements', 8, 60],
  ...ELEMENT_LIST.map((el): Row => [
    `complete_${el.toLowerCase()}`, 'Elements', 'diamond', FLAVOUR[el][1], FLAVOUR[el][0],
    `Own every ${NAME[el]} card.`, `el_${el}` as ElementMetric, Math.max(1, elementTotal(el)), 150, 1,
  ]),

  // ---- Packs and crafting
  ['packs_1', 'Packs and crafting', 'bronze', 'package', 'First pack', 'Open a pack.', 'packs', 1, 10],
  ['packs_10', 'Packs and crafting', 'bronze', 'package', 'Pack opener', 'Open 10 packs.', 'packs', 10, 10],
  ['packs_25', 'Packs and crafting', 'silver', 'package', 'Pack fan', 'Open 25 packs.', 'packs', 25, 25],
  ['packs_50', 'Packs and crafting', 'silver', 'package', 'Pack hoarder', 'Open 50 packs.', 'packs', 50, 25],
  ['packs_100', 'Packs and crafting', 'gold', 'package', 'Pack addict', 'Open 100 packs.', 'packs', 100, 60],
  ['craft_1', 'Packs and crafting', 'bronze', 'hammer', 'Artisan', 'Craft a card with shards.', 'crafts', 1, 10],
  ['craft_5', 'Packs and crafting', 'silver', 'hammer', 'Smith', 'Craft 5 cards.', 'crafts', 5, 25],
  ['craft_25', 'Packs and crafting', 'gold', 'hammer', 'Master smith', 'Craft 25 cards.', 'crafts', 25, 60],
  ['craft_legendary', 'Packs and crafting', 'gold', 'crown', 'Forged legend', 'Craft a Legendary card.', 'craftLegendary', 1, 60],
  ['foil_1', 'Packs and crafting', 'bronze', 'sparkles', 'Shiny', 'Make a card foil.', 'foils', 1, 10],
  ['foil_5', 'Packs and crafting', 'silver', 'sparkles', 'Gilded collection', 'Make 5 cards foil.', 'foils', 5, 25],
  ['foil_10', 'Packs and crafting', 'gold', 'sparkles', 'Glittering', 'Make 10 cards foil.', 'foils', 10, 60],
  ['foil_25', 'Packs and crafting', 'diamond', 'sparkles', 'Golden age', 'Make 25 cards foil.', 'foils', 25, 150, 1],
  ['foil_legendary', 'Packs and crafting', 'diamond', 'crown', 'Gilded legend', 'Make a Legendary card foil.', 'foilLegendary', 1, 150],

  // ---- Daily and profile
  ['named', 'Daily and profile', 'bronze', 'user', 'Making a name', 'Choose a username.', 'named', 1, 10],
  ['faction_1', 'Daily and profile', 'bronze', 'flag', 'Pledged', 'Choose a faction.', 'faction', 1, 10],
  ['deck_1', 'Daily and profile', 'bronze', 'layers', 'Deckbuilder', 'Save a deck.', 'decks', 1, 10],
  ['deck_3', 'Daily and profile', 'silver', 'layers', 'Strategist', 'Save 3 decks.', 'decks', 3, 25],
  ['deck_5', 'Daily and profile', 'gold', 'layers', 'Tinkerer', 'Save 5 decks.', 'decks', 5, 60],
  ['quests_1', 'Daily and profile', 'bronze', 'calendar', 'Daily habit', 'Collect a daily quest.', 'questsClaimed', 1, 10],
  ['quests_10', 'Daily and profile', 'bronze', 'calendar', 'Quest runner', 'Collect 10 daily quests.', 'questsClaimed', 10, 10],
  ['quests_50', 'Daily and profile', 'silver', 'calendar', 'Quest veteran', 'Collect 50 daily quests.', 'questsClaimed', 50, 25],
  ['quests_100', 'Daily and profile', 'gold', 'calendar', 'Quest legend', 'Collect 100 daily quests.', 'questsClaimed', 100, 60],
  ['bonus_1', 'Daily and profile', 'silver', 'check', 'Clean sweep', 'Finish all three daily quests in one day.', 'bonusDays', 1, 25],
  ['bonus_7', 'Daily and profile', 'gold', 'check', 'Dedicated', 'Finish all three daily quests on 7 different days.', 'bonusDays', 7, 60],
  ['bonus_30', 'Daily and profile', 'diamond', 'check', 'Devoted', 'Finish all three daily quests on 30 different days.', 'bonusDays', 30, 150, 1],
];

export const ACHIEVEMENTS: AchievementDef[] = ROWS.map(def);

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);