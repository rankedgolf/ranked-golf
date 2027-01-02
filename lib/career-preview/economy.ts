// Candidate economy, local research only. No database, real XP receipts,
// payment access, client authority or persisted award mutations.
import {
  challengeGoals, challengePeriod, createChallengeTracker, isPersonalImprovement,
  type CardProgress, type Challenge, type ChallengeMetrics,
} from "./progression";
import { isDateOnly } from "./snapshot";
import { CAREER_RATING_ESTABLISHED_ROUNDS } from "../rating-research/careerRating";

export const ECONOMY_VERSION = "career-economy-preview-v1";
export const DAILY_PLAY_XP = 60;
export const DAILY_18_HOLE_BONUS = 40;

export const CHALLENGE_XP: Readonly<Record<string, number>> = Object.freeze({
  "weekly-first-tee": 100,
  "weekly-two-days": 150,
  "weekly-rated-round": 100,
  "monthly-four-rounds": 250,
  "monthly-three-courses": 250,
  "monthly-three-weeks": 300,
  "monthly-personal-best": 200,
  "season-six-days": 250,
  "season-three-courses": 300,
  "season-six-weeks": 350,
  "season-eight-rated-days": 400,
});

export const CAREER_RANKS = [
  { level: 1, title: "Rookie", icon: "🌱" },
  { level: 5, title: "Fairway Regular", icon: "⛳" },
  { level: 10, title: "Weekend Warrior", icon: "🏌️" },
  { level: 20, title: "Course Explorer", icon: "🧭" },
  { level: 35, title: "Grinder", icon: "🔥" },
  { level: 50, title: "Seasoned Golfer", icon: "🥇" },
  { level: 75, title: "Career Veteran", icon: "🏅" },
  { level: 100, title: "Career Legend", icon: "🏆" },
] as const;

export const MAX_CAREER_LEVEL = 100;
// Deliberately new preview curve; do not apply it to existing stored profiles.
const thresholds = [0];
for (let level = 1; level < MAX_CAREER_LEVEL; level++) {
  thresholds.push(thresholds[level - 1] + Math.min(250 + (level - 1) * 50, 1500));
}
export const PREVIEW_LEVEL_THRESHOLDS = Object.freeze(thresholds);

export function levelForXP(xp: number) {
  if (!Number.isSafeInteger(xp) || xp < 0) throw new Error("Expected nonnegative integer preview XP");
  const level = PREVIEW_LEVEL_THRESHOLDS.filter(threshold => threshold <= xp).length;
  const rank = [...CAREER_RANKS].reverse().find(item => level >= item.level)!;
  const nextRank = CAREER_RANKS.find(item => item.level > level) ?? null;
  const levelStart = PREVIEW_LEVEL_THRESHOLDS[level - 1];
  const nextLevelXP = PREVIEW_LEVEL_THRESHOLDS[level] ?? null;
  return { level, rank, nextRank, levelStart, nextLevelXP,
    xpToNext: nextLevelXP === null ? 0 : nextLevelXP - xp,
    percent: nextLevelXP === null ? 100 : Math.min(99, Math.floor(100 * (xp - levelStart) / (nextLevelXP - levelStart))) };
}
export type PreviewLevel = ReturnType<typeof levelForXP>;

export const ROUND_MILESTONES = [
  { count: 1, xp: 150, badge: "First Scorecard" },
  { count: 3, xp: 100, badge: null },
  { count: 5, xp: 150, badge: null },
  { count: 10, xp: 300, badge: "Double Digits" },
  { count: 25, xp: 500, badge: "Career in Motion" },
  { count: 50, xp: 750, badge: "Half Century" },
  { count: 100, xp: 1000, badge: "Century Club" },
  { count: 250, xp: 1500, badge: "Lifetime Player" },
  { count: 500, xp: 2000, badge: "500-Round Club" },
] as const;

export const COURSE_MILESTONES = [
  { count: 3, xp: 150, badge: null },
  { count: 5, xp: 250, badge: "Five-Course Passport" },
  { count: 10, xp: 450, badge: "Course Collector" },
  { count: 25, xp: 750, badge: "Golf Traveler" },
  { count: 50, xp: 1000, badge: "Road Legend" },
  { count: 100, xp: 1500, badge: "Century Passport" },
] as const;

export const SEASON_TIERS = [
  { tier: 1, xp: 250, name: "Bronze Tee", icon: "🥉" },
  { tier: 2, xp: 600, name: "Silver Tee", icon: "🥈" },
  { tier: 3, xp: 1250, name: "Fairway Crest", icon: "⛳" },
  { tier: 4, xp: 2000, name: "Explorer Crest", icon: "🧭" },
  { tier: 5, xp: 2800, name: "Clubhouse Crest", icon: "🏛️" },
  { tier: 6, xp: 3700, name: "Gold Tee", icon: "🥇" },
  { tier: 7, xp: 4800, name: "Season Builder", icon: "🏅" },
  { tier: 8, xp: 6000, name: "Emerald Crest", icon: "💚" },
  { tier: 9, xp: 7200, name: "Platinum Crest", icon: "💎" },
  { tier: 10, xp: 8500, name: "Season Finisher", icon: "🏆" },
] as const;
export type SeasonTier = typeof SEASON_TIERS[number];

