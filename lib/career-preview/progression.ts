// Career progression is derived from the same effective eligible cards as the
// rating preview. Nothing here grants XP, persists awards or verifies results.
import { CAREER_RATING_ESTABLISHED_ROUNDS } from "../rating-research/careerRating";
import type { buildCareerSnapshot, ValidRound, RatedHistoryRound } from "./snapshot";

type Snapshot = ReturnType<typeof buildCareerSnapshot>;
export type PeriodKind = "week" | "month";
export type Challenge = {
  key: string; title: string; description: string; current: number; target: number; unit: string;
};
type RecordKind = "score9" | "score18" | "vsPar9" | "vsPar18" | "roundRating" | "careerRating" | "teeScore";
export type PersonalRecord = {
  kind: RecordKind; label: string; value: number; round: ValidRound;
};
export type RecordEvent = PersonalRecord & {
  status: "first" | "improved" | "matched"; previous: number | null;
};
export type CardProgress = {
  round: ValidRound;
  rated: RatedHistoryRound | null;
  before: RatedHistoryRound | null;
  after: RatedHistoryRound | null;
  ratedCount: number;
  recordEvents: RecordEvent[];
  establishedNow: boolean;
  milestone: number | null;
};

export function teeRecordKey(round: ValidRound) {
  // Tee name alone is not a comparable layout. Include the saved rating/slope/par.
  return JSON.stringify([round.course_id, round.tee_box.trim().toLowerCase(), round.holes,
    round.course_rating, round.slope_rating, round.par]);
}

const milestones = new Set([1, 3, 5, 10, 25, 50, 100, 250, 500]);

/** Chronological replay. Same-day order follows the v1 canonical ID rule.
 * Strict improvements compare raw values; a matching record keeps its first
 * occurrence. First records are baselines, not "improved personal bests".
 */
export function buildProgression(snapshot: Snapshot) {
  const records = new Map<RecordKind, PersonalRecord>();
  const teeRecords = new Map<string, PersonalRecord>();
  const ratedById = new Map(snapshot.history.map(round => [round.id, round]));
  const cards: CardProgress[] = [];
  let previousRating: RatedHistoryRound | null = null;
  let ratedCount = 0;

  for (const round of snapshot.eligibleRounds) {
    const recordEvents: RecordEvent[] = [];
    function consider(kind: RecordKind, label: string, value: number, higherIsBetter = false) {
      const key = kind === "teeScore" ? teeRecordKey(round) : kind;
      const existing = kind === "teeScore" ? teeRecords.get(key) : records.get(kind);
      const record: PersonalRecord = { kind, label, value, round };
      const improved = existing && (higherIsBetter ? value > existing.value : value < existing.value);
      if (!existing || improved || value === existing.value) {
        recordEvents.push({ ...record, status: !existing ? "first" : improved ? "improved" : "matched", previous: existing?.value ?? null });
      }
      if (!existing || improved) {
        if (kind === "teeScore") teeRecords.set(key, record);
        else records.set(kind, record);
      }
    }

    consider(round.holes === 9 ? "score9" : "score18", `Best ${round.holes}-hole score`, round.score);
    consider(round.holes === 9 ? "vsPar9" : "vsPar18", `Best ${round.holes}-hole score to par`, round.score - round.par);
    consider("teeScore", "Best score on this recorded tee setup", round.score);
    const rated = ratedById.get(round.id) ?? null;
    const before = previousRating;
    if (rated) {
      consider("roundRating", "Best round rating", rated.roundRawRating, true);
      consider("careerRating", "Highest Career Rating", rated.careerRawRating, true);
      previousRating = rated;
      ratedCount++;
    }
    const count = cards.length + 1;
    cards.push({ round, rated, before, after: previousRating, ratedCount, recordEvents,
      establishedNow: !!rated && ratedCount === CAREER_RATING_ESTABLISHED_ROUNDS, milestone: milestones.has(count) ? count : null });
  }

  return { cards, records: Array.from(records.values()), teeRecords: Array.from(teeRecords.values()).sort((a, b) =>
    a.round.course_name.localeCompare(b.round.course_name) || a.round.holes - b.round.holes ||
    a.round.tee_box.localeCompare(b.round.tee_box) || teeRecordKey(a.round).localeCompare(teeRecordKey(b.round))) };
}

