import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { resolveBattleRound, toBoardCard } from '@/lib/BattleEngine';
import { grantCardStatements } from '@/lib/collection';
import { cardById } from '@/lib/pvp';
import { MAX_COPIES_OWNED, SHARD_VALUE } from '@/data/economy';
import { CHAPTERS, STAR_BONUS_SHARDS, levelById, starsFor } from '@/data/story';
import { applyRule } from '@/lib/storyRules';
import { chapterDone, drawNext, fightToClient, loadFight, loadProgress, type StoryFightState } from '@/lib/story';
import { PVP_MAX_ROUNDS, type StorySummary } from '@/types/pvp';
import type { BoardCard } from '@/types/game';

type Board = (BoardCard | null)[];

export async function POST(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();

  let body: { matchId?: number; slots?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const fight = await loadFight(wallet);
  if (!fight || Number(fight.id) !== Number(body.matchId)) {
    return NextResponse.json({ error: 'No active fight.' }, { status: 404 });
  }
  const found = levelById(fight.level_id);
  if (!found) return NextResponse.json({ error: 'That level no longer exists.' }, { status: 404 });
  const { level, chapter, index } = found;
  const st = fight.state;

  // Placement: three lanes, every card must really be in the player's hand.
  const slots = body.slots;
  if (!Array.isArray(slots) || slots.length !== 3) {
    return NextResponse.json({ error: 'Invalid placement.' }, { status: 400 });
  }
  const remaining = [...st.hand];
  const myBoard: Board = [null, null, null];
  for (let i = 0; i < 3; i++) {
    const id = slots[i];
    if (id === null) continue;
    if (typeof id !== 'string') return NextResponse.json({ error: 'Invalid placement.' }, { status: 400 });
    const at = remaining.indexOf(id);
    const card = cardById(id);
    if (at === -1 || !card) return NextResponse.json({ error: 'That card is not in your hand.' }, { status: 400 });
    remaining.splice(at, 1);
    myBoard[i] = toBoardCard(card);
  }
  if (myBoard.every((c) => c === null) && st.hand.length > 0) {
    return NextResponse.json({ error: 'Place at least one card.' }, { status: 400 });
  }

  // The opponent plays its deck top-down into random lanes.
  const foeBoard: Board = [null, null, null];
  const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
  const foeCount = Math.min(3, st.foeDeck.length);
  for (let i = 0; i < foeCount; i++) {
    const card = cardById(st.foeDeck[i]);
    if (card) foeBoard[lanes[i]] = toBoardCard(card);
  }

  const result = resolveBattleRound(
    applyRule(myBoard, 'me', level.rule),
    applyRule(foeBoard, 'foe', level.rule),
    st.myLp,
    st.foeLp
  );
  // The board sent back shows the ATK the clash really used.
  const shownFoe = applyRule(foeBoard, 'foe', level.rule);
  const myLp = Math.max(0, st.myLp + result.playerLpDelta);
  const foeLp = Math.max(0, st.foeLp + result.aiLpDelta);

  let outcome: 'win' | 'loss' | 'draw' | null = null;
  if (myLp <= 0 && foeLp <= 0) outcome = 'draw';
  else if (foeLp <= 0) outcome = 'win';
  else if (myLp <= 0) outcome = 'loss';
  else if (st.round >= PVP_MAX_ROUNDS) outcome = myLp > foeLp ? 'win' : myLp < foeLp ? 'loss' : 'draw';

  const drawn = drawNext(remaining, st.deck);
  const next: StoryFightState = {
    ...st,
    round: outcome ? st.round : st.round + 1,
    myLp,
    foeLp,
    hand: drawn.hand,
    deck: drawn.deck,
    foeDeck: st.foeDeck.slice(foeCount),
  };

  if (!outcome) {
    const upd = await sql`
      UPDATE story_fights SET state = ${JSON.stringify(next)}::jsonb, rev = rev + 1
      WHERE id = ${fight.id} AND rev = ${fight.rev} RETURNING id`;
    if (upd.length !== 1) return NextResponse.json({ error: 'This round was already played.' }, { status: 409 });
    return NextResponse.json({ steps: result.steps, defenderBoard: shownFoe, match: await fightToClient(fight, next) });
  }

  const nextLevel = chapter.levels[index + 1] ?? CHAPTERS[CHAPTERS.indexOf(chapter) + 1]?.levels[0];
  const summary: StorySummary = {
    levelId: level.id,
    levelName: level.name,
    stars: 0,
    firstClear: false,
    shards: 0,
    pack: 0,
    after: [],
  };

  if (outcome !== 'win') {
    // A draw counts as a loss. The fight is closed; nothing is paid.
    const del = await sql`DELETE FROM story_fights WHERE id = ${fight.id} AND rev = ${fight.rev} RETURNING id`;
    if (del.length !== 1) return NextResponse.json({ error: 'The fight was already finished.' }, { status: 409 });
    return NextResponse.json({
      steps: result.steps,
      defenderBoard: shownFoe,
      match: await fightToClient(fight, next, { finished: outcome, story: summary }),
    });
  }

  const stars = starsFor(level, st.round, myLp);
  const before = await loadProgress(wallet);
  const prevStars = before[level.id]?.stars ?? 0;
  const firstClear = prevStars === 0;
  const newStars = Math.max(0, stars - prevStars);
  const shards = (firstClear ? level.shards : 0) + newStars * STAR_BONUS_SHARDS;
  const pack = firstClear ? (level.pack ?? 0) : 0;

  // One atomic statement: the fight is closed, progress is saved and the reward is paid together,
  // or (if a parallel request finished it first) nothing happens.
  const out = await sql`
    WITH done AS (
      DELETE FROM story_fights WHERE id = ${fight.id} AND rev = ${fight.rev} RETURNING wallet_address
    ), prog AS (
      INSERT INTO story_progress (wallet_address, level_id, stars, best_rounds)
      SELECT wallet_address, ${level.id}, ${stars}, ${st.round} FROM done
      ON CONFLICT (wallet_address, level_id) DO UPDATE
        SET stars = GREATEST(story_progress.stars, EXCLUDED.stars),
            best_rounds = LEAST(COALESCE(story_progress.best_rounds, EXCLUDED.best_rounds), EXCLUDED.best_rounds)
      RETURNING 1
    ), pay AS (
      UPDATE players SET shards = shards + ${shards}, free_packs = free_packs + ${pack}
      WHERE wallet_address IN (SELECT wallet_address FROM done)
      RETURNING 1
    )
    SELECT (SELECT count(*) FROM done)::int AS n`;
  if (Number(out[0]?.n ?? 0) !== 1) return NextResponse.json({ error: 'The fight was already finished.' }, { status: 409 });

  summary.stars = stars;
  summary.firstClear = firstClear;
  summary.shards = shards;
  summary.pack = pack;
  summary.after = firstClear ? level.after : [];
  summary.nextLevelId = nextLevel?.id;

  // Chapter reward: a fixed card, once per player.
  const progressNow = { ...before, [level.id]: { stars: Math.max(prevStars, stars), bestRounds: st.round } };
  if (chapterDone(chapter.id, progressNow)) {
    const claim = await sql`
      INSERT INTO story_chapters (wallet_address, chapter_id) VALUES (${wallet}, ${chapter.id})
      ON CONFLICT DO NOTHING RETURNING chapter_id`;
    if (claim.length === 1) {
      try {
        // Already at the copy limit? Then the card is paid as shards, and the player is told so.
        const owned = await sql`SELECT quantity FROM player_cards WHERE wallet_address = ${wallet} AND card_id = ${chapter.rewardCard}`;
        const rewardCard = cardById(chapter.rewardCard);
        const atLimit = Number(owned[0]?.quantity ?? 0) >= MAX_COPIES_OWNED;
        await sql.transaction(grantCardStatements(wallet, [chapter.rewardCard]));
        summary.chapterCard = chapter.rewardCard;
        if (atLimit && rewardCard) summary.chapterCardShards = SHARD_VALUE[rewardCard.rarity];
      } catch (err) {
        // The card could not be paid: release the claim so the next win tries again.
        console.error('story chapter reward failed', err);
        await sql`DELETE FROM story_chapters WHERE wallet_address = ${wallet} AND chapter_id = ${chapter.id}`;
      }
    }
  }

  return NextResponse.json({
    steps: result.steps,
    defenderBoard: shownFoe,
    match: await fightToClient(fight, next, { finished: 'win', story: summary }),
  });
}
