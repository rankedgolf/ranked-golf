import { isDateOnly } from "../career-preview/snapshot";

export const BETA_SOURCES = ["direct", "blog", "calculators", "pureplay"] as const;
export function betaSource(value: unknown): typeof BETA_SOURCES[number] {
  return BETA_SOURCES.find(source => source === value) ?? "direct";
}
export function betaInviteHref(source: unknown) {
  return "mailto:rankedgolf@gmail.com?subject=" + encodeURIComponent("Ranked Golf Career Mode beta invitation") +
    "&body=" + encodeURIComponent("I'd like to request a Career Mode beta invitation.\n\nI found Ranked Golf through: " + betaSource(source) + "\n\nMy golf interests (outdoor, simulator, training): ");
}

/** One activity day per calendar date, regardless of activity type or volume.
 * No expiry, no extra XP, no membership gate. Dates must come from valid saved activities.
 */
export function buildStarterJourney(outdoor: readonly string[], simulator: readonly string[], training: readonly string[], today: string) {
  if (!isDateOnly(today)) throw new Error("Invalid as-of date");
  const dates = [...new Set([...outdoor, ...simulator, ...training].filter(date => isDateOnly(date) && date <= today))].sort();
  return { days: dates.length, current: Math.min(3, dates.length), goal: 3, complete: dates.length >= 3 };
}
export type StarterJourney = ReturnType<typeof buildStarterJourney>;
