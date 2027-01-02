// Derived from reconciled, owner-scoped active histories. No XP, rating, or payment writes.
import { isDateOnly } from "../career-preview/snapshot";
import type { CareerFocus } from "../career-preview/onboarding";
import type { ProgressNotice } from "../career-preview/engagement";

export const MOMENTUM_VERSION = "career-momentum-v1";
const shift = (date: string, n: number) =>
  new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const monday = (date: string) => shift(date, -((new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7));
type ActivityMode = "outdoor" | "simulator" | "training";
type Destination = "staging-submit" | "simulator-submit" | "training-log" | "personal-records" | "career-challenges" | "career-momentum";
type Recommendation = { title: string; detail: string; anchor: Destination; label: string };

/** Dates are playing/practice dates, not login dates. One date counts once across all modes.
 * The first-week view is anchored to the earliest current saved date, not signup.
 * The first-three-days milestone remains available after that window; weekly rhythm
 * uses calendar Monday–Sunday. Changing focus never changes completion or awards.
 */
export function buildCareerMomentum(
  outdoor: readonly string[], simulator: readonly string[], training: readonly string[],
  today: string, focus: CareerFocus = "improve",
) {
  if (!isDateOnly(today)) throw new Error("Invalid momentum date");
  const datesByMode = new Map<string, Set<ActivityMode>>();
  for (const [mode, dates] of [["outdoor", outdoor], ["simulator", simulator], ["training", training]] as const) {
    for (const date of dates) {
      if (!isDateOnly(date) || date > today || date < "1900-01-01") continue;
      const modes = datesByMode.get(date) ?? new Set<ActivityMode>();
      modes.add(mode); datesByMode.set(date, modes);
    }
  }
  const dates = [...datesByMode.keys()].sort();
  const start = dates[0] ?? null;
  const firstEnd = start ? shift(start, 6) : null;
  const firstWeek = start !== null && firstEnd !== null ? {
    start, end: firstEnd, active: today <= firstEnd,
    dates: Array.from({ length: 7 }, (_, i) => {
      const date = shift(start, i);
      return { date, active: datesByMode.has(date), future: date > today, today: date === today };
    }),
    count: dates.filter(date => date <= firstEnd).length,
  } : null;
  const firstThree = { current: Math.min(dates.length, 3), target: 3, complete: dates.length >= 3 };
  const weekStart = monday(today);
  const weekEnd = shift(weekStart, 6);
  const currentDates = dates.filter(date => date >= weekStart);
  const weekly = {
    start: weekStart, end: weekEnd, current: Math.min(currentDates.length, 2), target: 2,
    complete: currentDates.length >= 2, total: currentDates.length,
    activeToday: datesByMode.has(today),
    dates: Array.from({ length: 7 }, (_, i) => {
      const date = shift(weekStart, i);
      return { date, active: datesByMode.has(date), future: date > today, today: date === today };
    }),
  };
  // Recent completed weeks are derived, not granted by clicks. Keep a bounded inbox;
  // the lifetime return milestones remain identifiable even after a long absence.
  const notices: ProgressNotice[] = [];
  const notice = (key: string, date: string, title: string, detail: string, icon: string) => {
    notices.push({ key: MOMENTUM_VERSION + ":" + key, kind: "momentum", title, detail, icon,
      date, roundId: MOMENTUM_VERSION + ":" + key });
  };
  if (dates[1]) notice("return", dates[1], "Second golf day recorded", "You came back for another distinct activity date. Your career is taking shape.", "↗");
  if (dates[2]) notice("first-three", dates[2], "Momentum unlocked", "Three distinct golf days recorded. Keep the rhythm going, at your own pace.", "✦");
  const recentWeeks = Array.from({ length: 12 }, (_, i) => {
    const start = shift(weekStart, -7 * i);
    const end = shift(start, 6);
    const active = dates.filter(date => date >= start && date <= end);
    if (active[1]) notice("week:" + start, active[1], "Weekly rhythm complete", "Two different golf days in this calendar week. Your normal activity rewards still apply.", "◈");
    return {start, end, complete: active.length >= 2};
  });
  const lastDate = dates.at(-1);
  const lastModes = lastDate ? datesByMode.get(lastDate)! : new Set<ActivityMode>();
  const nextActivity: Recommendation = focus === "explore"
    ? lastModes.has("simulator") && !lastModes.has("outdoor")
      ? {title:"Explore a virtual course",detail:"Try a new simulator course when you play next. A familiar course also counts toward your activity-day goal.",anchor:"simulator-submit",label:"Log simulator round"}
      : {title:"Explore another course",detail:"Record a round at a different course, or revisit a favorite. Both count toward your activity-day goal.",anchor:"staging-submit",label:"Log outdoor round"}
    : focus === "improve"
      ? {title:"Work on one skill",detail:lastModes.has("simulator")?"Pick a focused simulator or real-world drill to complement your last simulator round.":"Choose a focused drill and measure the result against your own progress.",anchor:"training-log",label:"Choose a drill"}
      : lastModes.has("simulator") && !lastModes.has("outdoor")
        ? {title:"Build your simulator rhythm",detail:"A simulator round or training session on a new date keeps your career moving.",anchor:"simulator-submit",label:"Log simulator round"}
        : lastModes.has("training") && !lastModes.has("outdoor")
          ? {title:"Repeat a practice routine",detail:"Log another focused session on a different date. Either environment counts.",anchor:"training-log",label:"Log practice"}
          : {title:"Make time for your next round",detail:"Nine or eighteen eligible outdoor holes count, or train or play indoors if that's more convenient.",anchor:"staging-submit",label:"Log outdoor round"};
  const recommendation: Recommendation = !start
    ? {...nextActivity,title:"Start with one golf day",detail:"Choose any outdoor round, simulator round or focused practice session. One activity date starts your journey."}
    : weekly.activeToday && (!weekly.complete || !firstThree.complete)
      ? {title:"You've made progress today",detail:"Your next distinct golf day counts separately. "+nextActivity.detail,anchor:"career-challenges",label:"Explore challenges"}
      : weekly.complete && firstThree.complete
        ? {title:"Weekly rhythm complete",detail:"Your two-day goal is met. Review your personal records or take a break; a fresh weekly goal starts Monday.",anchor:"personal-records",label:"View records"}
        : nextActivity;
  return {firstThree, firstWeek, weekly, recentWeeks, recommendation,
    notices: notices.sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key))};
}
export type CareerMomentumState = ReturnType<typeof buildCareerMomentum>;
