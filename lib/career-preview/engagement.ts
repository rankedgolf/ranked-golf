// Read-only candidate engagement layer. Uses the same eligible card replay and
// existing reward economy; no XP, membership, verification or database writes.
import { COURSE_MILESTONES, ROUND_MILESTONES, SEASON_TIERS, challengeAwardXP, type RewardEconomy } from "./economy";
import { buildChallenges, challengePeriod, isPersonalImprovement, teeRecordKey, weekStart, type CardProgress } from "./progression";

export const ENGAGEMENT_VERSION = "career-engagement-preview-v1";
type Category = "Career" | "Performance" | "Exploration" | "Consistency" | "Special";
type Rarity = "Common" | "Rare" | "Epic" | "Legendary";
type Metrics = {
  rounds: number; courses: number; rated: number; improved: number; nine: number;
  days: number; weeks: number; solo: number; group: number; teeVisits: number;
  best18: number; best9: number; bestRating: number; bestVsPar18: number; maxCardsOnDay: number;
  exact100: number;
};
type Metric = keyof Metrics;
type AchievementDefinition = {
  key: string; name: string; description: string; icon: string; category: Category; rarity: Rarity;
  metric: Metric; target: number; secret?: boolean;
  // Some legacy preview milestone badges also carry existing XP receipts.
  economyIdentity?: string;
};
const def = (key: string, name: string, description: string, icon: string, category: Category,
  rarity: Rarity, metric: Metric, target: number, options: Partial<Pick<AchievementDefinition, "secret" | "economyIdentity">> = {}): AchievementDefinition =>
  ({ key, name, description, icon, category, rarity, metric, target, ...options });

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  ...ROUND_MILESTONES.filter(item => item.badge).map(item => def("rounds-" + item.count, item.badge!,
    "Record " + item.count + " eligible individual round" + (item.count === 1 ? "." : "s."), "🏌️", "Career",
    item.count >= 100 ? "Legendary" : item.count >= 25 ? "Epic" : item.count >= 10 ? "Rare" : "Common",
    "rounds", item.count, { economyIdentity: "round-count:" + item.count })),
  def("first-rating", "First Rating", "Record your first eligible 18-hole rating.", "🎯", "Career", "Common", "rated", 1, { economyIdentity: "first-rating" }),
  def("rating-established", "Rating Established", "Record five eligible rated rounds.", "📈", "Career", "Rare", "rated", 5, { economyIdentity: "established-rating" }),
  def("personal-progress", "Personal Progress", "Strictly improve a prior lifetime score or Round Rating record.", "✨", "Performance", "Common", "improved", 1, { economyIdentity: "first-improvement" }),
  ...COURSE_MILESTONES.filter(item => item.badge).map(item => def("courses-" + item.count, item.badge!,
    "Play " + item.count + " different eligible courses.", "🧭", "Exploration",
    item.count >= 50 ? "Legendary" : item.count >= 25 ? "Epic" : "Rare",
    "courses", item.count, { economyIdentity: "course-count:" + item.count })),
  def("break-100", "Break 100", "Shoot under 100 on 18 holes.", "💯", "Performance", "Common", "best18", 99),
  def("break-90", "Break 90", "Shoot under 90 on 18 holes.", "🏅", "Performance", "Rare", "best18", 89),
  def("break-80", "Break 80", "Shoot under 80 on 18 holes.", "🔥", "Performance", "Epic", "best18", 79),
  def("break-70", "Break 70", "Shoot under 70 on 18 holes.", "🏆", "Performance", "Legendary", "best18", 69),
  def("short-card-40", "Front Nine Fire", "Shoot under 40 on an eligible nine-hole card.", "⛳", "Performance", "Rare", "best9", 39),
  def("rating-90", "Rating 90 Club", "Reach a raw 18-hole Round Rating of 90.", "🎯", "Performance", "Rare", "bestRating", 90),
  def("rating-100", "Triple Digits", "Reach a raw 18-hole Round Rating of 100.", "💎", "Performance", "Epic", "bestRating", 100),
  def("rating-105", "Elite Round", "Reach a raw 18-hole Round Rating of 105.", "⚡", "Performance", "Legendary", "bestRating", 105),
  def("rating-110", "Extraordinary Round", "Reach a raw 18-hole Round Rating of 110.", "🌟", "Performance", "Legendary", "bestRating", 110),
  def("improvement-5", "Never Settled", "Set strict lifetime scoring or Round Rating improvements on five cards.", "📈", "Performance", "Epic", "improved", 5),
  def("nine-5", "Nine-Hole Regular", "Record five eligible nine-hole rounds.", "⛳", "Consistency", "Common", "nine", 5),
  def("nine-25", "Nine-Hole Veteran", "Record 25 eligible nine-hole rounds.", "🏅", "Consistency", "Epic", "nine", 25),
  def("weeks-4", "Weekly Regular", "Play in four distinct Monday-start weeks.", "📅", "Consistency", "Rare", "weeks", 4),
  def("weeks-12", "Season of Golf", "Play in 12 distinct Monday-start weeks across your career.", "🗓️", "Consistency", "Epic", "weeks", 12),
  def("days-25", "Fairway Habit", "Play on 25 distinct dates.", "🌱", "Consistency", "Epic", "days", 25),
  def("days-100", "Hundred Days of Golf", "Play on 100 distinct dates.", "🏆", "Consistency", "Legendary", "days", 100),
  def("solo-25", "Lone Wolf", "Record 25 eligible solo cards.", "🐺", "Consistency", "Rare", "solo", 25),
  def("group-10", "Golf Crew", "Record ten eligible individual cards played in a group.", "🤝", "Consistency", "Rare", "group", 10),
  def("tee-10", "Home Course Hero", "Record ten cards on the same saved course, tee, hole count, rating, slope and par setup.", "🏡", "Exploration", "Rare", "teeVisits", 10),
  def("double-dip", "Double Dip", "Record two distinct eligible cards on a single played date.", "⚡", "Special", "Rare", "maxCardsOnDay", 2, { secret: true }),
  def("two-under", "Red Numbers", "Shoot at least two under par on an eligible 18-hole round.", "🔴", "Special", "Epic", "bestVsPar18", -2, { secret: true }),
  def("exact-100", "Perfect Hundred", "Record exactly 100 strokes on 18 holes.", "💯", "Special", "Rare", "exact100", 1, { secret: true }),
];

