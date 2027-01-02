// Career navigation keeps the existing section anchors (including staging redirects).
export type CareerDestination = "overview" | "play" | "challenges" | "collection" | "records" | "inbox" | "catalog" | "simulator" | "training" | "season" | "membership";
const destinations: Record<string, CareerDestination> = {
  "career-membership":"membership", "career-momentum":"overview", "career-heading":"overview", "career-setup":"overview", "career-home":"overview",
  "training-hub":"training", "training-log":"training", "training-history":"training", "training-analytics":"training", "training-goals":"challenges", "training-trophies":"collection",
  "winter-tour":"simulator", "simulator-events":"simulator", "simulator-competition":"simulator", "simulator-ratings":"simulator", "simulator-achievements":"simulator", "simulator-submit":"play", "staging-submit":"play", "round-lab":"play",
  "road-to-spring":"season", "road-to-spring-week":"season", "road-to-spring-chapters":"season", "road-to-spring-trophies":"collection",
  "season-pass":"season", "pro-coach-quests":"challenges", "pro-challenges":"challenges", "personal-quests":"challenges", "career-challenges":"challenges", "season-campaign":"season",
  "season-trophy-cabinet":"collection", "career-achievements":"collection", "season-collection":"collection", "career-rewards":"collection",
  "simulator-history":"records", "pro-coach-analytics":"records", "personal-records":"records", "round-history":"records", "rating-progression":"records",
  "progress-notifications":"inbox", "course-catalog":"catalog", "catalog-review":"catalog",
};
export function careerDestination(hash: string): CareerDestination {
  const anchor=careerAnchor(hash);
  return anchor?destinations[anchor]:"overview";
}
export function careerAnchor(hash:string):string|null {
  const anchor=hash.replace(/^#/, "");
  return Object.hasOwn(destinations,anchor)?anchor:null;
}
