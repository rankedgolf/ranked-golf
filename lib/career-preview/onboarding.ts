import type { buildCareerSnapshot } from "./snapshot";
import { targetGrossScore } from "./snapshot";

export const careerFocuses = [
  { key: "improve", label: "Improve my game", description: "Chase a stronger round rating and beat your personal benchmarks." },
  { key: "consistency", label: "Play consistently", description: "Build a repeatable playing routine and fill out your career history." },
  { key: "explore", label: "Explore courses", description: "Discover new courses and expand your golf footprint." },
] as const;
export type CareerFocus = (typeof careerFocuses)[number]["key"];
export type CareerSetup = { display_name: string; focus: CareerFocus };

export function parseCareerSetup(name: unknown, focus: unknown): CareerSetup | null {
  if (typeof name !== "string" || typeof focus !== "string") return null;
  const display_name = name.trim();
  if ([...display_name].length < 2 || [...display_name].length > 32 || !/[\p{L}\p{N}]/u.test(display_name) || /[\p{Cc}\p{Cf}]/u.test(display_name)) return null;
  if (!careerFocuses.some(item => item.key === focus)) return null;
  return { display_name, focus: focus as CareerFocus };
}

export function firstCareerSteps(setup: CareerSetup | null, snapshot: Pick<ReturnType<typeof buildCareerSnapshot>, "totalRounds" | "ratedRounds">) {
  return [
    { label: "Create your player identity", done: setup !== null },
    { label: "Record your first scorecard", done: snapshot.totalRounds > 0 },
    { label: "Earn your first 18-hole rating", done: snapshot.ratedRounds > 0 },
  ];
}

export type CareerObjective = { title: string; detail: string; target: string; action: "play" | "challenges"; };
/** Guidance only. Never changes earned XP, challenge definitions, rating or award receipts. */
export function nextCareerObjective(snapshot: ReturnType<typeof buildCareerSnapshot>, focus: CareerFocus, today: string): CareerObjective {
  if (snapshot.totalRounds === 0) return { title: "Your first scorecard", detail: "Choose the course and exact tees you played. Your round will unlock your first career milestones.", target: "1 individual round", action: "play" };
  if (snapshot.ratedRounds === 0) return { title: "Establish your rated baseline", detail: "Your nine-hole results count toward records and eligible rewards. Log an eligible 18-hole round when you play one to start your Career Rating.", target: "1 eligible 18-hole round", action: "play" };
  if (focus === "explore") return { title: "Add a new course", detail: "Play somewhere you haven't recorded before. Your course record is based on unique course IDs, not tee names.", target: `${snapshot.coursesPlayed + 1} career courses`, action: "play" };
  if (focus === "consistency") {
    const week = snapshot.weeklyGoal;
    const playingDays = new Set(snapshot.eligibleRounds.filter(round=>round.played_at>=week.start&&round.played_at<=week.end).map(round=>round.played_at)).size;
    if (playingDays < week.target) return {title:"Build your weekly rhythm",detail:"Record eligible rounds on different playing dates. Check current weekly challenges for the exact reward conditions.",target:`${playingDays} / ${week.target} playing days`,action:"challenges"};
    return {title:"Keep the momentum",detail:`You've met your current weekly playing-day goal. Look ahead to the next campaign or another playing day after ${today}.`,target:"Check weekly and monthly challenges",action:"challenges"};
  }
  const latest = snapshot.latest!;
  // Use the exact formula, not rounded display values. Target one rating point better than the last round.
  const targetRating = Math.ceil((latest.roundRawRating + 1) * 10) / 10;
  const predicted = targetGrossScore(targetRating, latest.course_rating, latest.slope_rating);
  if(predicted?.status!=="reachable")return {title:"Build on your benchmark",detail:"A higher target is outside the model’s score range on your last tee setup. Work toward your next playing-day milestone instead.",target:"Check your weekly challenges",action:"challenges"};
  return { title:"Beat your last rated round", detail: `On ${latest.course_name} · ${latest.tee_box} with the same rating and slope, ${predicted.score} strokes or fewer would meet this target. Elsewhere, use the round rating lab.`, target:`${targetRating.toFixed(1)}+ Round Rating`,action:"play" };
}

export type CareerActivityCounts = { outdoor: number; simulator: number; training: number };

/** Activation is derived from valid saved history, never from a button click or an XP award. */
export function careerStarter(setup: CareerSetup | null, counts: CareerActivityCounts, mode: "sample" | "staging") {
  const outdoor = counts.outdoor > 0;
  const simulator = mode === "staging" && counts.simulator > 0;
  const training = mode === "staging" && counts.training > 0;
  const hasActivity = outdoor || simulator || training;
  const stage = !setup ? "identity" : !hasActivity ? "activity" : "active";
  return { stage, hasActivity, outdoor, simulator, training,
    steps: [
      { label: "Set your identity", detail: "Name and playing goal", done: setup !== null },
      { label: "Log your first activity", detail: mode === "staging" ? "Outdoor, simulator or practice" : "Try an example scorecard", done: hasActivity },
    ],
  } as const;
}
