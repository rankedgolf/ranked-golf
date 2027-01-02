// Staging-only contract. Membership changes never alter skill rating or base XP.
import type { CoachQuest, CoachAnalytics } from "./coach";
import type { CareerReceipt } from "./receipts";
import type { CardProgress } from "../career-preview/progression";

export const CAREER_PRO_VERSION = "career-pro-v1";
export type CareerPlan = "free" | "pro";
export function careerPlan(tier: unknown): CareerPlan {
  return tier === "pro" || tier === "competitive" ? "pro" : "free";
}

const goals = [
  { period: "week", key: "rated-weekend", title: "Rating Builder+", description: "Play rated 18-hole rounds on two different days this week.", target: 2, reward: "Silver Frequency Crest" },
  { period: "month", key: "rated-month", title: "Monthly Rating Tour", description: "Play rated 18-hole rounds on four different days this month.", target: 4, reward: "Tour Builder Crest" },
  { period: "season", key: "steady-season", title: "Season Trailblazer", description: "Play in six different calendar weeks this season.", target: 6, reward: "Trailblazer Crest" },
] as const;
type Goal = (typeof goals)[number];
type Period = Goal["period"];
function start(date: string, period: Period): string {
  const d = new Date(date + "T00:00:00Z");
  if (period === "week") d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  else {
    d.setUTCDate(1);
    if (period === "season") d.setUTCMonth(Math.floor(d.getUTCMonth() / 3) * 3);
  }
  return d.toISOString().slice(0, 10);
}
function receiptKey(goal: Goal, periodStart: string) {
  return `${CAREER_PRO_VERSION}:${goal.period}:${periodStart}:${goal.key}`;
}

export function buildProProgress(cards: readonly CardProgress[], proRoundIds: ReadonlySet<string>, today: string) {
  const counts = new Map<string, Set<string>>();
  const receipts: CareerReceipt[] = [];
  // CardProgress is already sorted by played date ascending, canonical ID descending.
  // Only server-stamped Pro cards participate, even after a downgrade.
  for (const card of cards) {
    if (!proRoundIds.has(card.round.id)) continue;
    const date = card.round.played_at;
    for (const goal of goals) {
      if (goal.period !== "season" && !card.rated) continue;
      const periodStart = start(date, goal.period);
      const key = receiptKey(goal, periodStart);
      const dates = counts.get(key) ?? new Set<string>();
      const before = dates.size;
      dates.add(goal.period === "season" ? start(date, "week") : date);
      counts.set(key, dates);
      if (before < goal.target && dates.size >= goal.target) {
        receipts.push({receipt_key:key,kind:"collection",xp:0,source_round_id:card.round.id,played_at:date,season_key:"season:"+start(date,"season")});
      }
    }
  }
  return {
    challenges: goals.map(goal => {
      const periodStart = start(today, goal.period);
      const key = receiptKey(goal, periodStart);
      return {...goal, periodStart, current:Math.min(goal.target, counts.get(key)?.size ?? 0), earned:receipts.some(r=>r.receipt_key===key)};
    }),
    receipts,
    collection: receipts.map(receipt => {
      const goal = goals.find(g=>receipt.receipt_key.endsWith(":"+g.key))!;
      return {key:receipt.receipt_key,title:goal.reward,earnedAt:receipt.played_at,roundId:receipt.source_round_id};
    }).reverse(),
  };
}

export function buildProAnalytics(cards: readonly CardProgress[]) {
  const ratings = cards.flatMap(c=>c.rated?[c.rated.roundRawRating]:[]);
  const recent = ratings.slice(-5);
  const previous = ratings.slice(-10,-5);
  const avg = (values:number[])=>values.reduce((a,b)=>a+b,0)/values.length;
  const mean = recent.length ? avg(recent) : null;
  return {
    recentCount:recent.length,
    recentAverage:mean,
    trend:recent.length===5&&previous.length===5?avg(recent)-avg(previous):null,
    consistency:mean!==null&&recent.length>=3?Math.sqrt(avg(recent.map(r=>(r-mean)**2))):null,
    bestRecent:recent.length?Math.max(...recent):null,
  };
}

export type ProProgress = ReturnType<typeof buildProProgress>;
export type ProAnalytics = ReturnType<typeof buildProAnalytics>;
export type MembershipProgress = {
  plan: CareerPlan;
  challenges: ProProgress["challenges"];
  collection: {key:string;title:string;earnedAt:string;roundId:string}[];
  analytics: ProAnalytics | null;
  coachQuests: CoachQuest[] | null;
  coachAnalytics: CoachAnalytics | null;
};