const lowerMetrics = new Set<Metric>(["best18", "best9", "bestVsPar18"]);
type Earning = { roundId: string; date: string };
export type Achievement = AchievementDefinition & {
  current: number | null; unlocked: Earning | null; xp: number;
};

function initialMetrics(): Metrics {
  return { rounds: 0, courses: 0, rated: 0, improved: 0, nine: 0, days: 0, weeks: 0, solo: 0, group: 0, teeVisits: 0,
    best18: Infinity, best9: Infinity, bestRating: -Infinity, bestVsPar18: Infinity, maxCardsOnDay: 0, exact100: 0 };
}

function meets(d: AchievementDefinition, metrics: Metrics) {
  return lowerMetrics.has(d.metric) ? metrics[d.metric] <= d.target : metrics[d.metric] >= d.target;
}

export function achievementProgress(a: Achievement) {
  if (a.unlocked) return { value: 1, max: 1, label: "Unlocked" };
  if (lowerMetrics.has(a.metric) || a.metric === "bestRating") {
    return { value: 0, max: 1, label: a.current === null ? "Set your first benchmark" : "Personal best: " + (a.metric === "bestRating" ? a.current.toFixed(3) : a.current) };
  }
  return { value: Math.min(a.current ?? 0, a.target), max: a.target, label: Math.min(a.current ?? 0, a.target) + " / " + a.target };
}