function shiftDate(date: string, days: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function weekStart(date: string) {
  return shiftDate(date, -((new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7));
}

/** Full calendar windows keyed by UTC played date, not upload or wall-clock time. */
export function challengePeriod(date: string, kind: PeriodKind, previous = false) {
  if (kind === "week") {
    const start = shiftDate(weekStart(date), previous ? -7 : 0);
    return { key: "week:" + start, start, end: shiftDate(start, 6) };
  }
  const first = new Date(date.slice(0, 7) + "-01T00:00:00Z");
  if (previous) first.setUTCMonth(first.getUTCMonth() - 1);
  const start = first.toISOString().slice(0, 10);
  first.setUTCMonth(first.getUTCMonth() + 1);
  return { key: "month:" + start, start, end: shiftDate(first.toISOString().slice(0, 10), -1) };
}

export function isPersonalImprovement(card: CardProgress) {
  return card.recordEvents.some(event => event.status === "improved" &&
    ["score9", "score18", "roundRating"].includes(event.kind));
}

/** Shared distinct-count accumulator for challenge views and reward replay.
 * Each tracker receives eligible chronological cards within one period.
 */
export function createChallengeTracker() {
  let count = 0;
  let rated = 0;
  let improved = 0;
  const days = new Set<string>();
  const courses = new Set<string>();
  const weeks = new Set<string>();
  const ratedDays = new Set<string>();
  return {
    add(card: CardProgress) {
      count++;
      days.add(card.round.played_at);
      courses.add(card.round.course_id);
      weeks.add(weekStart(card.round.played_at));
      if (card.rated) { rated++; ratedDays.add(card.round.played_at); }
      if (isPersonalImprovement(card)) improved++;
    },
    metrics() {
      return { count, rated, improved, distinctDays: days.size, distinctCourses: courses.size,
        distinctWeeks: weeks.size, distinctRatedDays: ratedDays.size };
    },
  };
}

export type ChallengeMetrics = ReturnType<ReturnType<typeof createChallengeTracker>["metrics"]>;

export function challengeGoals({ count, distinctDays, distinctCourses, distinctWeeks, rated, improved }: ChallengeMetrics, kind: PeriodKind): Challenge[] {
  return kind === "week" ? [
    { key: "weekly-first-tee", title: "First Tee", description: "Record one eligible individual round.", current: count, target: 1, unit: "rounds" },
    { key: "weekly-two-days", title: "Two-Day Player", description: "Play on two different dates this week.", current: distinctDays, target: 2, unit: "days" },
    { key: "weekly-rated-round", title: "Rating Builder", description: "Record an eligible 18-hole rated round.", current: rated, target: 1, unit: "rated rounds" },
  ] : [
    { key: "monthly-four-rounds", title: "Monthly Grind", description: "Record four eligible individual rounds.", current: count, target: 4, unit: "rounds" },
    { key: "monthly-three-courses", title: "Road Tripper", description: "Play three different courses this month.", current: distinctCourses, target: 3, unit: "courses" },
    { key: "monthly-three-weeks", title: "Weekly Warrior", description: "Play in three different Monday-start weeks within this month.", current: distinctWeeks, target: 3, unit: "weeks" },
    { key: "monthly-personal-best", title: "Better Than Before", description: "Strictly improve a lifetime 9-hole score, 18-hole score or round rating.", current: improved, target: 1, unit: "record rounds" },
  ];
}

export function buildChallenges(cards: readonly CardProgress[], date: string, kind: PeriodKind, previous = false) {
  const period = challengePeriod(date, kind, previous);
  const tracker = createChallengeTracker();
  for (const card of cards) if (card.round.played_at >= period.start && card.round.played_at <= period.end && card.round.played_at <= date) {
    tracker.add(card);
  }
  const goals = challengeGoals(tracker.metrics(), kind);
  return { ...period, kind, goals, completed: goals.filter(goal => goal.current >= goal.target).length };
}

export type ChallengeProgress = ReturnType<typeof buildChallenges>;
export type ChallengeChange = {
  kind: PeriodKind; title: string; previous: number; current: number; target: number; completedNow: boolean;
};

export function resultForRound(progression: ReturnType<typeof buildProgression>, id: string) {
  const index = progression.cards.findIndex(card => card.round.id === id);
  if (index < 0) return null;
  const card = progression.cards[index];
  // Compare the same period at the played date before and after this card.
  // Later rounds cannot claim credit on a historical result screen.
  const previous = progression.cards.slice(0, index);
  const through = progression.cards.slice(0, index + 1);
  const changes: ChallengeChange[] = [];
  for (const kind of ["week", "month"] as const) {
    const old = buildChallenges(previous, card.round.played_at, kind);
    const next = buildChallenges(through, card.round.played_at, kind);
    next.goals.forEach((goal, i) => {
      const before = Math.min(old.goals[i].current, goal.target);
      const after = Math.min(goal.current, goal.target);
      if (after > before) changes.push({ kind, title: goal.title, previous: before, current: after,
        target: goal.target, completedNow: after === goal.target });
    });
  }
  return { ...card, challengeChanges: changes,
    ratingChange: card.before && card.after ? (Number((card.after.careerRawRating - card.before.careerRawRating).toFixed(1)) || 0) : null };
}

export type RoundResult = NonNullable<ReturnType<typeof resultForRound>>;

export function recordValue(record: Pick<PersonalRecord, "kind" | "value">) {
  if (record.kind === "roundRating" || record.kind === "careerRating") return record.value.toFixed(1);
  if (record.kind === "vsPar9" || record.kind === "vsPar18") return record.value === 0 ? "E" : record.value > 0 ? "+" + record.value : String(record.value);
  return String(record.value);
}
