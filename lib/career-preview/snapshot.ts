import {
  CAREER_RATING_ESTABLISHED_ROUNDS,
  CAREER_RATING_RESEARCH_VERSION,
  CAREER_RATING_WINDOW,
  estimateRoundRating,
} from "../rating-research/careerRating";

export type PreviewRound = {
  id: string;
  played_at: string | null;
  course_id: string | null;
  course_name: string | null;
  tee_box: string | null;
  holes: number | string | null;
  score: number | string | null;
  course_rating: number | string | null;
  slope_rating: number | string | null;
  par: number | string | null;
  round_type: string | null;
  event_id: string | null;
  is_flagged: boolean | null;
};

export type ExclusionReason =
  | "flagged_or_unknown"
  | "unconfirmed_individual_format"
  | "missing_course_or_tee"
  | "invalid_round"
  | "possible_duplicate";

export const exclusionLabels: Record<ExclusionReason, string> = {
  flagged_or_unknown: "Flagged or unconfirmed flag status",
  unconfirmed_individual_format: "Event or unconfirmed individual format",
  missing_course_or_tee: "Missing course or tee identity",
  invalid_round: "Invalid or incomplete round details",
  possible_duplicate: "Matching same-day record — review required",
};

export type ValidRound = PreviewRound & {
  holes: 9 | 18;
  score: number;
  course_rating: number;
  slope_rating: number;
  par: number;
  played_at: string;
  course_id: string;
  course_name: string;
  tee_box: string;
};

export type RatedHistoryRound = ValidRound & {
  roundRating: number;
  careerRating: number;
  roundRawRating: number;
  careerRawRating: number;
  countingRounds: number;
};

export type CareerGoal = {
  title: string;
  current: number;
  target: number;
  start: string;
  end: string;
};