export function buildAchievements(cards: readonly CardProgress[], economy: RewardEconomy) {
  const m = initialMetrics();
  const courses = new Set<string>();
  const dates = new Map<string, number>();
  const weeks = new Set<string>();
  const tees = new Map<string, number>();
  const earned = new Map<string, Earning>();
  for (const card of cards) {
    const r = card.round;
    m.rounds++;
    courses.add(r.course_id); m.courses = courses.size;
    const visits = (dates.get(r.played_at) ?? 0) + 1;
    dates.set(r.played_at, visits); m.days = dates.size; m.maxCardsOnDay = Math.max(m.maxCardsOnDay, visits);
    weeks.add(weekStart(r.played_at)); m.weeks = weeks.size;
    const tee = teeRecordKey(r);
    const teeCount = (tees.get(tee) ?? 0) + 1; tees.set(tee, teeCount);
    m.teeVisits = Math.max(m.teeVisits, teeCount);
    if (card.rated) { m.rated++; m.bestRating = Math.max(m.bestRating, card.rated.roundRawRating); }
    if (isPersonalImprovement(card)) m.improved++;
    if (r.holes === 9) { m.nine++; m.best9 = Math.min(m.best9, r.score); }
    else { m.best18 = Math.min(m.best18, r.score); m.bestVsPar18 = Math.min(m.bestVsPar18, r.score-r.par); if (r.score === 100) m.exact100++; }
    if (r.round_type === "solo") m.solo++;
    if (r.round_type === "group") m.group++;
    for (const d of ACHIEVEMENTS) if (!earned.has(d.key) && meets(d,m)) earned.set(d.key,{roundId:r.id,date:r.played_at});
  }
  const existing = new Map(economy.badges.map(row => [row.badge,row]));
  return ACHIEVEMENTS.map(d => {
    const unlock = earned.get(d.key) ?? null;
    const receipt = d.economyIdentity ? existing.get(d.name) : undefined;
    // Existing milestone XP is displayed, not paid again. New badges are cosmetic.
    return { ...d, current: Number.isFinite(m[d.metric]) ? m[d.metric] : null,
      unlocked: unlock, xp: receipt?.xp ?? 0 } satisfies Achievement;
  });
}

export type Quest = {
  key: string; title: string; description: string; reason: string; period: "week" | "month";
  start: string; end: string; current: number; target: number; unit: string; unlocked: Earning | null;
  benchmark?: number;
};
type QuestDefinition = Omit<Quest,"current"|"unlocked"> & { eligible: (card: CardProgress) => boolean };
function before(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z"); d.setUTCDate(d.getUTCDate()-n); return d.toISOString().slice(0,10);
}
function distinctDays(cards: readonly CardProgress[]) { return new Set(cards.map(c=>c.round.played_at)).size; }

/** Freeze targets using only history strictly before each calendar period.
 * Historical changes replay targets; production would persist assignment facts.
 */
function questDefinitions(kind: "week"|"month", start: string, end: string, prior: readonly CardProgress[]): QuestDefinition[] {
  const recent = prior.filter(c=>c.round.played_at >= before(start,28));
  const days = distinctDays(recent);
  const key = (slot: string) => ENGAGEMENT_VERSION + ":" + kind + ":" + start + ":" + slot;
  const dayGoal = (slot: string, title:string, target:number, reason:string, eligible: QuestDefinition["eligible"] = ()=>true, description?:string): QuestDefinition => ({
    key:key(slot), title, description:description ?? ("Play on " + target + " distinct date" + (target===1 ? "." : "s.")),
    reason, period:kind,start,end,target,unit:"playing days",eligible
  });
  if (kind==="month") {
    return [dayGoal("rhythm","Your Monthly Rhythm",Math.min(4,Math.max(2,days+1)),
      days===0 ? "Start with two playing days this month." : days>=3 ? "A steady four-day goal based on recent play." : "Build on your "+days+" playing day"+(days===1?"":"s")+" in the prior 28 days.")];
  }
  const habit = dayGoal("habit","Find Your Fairway",days>=5?2:1,days>=5?"Your recent playing frequency supports a two-day goal.":"A manageable goal based on recent playing frequency.");
  const rated = prior.filter(c=>c.rated).slice(-3).map(c=>c.rated!.roundRawRating).sort((a,b)=>a-b);
  if (rated.length) {
    // Use median of up to 3 prior ratings, floored to a tenth; don't chase an all-time outlier.
    const median = rated.length%2 ? rated[Math.floor(rated.length/2)] : (rated[0]+rated[1])/2;
    const benchmark = Math.floor(median*10)/10;
    return [habit,{...dayGoal("skill","Match Your Benchmark",1,
      "Target uses the median of your last "+rated.length+" rated round"+(rated.length===1?"":"s")+" before this week.",
      c=>!!c.rated && c.rated.roundRawRating>=benchmark,
      "Record an 18-hole Round Rating of at least "+benchmark.toFixed(1)+"."),benchmark,unit:"qualifying dates"}];
  }
  if(prior.some(c=>c.round.holes===9)) return [habit,dayGoal("skill","Nine-Hole Focus",1,"You have a nine-hole history and no rated 18-hole rounds yet.",c=>c.round.holes===9,"Record a nine-hole round on one playing date.")];
  return [habit,dayGoal("skill","Come Back for More",2,"Build a baseline before setting a rating target.")];
}