export function seasonPeriod(date: string) {
  if (!isDateOnly(date)) throw new Error("Invalid played date for season");
  const first = new Date(date + "T00:00:00Z");
  const quarter = Math.floor(first.getUTCMonth() / 3);
  first.setUTCDate(1);
  first.setUTCMonth(quarter * 3);
  const start = first.toISOString().slice(0, 10);
  first.setUTCMonth(first.getUTCMonth() + 3);
  first.setUTCDate(0);
  const end = first.toISOString().slice(0, 10);
  return { key: "season:" + start, name: ["Winter", "Spring", "Summer", "Fall"][quarter] + " " + date.slice(0, 4), start, end };
}
export type SeasonPeriod = ReturnType<typeof seasonPeriod>;

export function seasonGoals(metrics: ChallengeMetrics): Challenge[] {
  return [
    { key: "season-six-days", title: "Season Regular", description: "Play on six distinct dates this season.", current: metrics.distinctDays, target: 6, unit: "days" },
    { key: "season-three-courses", title: "Course Passport", description: "Play three unique courses this season.", current: metrics.distinctCourses, target: 3, unit: "courses" },
    { key: "season-six-weeks", title: "Steady Season", description: "Play in six different Monday-start weeks within this season.", current: metrics.distinctWeeks, target: 6, unit: "weeks" },
    { key: "season-eight-rated-days", title: "Rated Road", description: "Play an eligible rated 18-hole round on eight distinct dates.", current: metrics.distinctRatedDays, target: 8, unit: "rated days" },
  ];
}

export type RewardCategory = "play" | "weekly" | "monthly" | "seasonal" | "milestone";
export type PreviewReward = {
  key: string; title: string; xp: number; category: RewardCategory;
  roundId: string; playedAt: string; seasonKey: string | null; badge: string | null;
};
export type RoundRewards = {
  awards: PreviewReward[]; earnedXP: number;
  beforeXP: number; afterXP: number; beforeLevel: PreviewLevel; afterLevel: PreviewLevel;
  season: SeasonPeriod; beforeSeasonXP: number; afterSeasonXP: number; earnedSeasonXP: number;
  newTiers: SeasonTier[];
  seasonChanges: { goal: Challenge; previous: number; current: number; completedNow: boolean }[];
};
export type SeasonProgress = SeasonPeriod & {
  xp: number; goals: Challenge[]; unlocked: SeasonTier[];
};

function tiersAt(xp: number) { return SEASON_TIERS.filter(tier => xp >= tier.xp); }

export function challengeAwardXP(key: string) {
  const xp = Object.hasOwn(CHALLENGE_XP, key) ? CHALLENGE_XP[key] : undefined;
  if (xp === undefined) throw new Error("No XP definition for challenge: " + key);
  return xp;
}