export function isDateOnly(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function numberOrNaN(value: unknown): number {
  if (typeof value === "number") return value;
  // Do not coerce null, empty strings, booleans or arbitrary numeric literals.
  if (typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value.trim())) return Number(value);
  return NaN;
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validatePreviewRound(round: PreviewRound, today: string):
  { valid: ValidRound } | { reason: ExclusionReason } {
  if (round.is_flagged !== false) return { reason: "flagged_or_unknown" };
  if (!["solo", "group"].includes(round.round_type ?? "") || round.event_id !== null) {
    return { reason: "unconfirmed_individual_format" };
  }
  if (!nonempty(round.course_id) || !nonempty(round.course_name) || !nonempty(round.tee_box)) {
    return { reason: "missing_course_or_tee" };
  }
  const holes = numberOrNaN(round.holes);
  const score = numberOrNaN(round.score);
  const course_rating = numberOrNaN(round.course_rating);
  const slope_rating = numberOrNaN(round.slope_rating);
  const par = numberOrNaN(round.par);
  if (!isDateOnly(round.played_at) || round.played_at > today ||
      (holes !== 9 && holes !== 18) ||
      !Number.isInteger(score) || score < holes || score > holes * 20 ||
      !Number.isInteger(par) || par < (holes === 9 ? 27 : 60) || par > (holes === 9 ? 45 : 80) ||
      !Number.isFinite(course_rating) || course_rating < (holes === 9 ? 20 : 45) ||
      course_rating > (holes === 9 ? 45 : 85) ||
      !Number.isInteger(slope_rating) || slope_rating < 55 || slope_rating > 155) {
    return { reason: "invalid_round" };
  }
  return { valid: { ...round, holes, score, course_rating, slope_rating, par,
    played_at: round.played_at, course_id: round.course_id, course_name: round.course_name, tee_box: round.tee_box } };
}

/** Same date, course, normalized tee, card length and score/rating details.
 * These may be legitimate separate rounds; quarantine rather than guess which is real.
 * The preview never deletes, edits or merges any source records.
 */
function duplicateKey(round: ValidRound): string {
  return JSON.stringify([
    round.played_at, round.course_id, round.tee_box.trim().toLowerCase(), round.holes,
    round.score, round.course_rating, round.slope_rating,
  ]);
}

function roundToDisplay(value: number) {
  // Normalize -0, to avoid an artificial negative-zero trend.
  return Number(value.toFixed(1)) || 0;
}

function dateAfter(date: string, days: number): string {
  const result = new Date(date + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function goalsFor(rounds: readonly ValidRound[], today: string): [CareerGoal, CareerGoal] {
  const date = new Date(today + "T00:00:00Z");
  const monday = dateAfter(today, -((date.getUTCDay() + 6) % 7));
  const sunday = dateAfter(monday, 6);
  const start = today.slice(0, 7) + "-01";
  const nextMonth = new Date(start + "T00:00:00Z");
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const end = dateAfter(nextMonth.toISOString().slice(0, 10), -1);

  const count = (first: string, last: string) =>
    rounds.filter(round => round.played_at >= first && round.played_at <= last).length;

  return [
    { title: "Record one individual round", current: count(monday, sunday), target: 1, start: monday, end: sunday },
    { title: "Record four individual rounds", current: count(start, end), target: 4, start, end },
  ];
}

/** Pure projection of the currently supplied complete history. No storage or XP writes.
 * Sorting matches v1: played date descending, then canonical ID ascending.
 * A historical edit or deletion replays the entire effective history.
 * Personal previews are estimates, not verification, official rankings or rewards.
 */
export function buildCareerSnapshot(rows: readonly PreviewRound[], today: string) {
  if (!isDateOnly(today)) throw new Error("Expected a valid as-of date");
  const ids = new Set<string>();
  const valid: ValidRound[] = [];
  const excluded: { id: string; reason: ExclusionReason }[] = [];
  const frequencies = new Map<string, number>();

  for (const row of rows) {
    if (!nonempty(row.id) || ids.has(row.id)) throw new Error("Incomplete or duplicate canonical round IDs");
    ids.add(row.id);
    const result = validatePreviewRound(row, today);
    if ("reason" in result) {
      excluded.push({ id: row.id, reason: result.reason });
      continue;
    }
    valid.push(result.valid);
    const key = duplicateKey(result.valid);
    frequencies.set(key, (frequencies.get(key) ?? 0) + 1);
  }

  const eligible = valid.filter(round => {
    if ((frequencies.get(duplicateKey(round)) ?? 0) === 1) return true;
    excluded.push({ id: round.id, reason: "possible_duplicate" });
    return false;
  }).sort((a, b) => b.played_at.localeCompare(a.played_at) || a.id.localeCompare(b.id));

  const history: RatedHistoryRound[] = [];
  const recentRaw: number[] = [];
  const nineHoleRounds: ValidRound[] = [];
  // Oldest first, so every recorded Career Rating uses only rounds up to that card.
  for (const round of [...eligible].reverse()) {
    if (round.holes === 9) {
      nineHoleRounds.push(round);
      continue;
    }
    const result = estimateRoundRating({
      holes: round.holes, grossScore: round.score,
      courseRating: round.course_rating, slopeRating: round.slope_rating,
    });
    if (result.status !== "rated") {
      // This is an internal rule mismatch; never silently produce a partial rating.
      throw new Error("Eligible round could not be rated");
    }
    recentRaw.push(result.rawRating);
    if (recentRaw.length > CAREER_RATING_WINDOW) recentRaw.shift();
    const careerRawRating = recentRaw.reduce((sum, value) => sum + value, 0) / recentRaw.length;
    history.push({ ...round, roundRating: result.displayRating, careerRating: roundToDisplay(careerRawRating),
      roundRawRating: result.rawRating, careerRawRating, countingRounds: recentRaw.length });
  }
  const latest = history.at(-1) ?? null;
  const previous = history.at(-2) ?? null;
  const best = history.reduce<RatedHistoryRound | null>((best, round) =>
    !best || round.roundRawRating > best.roundRawRating ? round : best, null);
  const minScore = (rounds: readonly ValidRound[]) =>
    rounds.reduce<number | null>((best, round) => best === null ? round.score : Math.min(best, round.score), null);
  const total = eligible.length;
  const nextMilestone = [1, 3, 5, 10, 25, 50, 100, 250, 500].find(target => target > total) ?? null;
  const [weeklyGoal, monthlyGoal] = goalsFor(eligible, today);

  return {
    version: CAREER_RATING_RESEARCH_VERSION,
    status: history.length === 0 ? "unrated" as const :
      history.length < CAREER_RATING_ESTABLISHED_ROUNDS ? "provisional" as const : "established" as const,
    careerRating: latest?.careerRating ?? null,
    careerRawRating: latest?.careerRawRating ?? null,
    lastChange: latest && previous ? roundToDisplay(latest.careerRawRating - previous.careerRawRating) : null,
    countingRounds: latest?.countingRounds ?? 0,
    ratedRounds: history.length,
    totalRounds: total,
    nineHoleRounds: nineHoleRounds.length,
    coursesPlayed: new Set(eligible.map(round => round.course_id)).size,
    best18: minScore(history),
    best9: minScore(nineHoleRounds),
    bestRating: best?.roundRating ?? null,
    latest,
    history,
    eligibleRounds: [...eligible].reverse(), // Chronological, including nine-hole cards.
    excluded,
    nextMilestone,
    weeklyGoal,
    monthlyGoal,
  };
}

/** Highest whole gross score that meets a requested RAW round rating.
 * A displayed rounded rating is not used to award or compare a target.
 */
export function targetGrossScore(targetRating: number, courseRating: number, slopeRating: number) {
  if (!Number.isFinite(targetRating)) return null;
  const at = (score: number) => estimateRoundRating({ holes: 18, grossScore: score, courseRating, slopeRating });
  const min = at(18);
  if (min.status !== "rated") return null;
  if (min.rawRating < targetRating) return { status: "unreachable" as const };
  // Search exact whole-score domain instead of relying on floating floor at boundaries.
  let low = 18;
  let high = 360;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const result = at(mid);
    if (result.status !== "rated") throw new Error("Invalid score search domain");
    if (result.rawRating >= targetRating) low = mid;
    else high = mid - 1;
  }
  return { status: "reachable" as const, score: low };
}
