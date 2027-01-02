"use client";

import RatingGuide from "./RatingGuide";
import { RATING_NOTICE, RATING_SHORT } from "@/lib/rating-research/rating-notice";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  buildCareerSnapshot, exclusionLabels, targetGrossScore, isDateOnly,
  type PreviewRound, type RatedHistoryRound,
} from "@/lib/career-preview/snapshot";
import {
  CAREER_RATING_ESTABLISHED_ROUNDS, CAREER_RATING_WINDOW, estimateRoundRating,
} from "@/lib/rating-research/careerRating";

import { sampleCourses } from "@/lib/career-preview/sample";
import { combinedCareer } from "@/lib/career-staging/legacy";
import { CareerPioneer } from "./CareerPioneer";
import { buildProgression, resultForRound } from "@/lib/career-preview/progression";
import { CareerChallenges, CareerRecords } from "./CareerProgression";
import TeeFeedback from "./TeeFeedback";
import RoundResult from "./RoundResult";
import { buildRewardEconomy, levelForXP, ROUND_MILESTONES } from "@/lib/career-preview/economy";
import { CareerLevelPanel, SeasonCampaign, RewardCollection } from "./CareerRewards";
import { buildEngagement, unreadAfterRound } from "@/lib/career-preview/engagement";
import { CareerHome, PersonalQuests, AchievementGallery, SeasonalCollection, ProgressInbox } from "./CareerHome";

import { buildCareerIdentity, buildDemoFeed, buildSampleFriends, shareCardFor } from "@/lib/career-preview/social";
import StagingRoundForm from "./StagingRoundForm";
import CatalogContributions, { ContributionBadges } from "./CatalogContributions";
import { saveStagingPreferences } from "./staging-actions";
import type { StagingUI } from "@/lib/career-staging/types";
import { CareerProfile, CareerCommunity } from "./CareerSocial";
import CareerShell from "./CareerShell";
import { CareerSeasonPass, SeasonTrophyCabinet } from "./CareerSeasonPass";
import { TrainingOverview, TrainingHub, TrainingGoals, TrainingTrophies } from "./TrainingHub";
import { RoadToSpringOverview, RoadToSpringHub, RoadToSpringTrophies } from "./RoadToSpring";
import { SimulatorCompetitionHub } from "./SimulatorCompetitionHub";
import { SimulatorRoundForm, SimulatorRecords } from "./SimulatorRounds";
import { CareerCoachOverview, CareerCoachQuests, CareerCoachAnalytics } from "./CareerCoach";
import { CareerMembershipCard, CareerProChallenges, CareerProCollection, CareerProAnalytics, CareerPlanHub } from "./CareerMembership";
import CareerSetupPanel, { NextCareerObjective } from "./CareerSetupPanel";
import { careerStarter, type CareerSetup } from "@/lib/career-preview/onboarding";
import CareerMomentum from "./CareerMomentum";
import CareerActivityChoices from "./CareerActivityChoices";
import {careerAnchor,careerDestination} from "@/lib/career-preview/navigation";

function subscribeHash(callback:()=>void){window.addEventListener("hashchange",callback);return ()=>window.removeEventListener("hashchange",callback);}
const hashSnapshot=()=>window.location.hash;
const serverHash=()=>"";

export type CareerProgress = {
  name: string;
  xp: number | null;
  level: number | null;
  levelTitle: string | null;
  nextXP: number | null;
  levelStartXP: number | null;
};

const ratingText = (value: number | null) => value === null ? "—" : value.toFixed(1);
const scoreText = (value: number | null) => value === null ? "—" : String(value);
const signText = (value: number) => (value > 0 ? "+" : "") + value.toFixed(1);
function shortDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value + "T00:00:00Z"));
}
const fieldClass = "mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-200";
const primaryClass = "rounded-lg bg-emerald-800 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryClass = "rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 hover:border-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-700";