export function buildQuests(cards: readonly CardProgress[], today:string) {
  const quests: Quest[] = [];
  const byRound = new Map<string,{questKey:string;title:string;prior:number;current:number;target:number;completed:boolean}[]>();
  for (const kind of ["week","month"] as const) {
    const groups = new Map<string,{period:ReturnType<typeof challengePeriod>;startIndex:number;cards:CardProgress[]}>();
    for (const [i,card] of cards.entries()) {
      const period=challengePeriod(card.round.played_at,kind);
      if(!groups.has(period.key)) groups.set(period.key,{period,startIndex:i,cards:[]});
      groups.get(period.key)!.cards.push(card);
    }
    const currentPeriod=challengePeriod(today,kind);
    if(!groups.has(currentPeriod.key)) groups.set(currentPeriod.key,{period:currentPeriod,startIndex:cards.length,cards:[]});
    for (const {period,startIndex,cards:within} of groups.values()) {
      const prior=cards.slice(0,startIndex);
      for (const d of questDefinitions(kind,period.start,period.end,prior)) {
        const {eligible,...definition}=d;
        const seen=new Set<string>();
        let unlocked:Earning|null=null;
        for (const card of within) {
          if(seen.size>=d.target || !eligible(card) || seen.has(card.round.played_at)) continue;
          const previous=seen.size; seen.add(card.round.played_at);
          if(seen.size===d.target) unlocked={roundId:card.round.id,date:card.round.played_at};
          const changes=byRound.get(card.round.id)??[];
          changes.push({questKey:d.key,title:d.title,prior:previous,current:seen.size,target:d.target,completed:!!unlocked});
          byRound.set(card.round.id,changes);
        }
        quests.push({...definition,current:seen.size,unlocked});
      }
    }
  }
  return {quests:quests.sort((a,b)=>b.start.localeCompare(a.start)||a.key.localeCompare(b.key)),byRound};
}

export type NoticeKind = "level" | "achievement" | "quest" | "challenge" | "season" | "record" | "training" | "campaign" | "simulator" | "momentum";
export type ProgressNotice = Earning & { key:string; kind:NoticeKind; title:string; detail:string; icon:string };
export type SeasonCollectible = Earning & {key:string; seasonKey:string; seasonName:string; name:string; icon:string; tier:number};
export function seasonTheme(start:string) {
  const quarter=Number(start.slice(5,7));
  return quarter===1?{icon:"❄️",style:"border-sky-200 bg-sky-50 text-sky-900"}:
    quarter===4?{icon:"🌷",style:"border-rose-200 bg-rose-50 text-rose-900"}:
    quarter===7?{icon:"☀️",style:"border-amber-200 bg-amber-50 text-amber-900"}:
    {icon:"🍁",style:"border-orange-200 bg-orange-50 text-orange-900"};
}