export function buildRewardEconomy(cards: readonly CardProgress[], today: string) {
  const currentPeriod = seasonPeriod(today);
  const priorDate = new Date(currentPeriod.start + "T00:00:00Z");
  priorDate.setUTCDate(priorDate.getUTCDate() - 1);
  const previousPeriod = seasonPeriod(priorDate.toISOString().slice(0, 10));
  type Tracker = ReturnType<typeof createChallengeTracker>;
  const periods = new Map<string, Tracker>();
  const seasons = new Map<string, { period: SeasonPeriod; tracker: Tracker; xp: number }>();
  const byRound = new Map<string, RoundRewards>();
  const receiptKeys = new Set<string>();
  const courseIds = new Set<string>();
  const ledger: PreviewReward[] = [];
  let xp = 0;

  function trackerFor(key: string) {
    let tracker = periods.get(key);
    if (!tracker) { tracker = createChallengeTracker(); periods.set(key, tracker); }
    return tracker;
  }

  function getSeason(period: SeasonPeriod) {
    let state = seasons.get(period.key);
    if (!state) { state = { period, tracker: createChallengeTracker(), xp: 0 }; seasons.set(period.key, state); }
    return state;
  }
  // Empty current / previous windows always visible, older played seasons retained.
  getSeason(currentPeriod);
  getSeason(previousPeriod);

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const { round } = card;
    if (!isDateOnly(round.played_at) || round.played_at > today || byRound.has(round.id)) {
      throw new Error("Economy requires effective eligible chronological cards");
    }
    const prior = cards[i - 1]?.round;
    if (prior && (prior.played_at > round.played_at ||
      (prior.played_at === round.played_at && prior.id.localeCompare(round.id) < 0))) {
      throw new Error("Economy requires canonical played-date order");
    }

    const state = getSeason(seasonPeriod(round.played_at));
    const beforeXP = xp;
    const beforeSeasonXP = state.xp;
    const awards: PreviewReward[] = [];

    // Stable identity intentionally independent of the triggering round for
    // daily/period/milestone awards. Replay can attribute it to a different
    // round after correction; it can never increment twice in the same replay.
    function award(identity: string, title: string, amount: number, category: RewardCategory, badge: string | null = null) {
      const key = ECONOMY_VERSION + ":" + identity;
      if (receiptKeys.has(key)) return;
      receiptKeys.add(key);
      const seasonKey = category === "milestone" ? null : state!.period.key;
      const receipt: PreviewReward = { key, title, xp: amount, category, roundId: round.id,
        playedAt: round.played_at, seasonKey, badge };
      ledger.push(receipt);
      awards.push(receipt);
      xp += amount;
      if (seasonKey) state!.xp += amount;
    }

    // One daily base, plus at most one 18-hole top-up. More cards can still
    // count toward records/round-count milestones, never duplicate daily XP.
    award("day:" + round.played_at, "Daily play", DAILY_PLAY_XP, "play");
    if (card.rated) award("day-18:" + round.played_at, "18-hole play bonus", DAILY_18_HOLE_BONUS, "play");

    const milestone = ROUND_MILESTONES.find(item => item.count === i + 1);
    if (milestone) award("round-count:" + milestone.count,
      milestone.count === 1 ? "First individual round" : milestone.count + " individual rounds", milestone.xp, "milestone", milestone.badge);
    if (card.rated && card.ratedCount === 1) award("first-rating", "First rated round", 100, "milestone", "First Rating");
    if (card.establishedNow && card.ratedCount === CAREER_RATING_ESTABLISHED_ROUNDS) {
      award("established-rating", "Five rated rounds", 250, "milestone", "Rating Established");
    }
    if (isPersonalImprovement(card)) award("first-improvement", "First improved personal best", 150, "milestone", "Personal Progress");

    const neverPlayed = !courseIds.has(round.course_id);
    courseIds.add(round.course_id);
    const courseMilestone = neverPlayed ? COURSE_MILESTONES.find(item => item.count === courseIds.size) : null;
    if (courseMilestone) award("course-count:" + courseMilestone.count, courseMilestone.count + " unique courses",
      courseMilestone.xp, "milestone", courseMilestone.badge);

    for (const kind of ["week", "month"] as const) {
      const period = challengePeriod(round.played_at, kind);
      const tracker = trackerFor(period.key);
      tracker.add(card);
      for (const goal of challengeGoals(tracker.metrics(), kind)) if (goal.current >= goal.target) {
        award(period.key + ":" + goal.key, goal.title, challengeAwardXP(goal.key), kind === "week" ? "weekly" : "monthly");
      }
    }

    const seasonBefore = seasonGoals(state.tracker.metrics());
    state.tracker.add(card);
    const seasonAfter = seasonGoals(state.tracker.metrics());
    const seasonChanges: RoundRewards["seasonChanges"] = [];
    for (const [index, goal] of seasonAfter.entries()) {
      const previous = Math.min(seasonBefore[index].current, goal.target);
      const current = Math.min(goal.current, goal.target);
      if (current > previous) seasonChanges.push({ goal, previous, current, completedNow: current === goal.target });
      if (goal.current >= goal.target) award(state.period.key + ":" + goal.key, goal.title, challengeAwardXP(goal.key), "seasonal");
    }

    byRound.set(round.id, {
      awards, earnedXP: xp - beforeXP, beforeXP, afterXP: xp, beforeLevel: levelForXP(beforeXP), afterLevel: levelForXP(xp),
      season: state.period, beforeSeasonXP, afterSeasonXP: state.xp, earnedSeasonXP: state.xp - beforeSeasonXP,
      seasonChanges,
      newTiers: SEASON_TIERS.filter(tier => beforeSeasonXP < tier.xp && state.xp >= tier.xp),
    });
  }

  const seasonProgress: SeasonProgress[] = Array.from(seasons.values()).map(({ period, tracker, xp }) => ({
    ...period, xp, goals: seasonGoals(tracker.metrics()), unlocked: tiersAt(xp),
  })).sort((a, b) => b.start.localeCompare(a.start));
  return { version: ECONOMY_VERSION, xp, level: levelForXP(xp), ledger, byRound,
    badges: ledger.filter(row => row.badge !== null),
    seasons: seasonProgress,
    currentSeason: seasonProgress.find(season => season.key === currentPeriod.key)!,
  };
}

export type RewardEconomy = ReturnType<typeof buildRewardEconomy>;