function RatingTrend({ history }: { history: RatedHistoryRound[] }) {
  const items = history.slice(-6);
  if (items.length < 2) return <div className="mt-5 rounded-xl bg-slate-50 p-6 text-sm leading-6 text-slate-600">
    {items.length === 1 ? "Record another eligible 18-hole round to start your rating trend." : "Your first eligible 18-hole round establishes a provisional Career Rating."}
  </div>;
  const values = items.map(item => item.careerRating);
  // Explicit, labelled truncated scale makes small rating changes readable.
  const min = Math.floor((Math.min(...values) - 1) / 5) * 5;
  const max = Math.max(min + 5, Math.ceil((Math.max(...values) + 1) / 5) * 5);
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Career Rating after each round</span>
        <span>Scale {min}–{max}</span>
      </div>
      <div className="mt-3 flex gap-2 sm:gap-4" role="img" aria-label={items.map(item => shortDate(item.played_at) + ": " + ratingText(item.careerRating)).join("; ")}>
        {items.map((item, index) => (
          <div key={item.id} className="flex min-w-0 flex-1 flex-col items-center">
            <div className="relative flex h-32 w-full items-end justify-center border-b border-slate-200 bg-slate-50 sm:h-40" aria-hidden="true">
              <div className={`relative w-3/4 max-w-12 rounded-t-lg ${index === items.length - 1 ? "bg-emerald-800" : "bg-emerald-300"}`}
                style={{ height: ((item.careerRating - min) / (max - min) * 100) + "%" }}>
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-bold text-slate-800 sm:text-xs">{ratingText(item.careerRating)}</span>
              </div>
            </div>
            <span className="mt-2 text-center text-[10px] text-slate-600 sm:text-xs" aria-hidden="true">{shortDate(item.played_at)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CareerExperience({ mode, today, initialRounds, progress, staging }: {
  mode: "sample" | "history" | "staging";
  today: string;
  initialRounds: PreviewRound[];
  progress: CareerProgress;
  staging?: StagingUI;
}) {
  const hash=useSyncExternalStore(subscribeHash,hashSnapshot,serverHash);
  const requestedDestination=careerDestination(hash);
  const destination=(requestedDestination==="catalog"||requestedDestination==="simulator"||requestedDestination==="training"||requestedDestination==="membership"||requestedDestination==="season"&&hash!=="#season-campaign")&&!staging?"overview":requestedDestination;
  const [rounds, setRounds] = useState(initialRounds);
  const [sampleSetup,setSampleSetup]=useState<CareerSetup|null>(null);
  const setup=staging?.setup??sampleSetup;
  const playerName=setup?.display_name??progress.name;
  const showSetup=mode==="staging"||(mode==="sample"&&initialRounds.length===0);
  const [holes, setHoles] = useState(18);
  const [score, setScore] = useState("80");
  const [courseRating, setCourseRating] = useState("72.0");
  const [slope, setSlope] = useState("130");
  const [par, setPar] = useState("72");
  const [targetRating, setTargetRating] = useState("95");
  const [notice, setNotice] = useState("");
  const [simulationIndex, setSimulationIndex] = useState(0);
  const [sampleCourse, setSampleCourse] = useState("sample-custom");
  const [playedDate, setPlayedDate] = useState(today);
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(12);
  const [selection, setSelection] = useState<{ id: string; fresh: boolean } | null>(staging?.resultId?{id:staging.resultId,fresh:true}:null);
  const returnDestination = useRef<string | null>(null);
  const [unreadIDs, setUnreadIDs] = useState<Set<string>>(() => new Set());
  const [featuredIDs, setFeaturedIDs] = useState<string[]>(staging?.preferences.featured_keys??[]);
  const [readIDs,setReadIDs]=useState<string[]>(staging?.preferences.read_notice_keys??[]);
  const [prefsError,setPrefsError]=useState("");
  const prefsBusy=useRef(false);
  const [surface, setSurface] = useState<"home"|"profile"|"community">("home");
  const [profileId, setProfileId] = useState<string|null>(null);
  const [published, setPublished] = useState<string[]>([]);
  const [givenProps, setGivenProps] = useState<Set<string>>(()=>new Set());
  const legacy=staging?.legacy??null;
  const freshCareer = useMemo(() => buildCareerSnapshot(rounds, today), [rounds, today]);
  const career = useMemo(() => combinedCareer(rounds,legacy,today), [rounds,legacy,today]);
  const activityCounts={outdoor:career.totalRounds,simulator:staging?.simulator.count??0,training:staging?.training.count??0};
  const starter=careerStarter(setup,activityCounts,mode==="staging"?"staging":"sample");
  const fullHome=!showSetup||starter.hasActivity;
  const progression = useMemo(() => buildProgression(career), [career]);
  const freshProgression=useMemo(()=>buildProgression(freshCareer),[freshCareer]);
  const economy = useMemo(() => buildRewardEconomy(freshProgression.cards, today), [freshProgression, today]);
  const catalogXP=staging?.catalog.rewards.xp??0;
  const trainingXP=staging?.training.xp??0;
  const simulatorXP=staging?.simulatorProgression.xp??0;
  const supplementalXP=catalogXP+trainingXP+simulatorXP+(legacy?.openingXP??0);
  const lifetimeEconomy=useMemo(()=>supplementalXP?{...economy,xp:economy.xp+supplementalXP,level:levelForXP(economy.xp+supplementalXP)}:economy,[economy,supplementalXP]);
  const verifiedSummary=staging?{...staging.rewardSummary,xp:staging.rewardSummary.xp+supplementalXP,
    xpReceipts:staging.rewardSummary.xpReceipts+staging.catalog.rewards.awards.length+staging.training.daily.length,
    achievements:staging.rewardSummary.achievements+staging.catalog.rewards.badges.length}:undefined;
  const engagement = useMemo(() => buildEngagement(freshProgression.cards, economy, today), [freshProgression, economy, today]);
  const trainingNotices=staging?.training.notices;
  const campaignNotices=staging?.roadToSpring.notices;
  const simulatorNotices=staging?.simulatorProgression.notices;
  const momentumNotices=staging?.momentum.notices;
  const visibleNotices=useMemo(()=>[...engagement.notices.map(n=>supplementalXP&&n.kind==="level"?{...n,title:n.title.replace(/Level (\d+) reached/,"Playing XP threshold $1 reached"),detail:"Playing XP threshold; your lifetime level includes other earned XP."}:n),...(trainingNotices??[]),...(campaignNotices??[]),...(simulatorNotices??[]),...(momentumNotices??[])].sort((a,b)=>b.date.localeCompare(a.date)||Number(b.kind==="momentum")-Number(a.kind==="momentum")),[engagement.notices,supplementalXP,trainingNotices,campaignNotices,simulatorNotices,momentumNotices]);
  const unread = new Set(mode==="staging"?visibleNotices.filter(n=>!readIDs.includes(n.key)).map(n=>n.key):[...unreadIDs].filter(key => engagement.notices.some(n => n.key === key)));
  const featured = featuredIDs.filter(key => engagement.collectibles.some(c => c.key === key));
  const identity = useMemo(()=>buildCareerIdentity(career,lifetimeEconomy,engagement,featuredIDs),[career,lifetimeEconomy,engagement,featuredIDs]);
  const friends = useMemo(()=>mode==="sample"?buildSampleFriends(today):[],[mode,today]);
  const posts = useMemo(()=>buildDemoFeed(mode,playerName,published,progression.cards,career,friends),[mode,playerName,published,progression,career,friends]);
  const viewedFriend = friends.find(f=>f.id===profileId);
  function removePost(id:string) {
    setPublished(ids=>ids.filter(item=>item!==id));
    setGivenProps(current=>new Set([...current].filter(key=>key!=="own:"+id)));
  }
  function togglePublished(id:string) {
    if(mode!=="sample" || !progression.cards.some(c=>c.round.id===id)) return;
    if(published.includes(id)) removePost(id);
    else setPublished(ids=>ids.includes(id)?ids:[...ids,id]);
  }
  function toggleProps(key:string) {
    if(mode!=="sample" || !posts.some(post=>post.key===key)) return;
    setGivenProps(current=>{
      const next=new Set(current);
      if(next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }
  function clearSavedResultLocation() {
    if(mode!=="staging")return;
    const url=new URL(window.location.href);
    if(url.searchParams.has("result")){url.searchParams.delete("result");window.history.replaceState(null,"",url.pathname+url.search+url.hash);}
  }
  function viewProfile(id:string|null) {
    if(id!==null && (mode!=="sample" || !friends.some(f=>f.id===id))) return;
    clearSavedResultLocation();
    setProfileId(id);
    setSelection(null);
    setSurface("profile");
  }
  function viewCommunity() {
    if(mode!=="sample") return;
    setSelection(null);
    setSurface("community");
  }
  async function toggleFeatured(key: string) {
    if(mode==="staging"){
      if(prefsBusy.current||!engagement.collectibles.some(c=>c.key===key))return;
      const next=featured.includes(key)?featured.filter(id=>id!==key):featured.length<3?[...featured,key]:featured;
      prefsBusy.current=true;setPrefsError("");
      try{if(await saveStagingPreferences("featured_keys",next))setFeaturedIDs(next);else setPrefsError("Could not save showcase choices.");}
      catch{setPrefsError("Could not save showcase choices.");}finally{prefsBusy.current=false;}
      return;
    }
    if (!engagement.collectibles.some(c => c.key === key)) return;
    setFeaturedIDs(current => {
      const valid = current.filter(id => engagement.collectibles.some(c => c.key === id));
      return valid.includes(key) ? valid.filter(id => id !== key) : valid.length < 3 ? [...valid,key] : valid;
    });
  }
  async function markRead(key: string) {
    if(mode==="staging"){
      if(prefsBusy.current)return;
      const next=[...new Set([...readIDs.filter(id=>visibleNotices.some(n=>n.key===id)),key])].slice(-500);
      prefsBusy.current=true;setPrefsError("");
      try{if(await saveStagingPreferences("read_notice_keys",next))setReadIDs(next);else setPrefsError("Could not save notification status.");}
      catch{setPrefsError("Could not save notification status.");}finally{prefsBusy.current=false;}
      return;
    }
    setUnreadIDs(current => new Set([...current].filter(id => id !== key)));
  }
  async function markAllRead(){
    if(mode!=="staging"){setUnreadIDs(new Set());return;}
    if(prefsBusy.current)return;
    const next=visibleNotices.map(n=>n.key).slice(0,500);
    prefsBusy.current=true;setPrefsError("");
    try{if(await saveStagingPreferences("read_notice_keys",next))setReadIDs(next);else setPrefsError("Could not save notification status.");}
    catch{setPrefsError("Could not save notification status.");}finally{prefsBusy.current=false;}
  }
  const selectedResult = selection ? resultForRound(progression, selection.id) : null;
  const selectedRewards = selection ? economy.byRound.get(selection.id) : null;

  useEffect(()=>{
    if(selection||surface!=="home")return;
    const anchor=returnDestination.current??careerAnchor(hash);
    returnDestination.current=null;
    if(!anchor)return;
    const frame=requestAnimationFrame(()=>{
      const element=document.getElementById(anchor);
      if(element){element.scrollIntoView({block:"start",behavior:"instant"});if(anchor==="career-heading"||anchor==="round-lab")element.focus({preventScroll:true});}
    });
    return ()=>cancelAnimationFrame(frame);
  },[hash,selection,surface]);

  function openResult(id: string) {
    setSelection({ id, fresh: false });
  }
  function showHome(){
    clearSavedResultLocation();
    setSurface("home");
    setSelection(null);
  }
  function returnToCareer(target: string) {
    returnDestination.current=target;
    window.location.hash=target;
    showHome();
  }

  const grossScore = score.trim() ? Number(score) : NaN;
  const course = courseRating.trim() ? Number(courseRating) : NaN;
  const slopeRating = slope.trim() ? Number(slope) : NaN;
  const parNumber = par.trim() ? Number(par) : NaN;
  const estimate = estimateRoundRating({ holes, grossScore, courseRating: course, slopeRating });
  const validCard = (mode !== "sample" || (isDateOnly(playedDate) && playedDate <= today)) && Number.isInteger(grossScore) && grossScore >= holes && grossScore <= holes * 20 &&
    Number.isInteger(parNumber) && parNumber >= (holes === 9 ? 27 : 60) && parNumber <= (holes === 9 ? 45 : 80) &&
    Number.isFinite(course) && course >= (holes === 9 ? 20 : 45) && course <= (holes === 9 ? 45 : 85) &&
    Number.isInteger(slopeRating) && slopeRating >= 55 && slopeRating <= 155;
  const target = holes === 18 && targetRating.trim()
    ? targetGrossScore(Number(targetRating), course, slopeRating) : null;
  const coursePreset = sampleCourses.find(item => item.course_id === sampleCourse);
  const candidateRow: PreviewRound = {
    // Descending simulation IDs preserve the research model's ascending ID tie-break.
    id: "000-simulation-" + String(999_999 - simulationIndex).padStart(7, "0"),
    course_id: sampleCourse, course_name: coursePreset?.course_name ?? "Custom tee (simulation)",
    tee_box: coursePreset?.tee_box ?? "Practice tee", holes, score: grossScore,
    course_rating: course, slope_rating: slopeRating, par: parNumber,
    played_at: playedDate, round_type: "solo", event_id: null, is_flagged: false,
  };
  const candidate = mode === "sample" && validCard ? buildCareerSnapshot([...rounds, candidateRow], today) : null;
  const duplicate = !!candidate?.excluded.some(item => item.id === candidateRow.id);
  const projectedRaw = validCard && estimate.status === "rated"
    ? (career.history.slice(-(CAREER_RATING_WINDOW - 1)).reduce((sum, round) => sum + round.roundRawRating, 0) + estimate.rawRating) /
      (Math.min(CAREER_RATING_WINDOW - 1, career.history.length) + 1)
    : null;
  const projected = mode === "sample"
    ? candidate && !duplicate ? candidate.careerRating : null
    : projectedRaw === null ? null : Number(projectedRaw.toFixed(1));

  function choosePreset(value: string, length: number) {
    const preset = sampleCourses.find(item => item.course_id === value);
    setScore(length === 18 ? "80" : "41");
    // Nine-hole inputs are explicitly fictional defaults, never half an actual rating.
    setCourseRating(length === 18 ? String(preset?.course_rating ?? "72.0") : "35.5");
    setSlope(length === 18 ? String(preset?.slope_rating ?? 130) : "119");
    setPar(length === 18 ? String(preset?.par ?? 72) : "36");
    setNotice("");
  }

  function selectHoles(value: number) {
    setHoles(value);
    choosePreset(sampleCourse, value);
  }

  function addSampleRound() {
    if (mode !== "sample" || !validCard || !candidate) return;
    if (duplicate) {
      setNotice("A matching simulated card already exists for that date. Change the score or tee details to try another scenario.");
      return;
    }
    const nextCards = buildProgression(candidate).cards;
    const nextEngagement = buildEngagement(nextCards, buildRewardEconomy(nextCards,today),today);
    setUnreadIDs(current => unreadAfterRound(engagement.notices,nextEngagement.notices,candidateRow.id,current));
    setFeaturedIDs(current => current.filter(key=>nextEngagement.collectibles.some(c=>c.key===key)));
    const validIds = new Set(nextCards.map(c=>c.round.id));
    setPublished(current=>current.filter(id=>validIds.has(id)));
    setGivenProps(current=>new Set([...current].filter(key=>!key.startsWith("own:")||validIds.has(key.slice(4)))));
    setSimulationIndex(index => index + 1);
    setRounds([...rounds, candidateRow]);
    setNotice("");
    setSelection({ id: candidateRow.id, fresh: true });
  }

  const isNewBest = career.latest !== null && career.history.length > 1 &&
    career.history.slice(0, -1).every(round => round.roundRawRating < career.latest!.roundRawRating);
  const exclusionCounts = Object.entries(career.excluded.reduce<Record<string, number>>((counts, row) => {
    counts[row.reason] = (counts[row.reason] || 0) + 1;
    return counts;
  }, {}));

  function shell(body:React.ReactNode,active:"home"|"profile"|"community"|"result"="home"){
    return <CareerShell mode={mode} plan={staging?.membership.plan} name={playerName} level={lifetimeEconomy.level.level} xp={lifetimeEconomy.xp} unread={unread.size} destination={destination} surface={active} goHome={showHome} onProfile={()=>viewProfile(null)} onCommunity={viewCommunity}>{body}</CareerShell>;
  }
  if(selection&&legacy?.rounds.some(r=>r.id===selection.id)){const r=legacy.rounds.find(r=>r.id===selection.id)!;const rated=career.history.find(x=>x.id===selection.id);return shell(<section className="rg-stat-card"><p className="rg-kicker">Archived scorecard · Career Pioneer</p><h2 className="text-2xl font-extrabold">{r.course_name||"Historical round"}</h2><p className="mt-3">{r.score??"—"} strokes · {r.holes??"—"} holes · {r.played_at}</p><p className="mt-3 font-semibold">{rated?"Round Rating: "+rated.roundRating.toFixed(1):"No 18-hole Career Rating"}</p><p className="mt-3 rg-muted">Historical XP is included in your opening balance. This archived scorecard does not earn new rewards.</p><button className="rg-outline-button mt-4" type="button" onClick={()=>returnToCareer("personal-records")}>Back to records</button></section>,"result");}
  if (selectedResult && selectedRewards && selection) return shell(<><RoundResult result={selectedResult} fresh={selection.fresh}
    mode={mode} rewards={selectedRewards} roadToSpring={staging?.roadToSpring} onSeason={()=>returnToCareer("road-to-spring")} catalogXP={catalogXP} trainingXP={trainingXP} simulatorXP={simulatorXP} legacyOpeningXP={legacy?.openingXP??0} currentLifetimeXP={lifetimeEconomy.xp}
    notices={visibleNotices.filter(n=>n.roundId===selection.id)}
    proCrests={staging?.membership.collection.filter(crest=>crest.roundId===selection.id)}
    seasonRewards={staging?.seasonPass.earned.filter(r=>r.sourceMode==="outdoor"&&r.sourceId===selection.id)}
    questChanges={engagement.questChanges.get(selection.id)??[]}
    shareCard={shareCardFor(mode,playerName,selectedResult,career)}
    published={published.includes(selection.id)}
    onPublish={()=>togglePublished(selection.id)} onCommunity={viewCommunity}
    nextObjective={showSetup&&selection.fresh?<NextCareerObjective career={career} focus={setup?.focus??"improve"} today={today} mode={mode==="staging"?"staging":"sample"} onPlay={()=>returnToCareer(mode==="staging"?"staging-submit":"round-lab")} onChallenges={()=>returnToCareer("personal-quests")}/>:undefined}
    onBack={() => surface==="home"?returnToCareer("career-heading"):setSelection(null)}
    onNext={() => returnToCareer(mode==="staging"?"staging-submit":"round-lab")} />{staging&&<TeeFeedback key={selection.id} catalog={staging.catalog} tee={staging.catalog.teeDetails[staging.catalog.played[selection.id]]}/>}</>,"result");

  if(surface==="profile") return shell(<CareerProfile key={viewedFriend?.id??"self"}
    name={viewedFriend?.name??playerName} profile={viewedFriend?.profile??identity}
    own={!viewedFriend} seasonalTitle={staging?.seasonPass.equipped??null} onSeasonTitle={staging?()=>returnToCareer("season-trophy-cabinet"):undefined} mode={mode} friend={viewedFriend}
    onHome={()=>returnToCareer("career-heading")} onCommunity={viewCommunity}
    onShowcase={()=>returnToCareer("season-collection")} openResult={openResult}/>,"profile");
  if(surface==="community"&&mode==="sample") return shell(<CareerCommunity
    profile={identity} friends={friends} posts={posts} props={givenProps}
    onProps={toggleProps} onRemove={removePost} onHome={()=>returnToCareer("career-heading")}
    onProfile={viewProfile} openResult={openResult}/>,"community");

  return shell(<main id="career-main" tabIndex={-1} className="rg-main">
    <div className="rg-page-header">
      <div>
        <p className="rg-kicker">{mode==="sample"?"Fictional preview":mode==="staging"?"Career Mode":"Read-only history"}</p>
        <h1 id="career-heading" tabIndex={-1} className="rg-page-title">{destination==="overview"?"Your career":destination==="play"?"Play":destination==="challenges"?"Challenges":destination==="collection"?"Collection":destination==="records"?"Personal records":destination==="simulator"?"Simulator Club":destination==="training"?"Training Center":destination==="season"?"Season":destination==="membership"?"Membership":destination==="catalog"?"Course catalog":"Progress inbox"}</h1>
        {destination==="overview"&&<p className="rg-muted mt-1">{showSetup&&!setup?"Start with a player identity, then record one activity. Your career begins there.":showSetup&&!starter.hasActivity?`Choose your first activity, ${playerName}.`:`Welcome back, ${playerName}.`}</p>}
      </div>
      <div className="rg-header-actions">
        {destination!=="overview"&&<a href="#career-heading" className="rg-outline-button">← Overview</a>}
        {destination==="overview"&&staging&&<a href="/career/leaderboard" className="rg-primary-button">XP Leaderboard ↗</a>}
        {destination==="overview"&&<a href={staging?"#road-to-spring":"#season-campaign"} className="rg-outline-button">{staging?"Road to Spring":economy.currentSeason.name+" Pass"} ↗</a>}
      </div>
    </div>
    {prefsError&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{prefsError}</p>}
    <div className="rg-view" hidden={destination!=="overview"}>
      {showSetup&&starter.stage==="identity"&&!starter.hasActivity&&<section className="rg-starter-intro" aria-label="Your first career milestone"><div><p className="rg-kicker">Get started</p><h2>Make your first golf day count.</h2><p>{staging?"Start free: log an eligible 18-hole outdoor round for a provisional rating, a simulator round for indoor XP, or a training session to build your practice history.":"Try a fictional scorecard to see how round ratings and XP work."}</p></div><div className="rg-starter-intro-level"><strong>Level {lifetimeEconomy.level.level}</strong><span>{lifetimeEconomy.xp.toLocaleString("en-US")} XP · ready to begin</span></div></section>}
      {showSetup&&starter.stage!=="active"&&<CareerSetupPanel key={mode==="staging"?(setup?.display_name??"new")+":"+(setup?.focus??""):"local-setup"} setup={setup} career={career} counts={activityCounts} name={playerName} mode={mode==="staging"?"staging":"sample"} onSampleSave={setSampleSetup}/>}
        {legacy&&<CareerPioneer legacy={legacy} today={staging?.founderToday??today} founderGrant={staging?.founderGrant}/>}
        {!fullHome&&<>{staging&&setup&&<CareerMomentum progress={staging.momentum}/>}<section className="rg-starter-rewards" aria-label="What you can unlock"><h2>Start building your legacy</h2><div className="rg-starter-reward-grid"><article className="rg-stat-card"><span className="rg-kicker">Your ability</span><strong>Career Rating</strong><p>Earn your first provisional outdoor rating with an eligible 18-hole scorecard.</p></article><article className="rg-stat-card"><span className="rg-kicker">Your progression</span><strong>Level {lifetimeEconomy.level.level}</strong><p>{lifetimeEconomy.xp.toLocaleString("en-US")} XP earned. Unlock rewards from eligible activities.</p></article><article className="rg-stat-card"><span className="rg-kicker">Your milestones</span><strong>Collections</strong><p>Complete challenges, earn achievements and collect seasonal trophies.</p></article></div></section>{staging&&<RoadToSpringOverview progress={staging.roadToSpring}/>}</>}
        {fullHome&&<>
        <section className="rg-hero-grid" aria-label="Career overview">
          <div className="rg-rating-hero">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="rg-hero-label">Career Rating</h2>
              <span className="rounded-full border border-emerald-400/40 bg-white/10 px-3 py-1 text-xs font-semibold">
                {career.status === "established" ? "Established estimate" : career.status === "provisional" ? "Provisional estimate" : "Not rated yet"}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <p className="rg-rating-number">{ratingText(career.careerRating)}</p>
              {career.lastChange !== null && <span className="text-lg font-bold text-emerald-100">{signText(career.lastChange)} <span className="text-xs font-normal text-emerald-100">last round</span></span>}
            </div>
            <p className="mt-3 max-w-md text-sm leading-6 rg-hero-muted">
              {career.status === "unrated" ? "Start with one eligible 18-hole individual round." :
                career.status === "provisional" ? `${CAREER_RATING_ESTABLISHED_ROUNDS - career.ratedRounds} more rated rounds to reach an established estimate.` :
                  `Average of your latest ${career.countingRounds} eligible 18-hole rounds. Higher is better.`}
            </p>
            <p className="mt-2 text-sm leading-5 text-emerald-100">{RATING_SHORT}</p>
            <RatingGuide/>
            <div className="rg-hero-stats">
              <div><p className="text-xs text-emerald-100">Latest Round Rating</p><p className="mt-1 text-3xl font-bold">{ratingText(career.latest?.roundRating ?? null)}</p></div>
              <div><p className="text-xs text-emerald-100">Best Round Rating</p><p className="mt-1 text-3xl font-bold">{ratingText(career.bestRating)}</p></div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2"><a href={mode==="staging"?"#staging-submit":"#round-lab"} className="rg-primary-button">{mode==="staging"?"Submit round":mode==="sample"?"Play a simulated round":"Open rating lab"} <span aria-hidden="true">↗</span></a>{progression.cards.length>0&&<button type="button" onClick={()=>openResult(progression.cards.at(-1)!.round.id)} className="rg-hero-secondary">Latest result</button>}</div>
          </div>
          <CareerLevelPanel economy={lifetimeEconomy} savedXP={progress.xp} savedLevel={progress.level} mode={mode} rewardSummary={verifiedSummary} catalogXP={catalogXP} trainingXP={trainingXP} simulatorXP={simulatorXP} legacyXP={legacy?.legacyXP??0} pioneerXP={legacy?.pioneerXP??0} />
        </section>

        {(!showSetup||starter.stage==="active")&&<CareerActivityChoices mode={mode} counts={activityCounts}/>}
        {staging&&(setup||starter.hasActivity)&&<CareerMomentum progress={staging.momentum}/>}
        {staging&&<RoadToSpringOverview progress={staging.roadToSpring}/>}
        <section className="rg-stat-grid" aria-label="Career statistics">
          {[
            { label: "Outdoor rounds", value: career.totalRounds, detail: `${career.ratedRounds} rated · ${career.nineHoleRounds} nine-hole` },
            { label: "Courses played", value: career.coursesPlayed, detail: "In eligible history" },
            { label: "Best 18-hole score", value: scoreText(career.best18), detail: "Gross strokes" },
            { label: "Best 9-hole score", value: scoreText(career.best9), detail: "Tracked separately" },
          ].map(item => <div key={item.label} className="rg-stat-card">
            <p className="text-sm font-semibold text-slate-600">{item.label}</p>
            <p className="rg-stat-value">{item.value}</p>
            <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
          </div>)}
        </section>

        {showSetup&&starter.stage==="active"&&career.totalRounds>0&&<NextCareerObjective career={career} focus={setup?.focus??"improve"} today={today} mode={mode==="staging"?"staging":"sample"}/>}
        {staging&&<div className="rg-overview-pair"><TrainingOverview training={staging.training}/><section className="rg-stat-card rg-simulator-overview"><div><p className="rg-kicker">Year-round golf</p><h2 className="mt-1 text-2xl font-extrabold">Simulator Club</h2><p className="mt-2 text-sm rg-muted">Earn dedicated Simulator XP, advance levels, and explore reviewed competitions.</p></div><div className="rg-simulator-count"><strong>{staging.simulator.count}</strong><span>Simulator rounds</span></div><div className="flex flex-wrap gap-2"><a href="#simulator-competition" className="rg-primary-button">Explore simulator golf ↗</a>{staging.competition.clubUrl&&<a href={staging.competition.clubUrl} target="_blank" rel="noopener noreferrer" className="rg-outline-button">Pureplay club ↗</a>}</div></section></div>}
        <CareerHome notices={visibleNotices} engagement={engagement} economy={economy} unread={unread} featured={featured} mode={mode} openResult={openResult} markRead={markRead} />
        <div className="rg-overview-bottom"><div className="rg-stat-card"><p className="rg-kicker">Career records</p><h2 className="mt-2 text-xl font-extrabold">Track your best performances</h2><p className="mt-2 text-sm rg-muted">Scores, rating milestones and tee records across your career.</p><a href="#personal-records" className="rg-text-link">View records ↗</a></div><div className="rg-stat-card"><p className="rg-kicker">Rating progression</p><RatingTrend history={career.history}/><a href="#rating-progression" className="rg-text-link">Explore rating history ↗</a></div></div>
        {staging&&<div className="rg-overview-pair"><CareerCoachOverview membership={staging.membership}/><CareerMembershipCard access={staging} membership={staging.membership} billingEnabled={staging.billingEnabled}/></div>}
        {showSetup&&starter.stage==="active"&&<CareerSetupPanel key={mode==="staging"?(setup?.display_name??"new")+":"+(setup?.focus??""):"local-setup"} setup={setup} career={career} counts={activityCounts} name={playerName} mode={mode==="staging"?"staging":"sample"} onSampleSave={setSampleSetup}/>}
        </>}
    </div>
    {staging&&<div className="rg-view" hidden={destination!=="membership"}><CareerPlanHub access={staging} membership={staging.membership} started={starter.hasActivity} billingEnabled={staging.billingEnabled} billingNotice={staging.billingNotice}/></div>}
    <div className="rg-view" hidden={destination!=="play"}>
      {mode==="staging"&&staging&&<><div className="rg-stat-card flex flex-wrap gap-2"><a className="rg-primary-button" href="#staging-submit">Outdoor round</a><a className="rg-outline-button" href="#simulator-submit">Simulator round</a><a className="rg-outline-button" href="#training-log">Training session</a></div><StagingRoundForm catalog={staging.catalog} courses={staging.catalog.courses} tees={staging.tees} today={today} requestId={staging.requestId} error={staging.error} firstRound={career.totalRounds===0}/><SimulatorRoundForm today={today} requestId={staging.simulatorRequestId}/></>}
        <section id="round-lab" tabIndex={-1} className="mt-6 scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">Round rating lab</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Enter the rating, slope and par for the tees and hole count you actually plan to play. See a hypothetical round rating and its impact on your Career Rating.</p>
            </div>
            {mode === "sample" && <button type="button" onClick={() => { setRounds(initialRounds); setSimulationIndex(0); setVisibleHistoryCount(12); setNotice(""); setUnreadIDs(new Set()); setFeaturedIDs([]); setPublished([]); setGivenProps(new Set()); }} className={secondaryClass}>Reset simulation</button>}
          </div>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              {mode === "sample" && <div className="mb-3 grid gap-3 sm:grid-cols-2">
                <label className="min-w-0 text-sm font-semibold">Fictional course
                  <select className={fieldClass} value={sampleCourse} onChange={event => { setSampleCourse(event.target.value); choosePreset(event.target.value, holes); }}>
                    <option value="sample-custom">Custom tee</option>
                    {sampleCourses.map(item => <option key={item.course_id} value={item.course_id}>{item.course_name}</option>)}
                  </select>
                </label>
                <label className="min-w-0 text-sm font-semibold">Date played
                  <input className={fieldClass} type="date" max={today} value={playedDate} onChange={event => setPlayedDate(event.target.value)} />
                </label>
              </div>}
              <label className="block text-sm font-semibold">Holes played
                <select className={fieldClass} value={holes} onChange={event => selectHoles(Number(event.target.value))}><option value={18}>18 holes</option><option value={9}>9 holes</option></select>
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="min-w-0 text-sm font-semibold">Gross score
                  <input className={fieldClass} type="number" inputMode="numeric" min={holes} max={holes * 20} step={1} value={score} onChange={event => setScore(event.target.value)} />
                </label>
                <label className="min-w-0 text-sm font-semibold">Par
                  <input className={fieldClass} type="number" inputMode="numeric" min={holes === 18 ? 60 : 27} max={holes === 18 ? 80 : 45} step={1} value={par} onChange={event => setPar(event.target.value)} />
                </label>
                <label className="min-w-0 text-sm font-semibold">Course rating
                  <input className={fieldClass} type="number" inputMode="decimal" min={holes === 18 ? 45 : 20} max={holes === 18 ? 85 : 45} step="0.1" value={courseRating} onChange={event => setCourseRating(event.target.value)} />
                </label>
                <label className="min-w-0 text-sm font-semibold">Slope rating
                  <input className={fieldClass} type="number" inputMode="numeric" min={55} max={155} step={1} value={slope} onChange={event => setSlope(event.target.value)} />
                </label>
              </div>
              {!validCard && <p className="mt-3 text-sm text-red-700" role="status">Enter a valid played date (not in the future), score, par, course rating and slope for the selected hole count.</p>}
              {mode === "sample" && <button type="button" disabled={!validCard} onClick={addSampleRound} className={`mt-4 w-full ${primaryClass}`}>Simulate round &amp; view result</button>}
              {duplicate && !notice && <p className="mt-3 text-sm text-amber-800">This matches an existing simulated card. Change the date, score or tee details before adding it.</p>}
              {notice && <p className="mt-3 text-sm leading-6 text-red-700" role="status">{notice}</p>}
            </div>
            <div className="rg-estimate-panel min-w-0 rounded-xl bg-slate-50 p-5">
              {holes === 9 ? <div>
                <p className="font-bold text-slate-800">Nine-hole tracking</p>
                <p className="mt-3 text-sm leading-6 text-slate-600">A valid nine-hole score counts toward personal records and planning goals. We are not combining it with 18-hole ratings or using a guessed conversion.</p>
              </div> : <>
                <div aria-live="polite">
                  <p className="text-sm font-semibold text-slate-600">Estimated Round Rating</p>
                  <p className="mt-2 rg-estimate-number">{ratingText(validCard && estimate.status === "rated" ? estimate.displayRating : null)}</p>
                  <p className="mt-4 text-sm font-semibold text-slate-600">{mode === "sample" ? "Projected current Career Rating after this card" : "Projected Career Rating if counted next"}</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums">{ratingText(projected)}</p>
                </div>
                <div className="mt-4 border-t border-slate-200 pt-4">
                  <label className="block text-sm font-semibold">Target Round Rating
                    <input className={fieldClass} type="number" inputMode="decimal" step="0.1" value={targetRating} onChange={event => setTargetRating(event.target.value)} />
                  </label>
                  <p className="mt-3 text-sm text-slate-600" aria-live="polite">
                    {target?.status === "reachable" ? <>You need <strong className="text-lg text-slate-900">{target.score} strokes or fewer</strong> on these tees.</> :
                      target?.status === "unreachable" ? "That target is outside the model's score range." : "Enter a valid target and 18-hole rating/slope."}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">Target uses the unrounded estimate, not the rounded display.</p>
                </div>
              </>}
              <RatingGuide/>
            </div>
          </div>
        </section>

      <a className="rg-text-link" href="#round-history">View your round history ↗</a>
    </div>
    <div className="rg-view" hidden={destination!=="challenges"}>
      {staging&&<><div className="rg-stat-card flex flex-wrap justify-between items-center gap-3"><div><h2 className="font-bold">Road to Spring weekly and monthly goals</h2><p className="text-sm rg-muted mt-1">Your seasonal objectives are tracked together in the Season hub.</p></div><a href="#road-to-spring-week" className="rg-primary-button">View season goals ↗</a></div><TrainingGoals training={staging.training}/><CareerCoachQuests membership={staging.membership} openResult={openResult}/><CareerProChallenges membership={staging.membership} billingEnabled={staging.billingEnabled}/></>}
      <CareerChallenges cards={freshProgression.cards} today={today}/>
      <PersonalQuests engagement={engagement} today={today} openResult={openResult}/>
    </div>
    <div className="rg-view" hidden={destination!=="season"}>
      {staging&&<><RoadToSpringHub progress={staging.roadToSpring} pro={staging.membership.plan==="pro"}/><CareerSeasonPass pass={staging.seasonPass} pro={staging.membership.plan==="pro"}/></>}
      <SeasonCampaign economy={economy}/>
    </div>
    <div className="rg-view" hidden={destination!=="collection"}>
      {staging&&<><RoadToSpringTrophies progress={staging.roadToSpring}/><TrainingTrophies training={staging.training}/></>}
      {staging&&<SeasonTrophyCabinet pass={staging.seasonPass} notice={staging.simulatorNotice}/>}
      {staging&&<CareerProCollection membership={staging.membership} openResult={openResult}/>}
      <AchievementGallery engagement={engagement} openResult={openResult}/>
      {staging&&<div className="mt-4"><h3 className="mb-3 text-lg font-bold">Community contribution achievements</h3><ContributionBadges rewards={staging.catalog.rewards}/></div>}
      <SeasonalCollection engagement={engagement} economy={economy} featured={featured} onToggle={toggleFeatured} openResult={openResult}/>
      <RewardCollection economy={lifetimeEconomy} openResult={openResult} saved={mode==="staging"} catalogXP={catalogXP} trainingXP={trainingXP} simulatorXP={simulatorXP} legacyXP={legacy?.legacyXP??0} pioneerXP={legacy?.pioneerXP??0}/>
    </div>
    <div className="rg-view" hidden={destination!=="records"}>
      {staging&&<SimulatorRecords progression={staging.simulatorProgression} roadToSpring={staging.roadToSpring} history={staging.simulator} ratings={staging.competition.ratings} pass={staging.seasonPass} notice={staging.simulatorNotice} resultId={staging.simulatorResultId}/>}
      {staging&&<><CareerCoachAnalytics membership={staging.membership} openResult={openResult}/><CareerProAnalytics membership={staging.membership}/></>}
      <CareerRecords records={progression.records} teeRecords={progression.teeRecords} openResult={openResult}/>
        <div id="rating-progression" className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold">Rating progression</h2>
            <RatingTrend history={career.history} />
            {career.latest && <div className="mt-5 rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-bold text-emerald-800">{isNewBest ? "New personal best rating" : "Latest rated round"}</p>
              <div className="mt-1 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="break-words font-bold">{career.latest.course_name}</p>
                  <p className="text-sm text-slate-600">{career.latest.score} strokes · {shortDate(career.latest.played_at)}</p>
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-emerald-900">{ratingText(career.latest.roundRating)}</p>
              </div>
              <button type="button" onClick={() => openResult(career.latest!.id)} className="mt-3 text-sm font-bold text-emerald-800 underline">View round results</button>
            </div>}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold">Next career milestone</h2>
            {freshCareer.nextMilestone !== null ? <>
              <p className="mt-4 text-2xl font-extrabold">Record {freshCareer.nextMilestone === 1 ? "your first round" : `${freshCareer.nextMilestone} rounds`}</p>
              <p className="mt-3 text-sm text-slate-600">{freshCareer.totalRounds} / {freshCareer.nextMilestone} individual rounds</p>
              <progress className="mt-2 block h-3 w-full accent-emerald-700" aria-label="Career milestone progress" max={freshCareer.nextMilestone} value={freshCareer.totalRounds} />
            </> : <p className="mt-4 text-lg font-bold">Keep building your playing history.</p>}
            <p className="mt-3 text-sm leading-6 text-slate-600">{freshCareer.nextMilestone !== null
                ? `+${ROUND_MILESTONES.find(item => item.count === freshCareer.nextMilestone)?.xp ?? 0} Career XP at this milestone. `
                : ""}Lifetime milestones count valid nine- and 18-hole individual cards.</p>
            {mode==="staging"?<a href="#staging-submit" className={`mt-5 inline-flex items-center justify-center ${primaryClass}`}>Submit a round</a>:mode === "history" ? <Link href="/submit-round" className="mt-5 inline-flex rounded-lg bg-emerald-800 px-4 py-3 text-sm font-bold text-white">Submit a real round</Link> :
              <a href="#round-lab" className="mt-5 inline-flex rounded-lg bg-emerald-800 px-4 py-3 text-sm font-bold text-white">Simulate your next round</a>}
          </section>
        </div>

        <section id="round-history" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Round history">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold">Round history</h2>
            <p className="text-sm text-slate-600">{career.countingRounds} / {CAREER_RATING_WINDOW} counting 18-hole rounds</p>
          </div>
          {progression.cards.length === 0 ? <p className="mt-4 text-sm text-slate-600">No eligible rounds yet. Try the rating lab to see what a first round looks like.</p> :
            <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} aria-label="Scrollable round history">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600"><tr>
                  <th scope="col" className="p-3">Date / course</th><th scope="col" className="p-3">Score</th>
                  <th scope="col" className="p-3">Rating / slope</th><th scope="col" className="p-3">Round Rating</th>
                  <th scope="col" className="p-3">Career Rating</th><th scope="col" className="p-3">Result</th>
                </tr></thead>
                <tbody>{progression.cards.slice(-visibleHistoryCount).reverse().map(({ round, rated, after }) => (
                  <tr key={round.id} className="border-t border-slate-200">
                    <td className="p-3"><p className="font-semibold">{round.course_name}</p><p className="text-xs text-slate-500">{round.played_at} · {round.tee_box} · {round.holes} holes</p></td>
                    <td className="p-3 tabular-nums">{round.score}</td>
                    <td className="p-3 tabular-nums">{round.course_rating.toFixed(1)} / {round.slope_rating}</td>
                    <td className="p-3 font-bold tabular-nums text-emerald-900">{rated ? ratingText(rated.roundRating) : "9-hole"}</td>
                    <td className="p-3 tabular-nums">{ratingText(after?.careerRating ?? null)}</td>
                    <td className="p-3"><button type="button" onClick={() => openResult(round.id)} className="whitespace-nowrap font-semibold text-emerald-800 underline">View result</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>}
          {visibleHistoryCount < progression.cards.length && <button type="button" onClick={() => setVisibleHistoryCount(count => count + 12)} className={`mt-3 ${secondaryClass}`}>Show more rounds ({progression.cards.length - visibleHistoryCount} remaining)</button>}
          <p className="mt-3 text-xs leading-5 text-slate-500">Showing {Math.min(visibleHistoryCount, progression.cards.length)} of {progression.cards.length} eligible cards. Within a played date, stable record ID order is used because exact tee times are not stored. Historical ratings replay from the current effective score records; they are not archived official results.</p>
          {exclusionCounts.length > 0 && <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">{career.excluded.length} record{career.excluded.length === 1 ? "" : "s"} excluded from this preview</p>
            <ul className="mt-2 list-disc pl-5">{exclusionCounts.map(([reason, count]) => <li key={reason}>{exclusionLabels[reason as keyof typeof exclusionLabels]}: {count}</li>)}</ul>
            <p className="mt-2">No records were deleted. Ambiguous data requires review before rating eligibility.</p>
          </div>}
        </section>
    </div>
    <div className="rg-view" hidden={destination!=="inbox"}><ProgressInbox notices={visibleNotices} unread={unread} markRead={markRead} markAll={markAllRead} openResult={openResult}/></div>
    {staging&&<div className="rg-view" hidden={destination!=="training"}><TrainingHub roadToSpring={staging.roadToSpring} training={staging.training} pro={staging.membership.plan==="pro"} today={today} requestId={staging.trainingRequestId} notice={staging.trainingNotice} resultId={staging.trainingResultId}/></div>}
    {staging&&<div className="rg-view" hidden={destination!=="simulator"}><section className="rg-stat-card mb-4"><p className="rg-kicker">Simulator career</p><h2 className="mt-1 text-2xl font-bold">Level {staging.simulatorProgression.level.number} · {staging.simulatorProgression.level.title}</h2><p className="mt-2 text-sm rg-muted">{staging.simulatorProgression.xp.toLocaleString("en-US")} Simulator XP · {staging.simulatorProgression.days} playing dates</p><a href="#simulator-history" className="rg-outline-button mt-3 inline-flex">View levels, challenges &amp; history →</a></section><SimulatorCompetitionHub competition={staging.competition} today={today} notice={staging.competitionNotice} name={playerName}/></div>}
    {staging&&<div className="rg-view" hidden={destination!=="catalog"}><CatalogContributions catalog={staging.catalog}/></div>}
    <footer className="rg-career-footnote">{RATING_NOTICE} <Link href="/disclaimer#ratings">Rating details</Link> · {mode==="sample"?"Fictional data and simulated rounds are not saved to your account.":mode==="staging"?"Legacy XP is unchanged.":"Read-only estimates from your saved history."}{mode==="history"&&<> · <Link href="/dashboard">Return to current dashboard</Link></>}</footer>
  </main>);
}
