import { RATING_SHORT } from "../rating-research/rating-notice";
// Fictional social prototype. No storage, public endpoints, trust scores or
// account writes. All displayed numbers come from the existing effective cards.
import { buildCareerSnapshot, type PreviewRound } from "./snapshot";
import { buildProgression, isPersonalImprovement, type CardProgress } from "./progression";
import { buildRewardEconomy, type RewardEconomy } from "./economy";
import { buildEngagement, type Engagement } from "./engagement";
import { sampleCourses } from "./sample";
import { CAREER_RATING_ESTABLISHED_ROUNDS, CAREER_RATING_RESEARCH_VERSION } from "../rating-research/careerRating";

type Snapshot = ReturnType<typeof buildCareerSnapshot>;
export type CareerIdentity = ReturnType<typeof buildCareerIdentity>;
export type PreviewMode = "sample" | "history" | "staging";

export function buildCareerIdentity(snapshot: Snapshot, economy: RewardEconomy, engagement: Engagement,
  featured: readonly string[] = []) {
  const earned = engagement.achievements.filter(a => a.unlocked);
  const collectibles = featured.filter((key, i) => featured.indexOf(key) === i)
    .flatMap(key => engagement.collectibles.filter(c => c.key === key)).slice(0, 3);
  const days = new Set(snapshot.eligibleRounds.map(r => r.played_at));
  const reached = snapshot.history.length > 0 ? Math.max(...snapshot.history.map(r => r.careerRawRating)) : null;
  return {
    careerRating: snapshot.careerRating, status: snapshot.status, ratedRounds: snapshot.ratedRounds,
    countingRounds: snapshot.countingRounds, bestRating: snapshot.bestRating,
    highestCareerRating: reached === null ? null : Number(reached.toFixed(1)),
    totalRounds: snapshot.totalRounds, nineHoleRounds: snapshot.nineHoleRounds,
    courses: snapshot.coursesPlayed, days: days.size, best18: snapshot.best18, best9: snapshot.best9,
    joinedOn: snapshot.eligibleRounds[0]?.played_at ?? null,
    level: economy.level.level, title: economy.level.rank.title, emblem: economy.level.rank.icon, xp: economy.xp,
    achievements: earned, collectibles, earnedCollectionCount: engagement.collectibles.length,
    history: snapshot.history.map(r => ({
      id: r.id, date: r.played_at, course: r.course_name, score: r.score,
      roundRating: r.roundRating, careerRating: r.careerRating,
    })),
  };
}

export type ShareCardData = {
  ratingVersion: typeof CAREER_RATING_RESEARCH_VERSION;
  golfer: string; course: string; tee: string; date: string; holes: 9 | 18;
  score: number; toPar: number; courseRating: number; slope: number;
  roundRating: number | null; careerRating: number | null; ratingStatus: Snapshot["status"];
  personalBest: boolean;
};

/** A small, deliberately explicit public-looking projection. Owner history is
 * never exported in this prototype. No UUIDs, emails, proof links, notes or
 * account XP are ever included. Rates at the card's chronological position. */
export function shareCardFor(mode: PreviewMode, golfer: string, card: CardProgress, snapshot: Snapshot): ShareCardData | null {
  if (mode !== "sample" || !snapshot.eligibleRounds.some(r => r.id === card.round.id)) return null;
  const { round, rated, after } = card;
  return {
    ratingVersion: CAREER_RATING_RESEARCH_VERSION, golfer, course: round.course_name, tee: round.tee_box, date: round.played_at,
    holes: round.holes, score: round.score, toPar: round.score - round.par, courseRating: round.course_rating,
    slope: round.slope_rating, roundRating: rated?.roundRating ?? null, careerRating: after?.careerRating ?? null,
    ratingStatus: !after ? "unrated" : card.ratedCount < CAREER_RATING_ESTABLISHED_ROUNDS ? "provisional" : "established",
    personalBest: isPersonalImprovement(card),
  };
}

export const ratingLabel = (value: number | null) => value === null ? "—" : value.toFixed(1);
export const scoreToPar = (value: number) => value === 0 ? "E" : value > 0 ? "+" + value : String(value);
export function shareSummary(card: ShareCardData) {
  return [
    "Ranked Golf · FICTIONAL CAREER PREVIEW",
    card.personalBest ? "New personal best!" : "Round complete",
    card.golfer + " · " + card.course + " · " + card.date,
    card.score + " strokes (" + scoreToPar(card.toPar) + ") · " + card.holes + " holes · " + card.tee,
    "Course rating " + card.courseRating.toFixed(1) + " / slope " + card.slope,
    card.roundRating === null ? "Nine-hole scorecard — no 18-hole Round Rating" : "Round Rating: " + ratingLabel(card.roundRating),
    card.careerRating === null ? "Career Rating not yet established" :
      "Career Rating " + ratingLabel(card.careerRating) + " (" + card.ratingStatus + " estimate" + (card.holes === 9 ? ", unchanged" : "") + ")",
    RATING_SHORT,
  ].join("\n");
}