export function buildEngagement(cards: readonly CardProgress[], economy:RewardEconomy, today:string) {
  const achievements=buildAchievements(cards,economy);
  const {quests,byRound:questChanges}=buildQuests(cards,today);
  const activeQuests=quests.filter(q=>q.start<=today && q.end>=today);
  const notices:ProgressNotice[]=[];
  const collectibles:SeasonCollectible[]=[];
  for(const a of achievements) if(a.unlocked) notices.push({...a.unlocked,key:"achievement:"+a.key,kind:"achievement",title:a.name+" unlocked",detail:a.description,icon:a.icon});
  for(const q of quests) if(q.unlocked) notices.push({...q.unlocked,key:"quest:"+q.key,kind:"quest",title:q.title+" completed",detail:"Personal quest stamp · "+q.start+" – "+q.end,icon:"🎯"});
  for(const card of cards) {
    const reward=economy.byRound.get(card.round.id)!;
    const event={roundId:card.round.id,date:card.round.played_at};
    for(let level=reward.beforeLevel.level+1;level<=reward.afterLevel.level;level++) {
      notices.push({...event,key:"level:"+level,kind:"level",title:"Level "+level+" reached",detail:"Lifetime Career Mode progression",icon:"⭐"});
    }
    for(const a of reward.awards) if(["weekly","monthly","seasonal"].includes(a.category)) {
      notices.push({...event,key:"challenge:"+a.key,kind:"challenge",title:a.title+" completed",detail:"+"+a.xp+" preview XP · "+a.category+" challenge",icon:"✅"});
    }
    for(const tier of reward.newTiers) {
      const key=reward.season.key+":tier:"+tier.tier;
      collectibles.push({...event,key,seasonKey:reward.season.key,seasonName:reward.season.name,name:tier.name,icon:tier.icon,tier:tier.tier});
      notices.push({...event,key:"season:"+key,kind:"season",title:tier.name+" unlocked",detail:reward.season.name+" · Tier "+tier.tier,icon:tier.icon});
    }
    if(isPersonalImprovement(card)) notices.push({...event,key:"record:"+event.roundId,kind:"record",title:"New personal best",detail:"Improved a lifetime gross score or Round Rating.",icon:"🏆"});
  }
  const positions=new Map(cards.map((c,i)=>[c.round.id,i]));
  notices.sort((a,b)=>(positions.get(b.roundId)!-positions.get(a.roundId)!)||a.key.localeCompare(b.key));
  collectibles.sort((a,b)=>b.seasonKey.localeCompare(a.seasonKey)||b.tier-a.tier);
  const week=buildChallenges(cards,today,"week");
  const month=buildChallenges(cards,today,"month");
  const completedAchievements=achievements.filter(a=>a.unlocked).length;
  const visibleAchievements=achievements.filter(a=>!a.secret||a.unlocked);
  // Prioritize a close, actionable current goal; no nagging or mandatory streak.
  const nextAchievement=cards.length===0?visibleAchievements.find(a=>a.key==="rounds-1")??null:visibleAchievements.filter(a=>!a.unlocked&&!lowerMetrics.has(a.metric)&&a.metric!=="bestRating")
    .sort((a,b)=>(a.target-(a.current??0))-(b.target-(b.current??0))||a.target-b.target||a.key.localeCompare(b.key))[0]??null;
  const nextChallenge=[...week.goals.map(g=>({...g,period:"Weekly"})),...month.goals.map(g=>({...g,period:"Monthly"}))]
    .filter(g=>g.current<g.target)
    .sort((a,b)=>(b.current/b.target-a.current/a.target)||(a.target-a.current)-(b.target-b.current)||Number(b.period==="Weekly")-Number(a.period==="Weekly")||a.key.localeCompare(b.key))[0]??null;
  return {achievements,visibleAchievements,completedAchievements,quests,activeQuests,questChanges,notices,collectibles,week,month,nextChallenge,nextAchievement,
    nextTier:SEASON_TIERS.find(t=>t.xp>economy.currentSeason.xp)??null,
    nextChallengeXP:nextChallenge?challengeAwardXP(nextChallenge.key):0};
}
export type Engagement = ReturnType<typeof buildEngagement>;

/** New unread items only from new effective identities credited to the submitted card. */
export function unreadAfterRound(previous: readonly ProgressNotice[], next: readonly ProgressNotice[], roundId:string, unread:ReadonlySet<string>) {
  const old=new Set(previous.map(n=>n.key));
  const nextKeys=new Set(next.map(n=>n.key));
  const result=new Set([...unread].filter(k=>nextKeys.has(k)));
  for(const n of next) if(n.roundId===roundId && !old.has(n.key)) result.add(n.key);
  return result;
}
