/**
 * Ranked Golf 2.0 research only. Used by the local-gated Career Mode preview.
 * Never substitute these estimates for the legacy points, RGI or official handicap.
 */
export const CAREER_RATING_RESEARCH_VERSION = "career-rating-research-v1";
export const CAREER_RATING_WINDOW = 10;
export const CAREER_RATING_ESTABLISHED_ROUNDS = 5;

export type RoundRatingInput = {
  holes: number;
  grossScore: number;
  courseRating: number;
  slopeRating: number;
};

export type RoundRatingResult =
  | { status: "rated"; rawRating: number; displayRating: number; version: string }
  | { status: "unsupported_format" | "invalid_input" };

/** 100 corresponds to matching the supplied 18-hole course rating.
 * One slope-normalized stroke changes the estimate by one rating point.
 * No proof multiplier, clipping, 9-hole extrapolation or rounding before aggregation.
 */
export function estimateRoundRating(input: RoundRatingInput): RoundRatingResult {
  if (input.holes !== 18) {
    return { status: input.holes === 9 ? "unsupported_format" : "invalid_input" };
  }
  const { grossScore, courseRating, slopeRating } = input;
  if (
    !Number.isInteger(grossScore) || grossScore < 18 || grossScore > 360 ||
    !Number.isFinite(courseRating) || courseRating < 45 || courseRating > 85 ||
    !Number.isInteger(slopeRating) || slopeRating < 55 || slopeRating > 155
  ) {
    return { status: "invalid_input" };
  }

  const rawRating = 100 - ((grossScore - courseRating) * 113) / slopeRating;
  return {
    status: "rated",
    rawRating,
    displayRating: Number(rawRating.toFixed(1)),
    version: CAREER_RATING_RESEARCH_VERSION,
  };
}

export type CareerRatingRound = RoundRatingInput & {
  roundId: string;
  /** Date played in ISO date-only format, not upload time. */
  playedAt: string;
};

/**
 * Input contract: one effective, eligible individual round per canonical ID;
 * the caller resolves ownership, revisions, verification and voided/flagged records.
 * This pure experiment cannot establish sporting eligibility or authorize a write.
 */
export function estimateCareerRating(rounds: readonly CareerRatingRound[]) {
  const seen = new Set<string>();
  const rated: { roundId: string; playedAt: string; rawRating: number }[] = [];
  for (const round of rounds) {
    if (!round.roundId.trim() || seen.has(round.roundId)) {
      throw new Error("Expected unique, nonempty canonical round IDs");
    }
    seen.add(round.roundId);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(round.playedAt) ||
      !Number.isFinite(Date.parse(round.playedAt)) ||
      new Date(round.playedAt).toISOString().slice(0, 10) !== round.playedAt
    ) {
      throw new Error("Expected a valid played date");
    }

    const result = estimateRoundRating(round);
    if (result.status === "rated") {
      rated.push({ roundId: round.roundId, playedAt: round.playedAt, rawRating: result.rawRating });
    }
  }

  const counting = rated.sort((a, b) =>
    b.playedAt.localeCompare(a.playedAt) || a.roundId.localeCompare(b.roundId)
  ).slice(0, CAREER_RATING_WINDOW);

  const rawRating = counting.length
    ? counting.reduce((sum, round) => sum + round.rawRating, 0) / counting.length
    : null;

  return {
    version: CAREER_RATING_RESEARCH_VERSION,
    status: counting.length === 0 ? "unrated" as const :
      counting.length < CAREER_RATING_ESTABLISHED_ROUNDS ? "provisional" as const : "established" as const,
    rawRating,
    displayRating: rawRating === null ? null : Number(rawRating.toFixed(1)),
    eligibleRoundCount: rated.length,
    excludedRoundCount: rounds.length - rated.length,
    countingRoundIds: counting.map(round => round.roundId),
  };
}