// Fixtures derive from the same sample courses and model as the demo golfer.
export const FRIENDS = [
  { id: "friend-jordan", name: "Jordan Brooks", initials: "JB", location: "Massachusetts",
    scores: [96, 94, 91, 92, 89, 85, 83, 82], nineOnly: false },
  { id: "friend-morgan", name: "Morgan Reed", initials: "MR", location: "Florida",
    scores: [76, 78, 73], nineOnly: false },
  { id: "friend-casey", name: "Casey Park", initials: "CP", location: "Colorado",
    scores: [52, 47, 45, 42], nineOnly: true },
] as const;

export function buildSampleFriends(today: string) {
  return FRIENDS.map(friend => {
    const rows: PreviewRound[] = friend.scores.map((score, i) => {
      const date = new Date(today + "T00:00:00Z");
      date.setUTCDate(date.getUTCDate() - (friend.scores.length - i) * 2);
      const preset = sampleCourses[i % sampleCourses.length];
      return { ...preset, id: friend.id + "-" + i, played_at: date.toISOString().slice(0, 10),
        holes: friend.nineOnly ? 9 : 18, score, ...(friend.nineOnly ? { course_rating: 35.2, slope_rating: 119, par: 36 } : {}),
        round_type: "solo", is_flagged: false, event_id: null };
    });
    const snapshot = buildCareerSnapshot(rows, today);
    const { cards } = buildProgression(snapshot);
    const economy = buildRewardEconomy(cards, today);
    const engagement = buildEngagement(cards, economy, today);
    return { ...friend, profile: buildCareerIdentity(snapshot, economy, engagement, engagement.collectibles.slice(0, 3).map(c => c.key)),
      featuredRound: shareCardFor("sample", friend.name, cards.at(-1)!, snapshot)! };
  });
}
export type SampleFriend = ReturnType<typeof buildSampleFriends>[number];

export type DemoPost = { key: string; owner: "self" | "friend"; personId: string | null; cardId: string | null; card: ShareCardData };

/** Rebuild rather than cache post contents, so invalidated/duplicate rounds
 * vanish and backdated cards cannot keep stale personal-best claims. Never
 * fabricate a public post for the owner without explicit local publication. */
export function buildDemoFeed(mode: PreviewMode, golfer: string, published: readonly string[],
  cards: readonly CardProgress[], snapshot: Snapshot, friends: readonly SampleFriend[]): DemoPost[] {
  if (mode !== "sample") return [];
  const cardMap = new Map(cards.map(c => [c.round.id, c]));
  const own = [...new Set(published)].reverse().flatMap(id => {
    const card = cardMap.get(id);
    const share = card ? shareCardFor(mode, golfer, card, snapshot) : null;
    return share ? [{ key: "own:" + id, owner: "self" as const, personId: null, cardId: id, card: share }] : [];
  });
  return [...own, ...friends.map(f => ({ key: "demo:" + f.id, owner: "friend" as const, personId: f.id,
    cardId: null, card: f.featuredRound }))];
}

/** Like-for-like labels, no comparison of mixed-length gross scores or
 * provisional vs established claims of ranking superiority. */
export function comparisonRows(own: CareerIdentity, friend: CareerIdentity) {
  const status = (p: CareerIdentity) => p.status === "unrated" ? "Not rated" : p.status === "provisional" ? "Provisional" : "Established";
  return [
    { label: "Career Rating", own: ratingLabel(own.careerRating), friend: ratingLabel(friend.careerRating) },
    { label: "Rating status", own: status(own), friend: status(friend) },
    { label: "Rated 18-hole rounds", own: String(own.ratedRounds), friend: String(friend.ratedRounds) },
    { label: "Best Round Rating", own: ratingLabel(own.bestRating), friend: ratingLabel(friend.bestRating) },
    { label: "Best 18-hole score", own: own.best18?.toString() ?? "—", friend: friend.best18?.toString() ?? "—" },
    { label: "Best 9-hole score", own: own.best9?.toString() ?? "—", friend: friend.best9?.toString() ?? "—" },
    { label: "Days played", own: String(own.days), friend: String(friend.days) },
    { label: "Courses played", own: String(own.courses), friend: String(friend.courses) },
    { label: "Career level", own: String(own.level), friend: String(friend.level) },
    { label: "Achievements", own: String(own.achievements.length), friend: String(friend.achievements.length) },
  ];
}
