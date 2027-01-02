import "server-only";
import { createClient } from "@/lib/supabase/server";
import { buildSimulatorProgression, type SimulatorXPEvent } from "./simulator-progression";
import { parseLegacyBaseline } from "./legacy";
import { parseFounderGrant } from "./founder-grant";
import { buildStarterJourney } from "./beta";
import { buildCareerMomentum } from "./momentum";
import { careerPublicEnabled, careerSignupRehearsalEnabled } from "./config";
import { CAREER_RATING_RESEARCH_VERSION } from "@/lib/rating-research/careerRating";
import { buildCareerSnapshot, type PreviewRound } from "@/lib/career-preview/snapshot";
import { buildProgression } from "@/lib/career-preview/progression";
import { buildRewardEconomy } from "@/lib/career-preview/economy";
import { buildEngagement } from "@/lib/career-preview/engagement";
import { expectedCareerReceipts, verifyCareerReceipts, type CareerReceipt } from "./receipts";
import { verifyCatalogRewards, type CatalogCourse, type CatalogRequest, type CatalogAward, type CatalogBadge } from "./catalog";
import { parseCareerSetup } from "@/lib/career-preview/onboarding";
import type { StagingTee, StagingPreferences } from "./types";
import { careerPlan, buildProProgress, buildProAnalytics } from "./progression";
import { buildCoachQuests, buildCoachAnalytics } from "./coach";
import { buildSeasonPass, simulatorHistory, type SimulatorRound } from "./season-pass";

import { buildTraining, type TrainingSession, type TrainingDaily } from "./training";
import { buildWinterTour, type TourFinalization, type TourResult } from "./winter-tour";
import { buildRoadToSpring, ownSpringTourCredits } from "./road-to-spring";
import { buildSimulatorRatings, buildSimulatorBadges, configuredPureplayClubUrl, type SimCompetition, type SimEvent, type SimEntry, type SimStanding } from "./simulator-competition";

export async function verifiedStagingAccount() {
  if (!careerPublicEnabled()) throw new Error("Staging target not permitted");
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if (error || !user) return {db,user:null,profile:null};
  const lookup=()=>db.from("rg_release_profiles").select("display_name,enrolled,is_admin,membership_tier").eq("user_id",user.id).maybeSingle();
  let {data:profile,error:profileError}=await lookup();
  if(profileError) throw new Error("Staging enrollment lookup failed");
  const google=user.app_metadata?.provider==="google";
  if(!profile&&careerSignupRehearsalEnabled()&&(!google||process.env.RANKED_GOLF_CAREER_GOOGLE==="enabled")){
    const enrollment=await db.rpc(google?"rg_release_enroll_google":"rg_release_enroll");
    if(enrollment.error) throw new Error("Staging enrollment failed");
    if(["existing","enrolled"].includes(enrollment.data)){
      const refreshed=await lookup();
      if(refreshed.error||!refreshed.data)throw new Error("Enrollment not confirmed");
      profile=refreshed.data;
    }
  }
  return {db,user,profile:profile?.enrolled===true?profile:null};
}

export async function loadStagingRounds(db:Awaited<ReturnType<typeof createClient>>, ownerId:string) {
  const rows:PreviewRound[]=[];
  const proIds=new Set<string>();
  const teeIds=new Map<string,string>();
  let last:string|null=null;
  for(;;) {
    const cursor:string|null=last;
    const q=db.from("rg_release_rounds").select("id,user_id,played_at,course_id,course_name,tee_box,holes,score,course_rating,slope_rating,par,round_type,event_id,is_flagged,career_pro_eligible,career_tee_id")
      .eq("user_id",ownerId).eq("career_rule_version",CAREER_RATING_RESEARCH_VERSION).is("career_voided_at",null).order("id").limit(500);
    const response: {data:(PreviewRound&{user_id:string;career_pro_eligible:boolean;career_tee_id:string})[]|null;error:unknown}=await (cursor===null?q:q.gt("id",cursor));
    const {data,error}=response;
    if(error||!data) throw new Error("Could not load complete staging history");
    if(!data.length) return {rounds:rows,proIds,teeIds};
    for(const row of data) {
      if(row.user_id!==ownerId||typeof row.id!=="string"||(last!==null&&row.id<=last)) throw new Error("Invalid history");
      last=row.id;
      if(typeof row.career_tee_id!=="string"||!row.career_tee_id) throw new Error("Missing approved tee identity");
      teeIds.set(row.id,row.career_tee_id);
      if(row.career_pro_eligible===true) proIds.add(row.id);
      // Explicit projection avoids exposing user IDs or private metadata.
      rows.push({id:row.id,played_at:row.played_at,course_id:row.course_id,course_name:row.course_name,
        tee_box:row.tee_box,holes:row.holes,score:row.score,course_rating:row.course_rating,slope_rating:row.slope_rating,
        par:row.par,round_type:row.round_type,event_id:row.event_id,is_flagged:row.is_flagged});
    }
  }
}
async function loadStagingReceipts(db:Awaited<ReturnType<typeof createClient>>,ownerId:string) {
  const rows:CareerReceipt[]=[];
  let last:string|null=null;
  for(;;){
    const cursor:string|null=last;
    const query=db.from("rg_release_reward_receipts").select("receipt_key,kind,xp,source_round_id,played_at,season_key")
      .eq("user_id",ownerId).eq("active",true).order("receipt_key").limit(500);
    const response:{data:CareerReceipt[]|null;error:unknown}=await (cursor===null?query:query.gt("receipt_key",cursor));
    if(response.error||!response.data) throw new Error("Saved rewards unavailable");
    if(!response.data.length)return rows;
    for(const row of response.data){
      if(last===row.receipt_key)throw new Error("Duplicate reward receipt");
      rows.push(row);last=row.receipt_key;
    }
  }
}
const REQUEST_FIELDS="id,community_tee_id,needs_review,kind,course_id,course_name,city,state,country,tee_box,segment,rating_category,par,course_rating,slope_rating,source_reference,status,created_at,reviewed_at,review_reason,approved_course_id,approved_tee_id";
async function pages<T>(get:(last:string|null)=>PromiseLike<{data:T[]|null;error:unknown}>,key:(row:T)=>string):Promise<T[]>{
 const result:T[]=[];let last:string|null=null;
 for(;;){
  const {data,error}=await get(last);
  if(error||!data)throw new Error("Catalog read unavailable");
  if(!data.length)return result;
  for(const row of data){const id=key(row);if(!id||id===last)throw new Error("Invalid catalog cursor");result.push(row);last=id;}
 }
}
async function loadCatalog(db:Awaited<ReturnType<typeof createClient>>,ownerId:string,reviewer:boolean){
 const [exceptions,first,mine,awards,badges,pending,drafts,reports]=await Promise.all([
  db.rpc("rg_release_tee_review_queue"),
  db.from("rg_release_courses").select("id,name,city,state,country,identity_source").eq("career_catalog_approved",true).order("name").limit(30),
  pages<CatalogRequest>(last=>{const q=db.from("rg_release_catalog_requests").select(REQUEST_FIELDS).eq("user_id",ownerId).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id),
  pages<CatalogAward>(last=>{const q=db.from("rg_release_catalog_awards").select("request_id,kind,reward_version,xp,title,awarded_at").eq("user_id",ownerId).order("request_id").limit(500);return last?q.gt("request_id",last):q;},r=>r.request_id),
  db.from("rg_release_catalog_badges").select("badge_key,source_request_id,unlocked_at").eq("user_id",ownerId),
  reviewer?db.from("rg_release_catalog_requests").select(REQUEST_FIELDS).eq("status","pending").eq("needs_review",true).neq("user_id",ownerId).order("created_at").order("id").limit(50):Promise.resolve({data:[],error:null}),
  pages<import("./catalog").OutdoorDraft>(last=>{const q=db.from("rg_release_outdoor_drafts").select("request_id,score,played_at").eq("user_id",ownerId).order("request_id").limit(500);return last?q.gt("request_id",last):q;},r=>r.request_id),
  reviewer?pages<import("./catalog").TeeReport>(last=>{const q=db.from("rg_release_tee_reports").select("id,tee_id,reason").is("resolved_at",null).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id):[],
 ]);
 if(first.error||!first.data||badges.error||!badges.data||pending.error||!pending.data)throw new Error("Catalog read unavailable");
 const courses:CatalogCourse[]=first.data as CatalogCourse[];
 const known=new Set(courses.map(c=>c.id));
 const refs=[...new Set([...mine,...pending.data].map(r=>r.course_id).filter((id):id is string=>typeof id==="string"&&!known.has(id)))];
 // Only include the initial set and courses referenced by the viewer's requests, not the entire catalog.
 for(let i=0;i<refs.length;i+=100){
  const q=await db.from("rg_release_courses").select("id,name,city,state,country,identity_source").in("id",refs.slice(i,i+100)).eq("career_catalog_approved",true);
  if(q.error||!q.data)throw new Error("Referenced courses unavailable");
  courses.push(...q.data as CatalogCourse[]);
 }
 const initialIds=first.data.map(c=>c.id);
 const tees=initialIds.length?await pages<StagingTee>(last=>{const q=db.from("rg_release_staging_tees").select("id,course_id,course_name,tee_box,holes,par,course_rating,slope_rating,segment,rating_category,source_kind,trust,flagged,confirmations").neq("trust","retired").in("course_id",initialIds).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id):[];
 const rewards=verifyCatalogRewards(mine,awards,badges.data as CatalogBadge[]);
 return {tees:tees.sort((a,b)=>a.course_name.localeCompare(b.course_name)||a.tee_box.localeCompare(b.tee_box)||a.holes-b.holes||a.segment.localeCompare(b.segment)||a.rating_category.localeCompare(b.rating_category)),
  catalog:{teeExceptions:!exceptions.error&&Array.isArray(exceptions.data)?exceptions.data as import("./catalog").TeeException[]:null,reports,drafts,courses:courses.sort((a,b)=>a.name.localeCompare(b.name)),mine:mine.sort((a,b)=>b.created_at.localeCompare(a.created_at)),pending:pending.data as CatalogRequest[],reviewer,rewards}};
}
async function loadSimulatorSettlement(db:Awaited<ReturnType<typeof createClient>>){
 const {data,error}=await db.rpc("rg_release_simulator_xp_snapshot");
 if(error||!data||!Array.isArray(data.cards)||!Array.isArray(data.events))throw new Error("Saved simulator XP unavailable");
 return {cards:data.cards as SimulatorRound[],events:data.events as SimulatorXPEvent[]};
}
const EVENT_FIELDS="id,title,platform,course_name,tee_name,holes,segment,par,ruleset,start_date,end_date,fixture,tour_kind,tour_year";
const ENTRY_FIELDS="id,event_id,player_alias,status,score,played_at,evidence,review_note";
async function loadSimCompetition(db:Awaited<ReturnType<typeof createClient>>,ownerId:string,reviewer:boolean,cards:SimulatorRound[],today:string):Promise<SimCompetition>{
 const [events,entries,standings,pending,tourFinalizations]=await Promise.all([
  pages<SimEvent>(last=>{const q=db.from("rg_release_sim_events").select(EVENT_FIELDS).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id),
  pages<SimEntry>(last=>{const q=db.from("rg_release_sim_entries").select(ENTRY_FIELDS).eq("user_id",ownerId).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id),
  pages<SimStanding>(last=>{const q=db.from("rg_release_sim_standings").select("entry_id,event_id,player_alias,score,played_at").order("entry_id").limit(500);return last?q.gt("entry_id",last):q;},r=>r.entry_id),
  reviewer?pages<SimEntry>(last=>{const q=db.from("rg_release_sim_entries").select(ENTRY_FIELDS).eq("status","pending").neq("user_id",ownerId).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id):Promise.resolve([] as SimEntry[]),
  pages<TourFinalization>(last=>{const q=db.from("rg_release_sim_tour_finalizations").select("event_id,finalized_at").order("event_id").limit(500);return last?q.gt("event_id",last):q;},r=>r.event_id),
 ]);
 // Read frozen receipts after the finalization snapshot to avoid displaying a just-finalized event with a pre-finalization result snapshot.
 const tourResults=await pages<TourResult>(last=>{const q=db.from("rg_release_sim_tour_results").select("entry_id,event_id,tour_year,player_id,player_alias,score,finish,field_size,points").order("entry_id").limit(500);return last?q.gt("entry_id",last):q;},r=>r.entry_id);
 const ratings=buildSimulatorRatings(cards,today);
 return {events:events.sort((a,b)=>b.start_date.localeCompare(a.start_date)||a.id.localeCompare(b.id)),entries,standings,pending,tourFinalizations,tourResults,reviewer,clubUrl:configuredPureplayClubUrl(process.env.RANKED_GOLF_PUREPLAY_CLUB_URL),ratings,badges:buildSimulatorBadges(cards,ratings,entries,today)};
}
async function loadTraining(db:Awaited<ReturnType<typeof createClient>>,ownerId:string,today:string,pro:boolean){
 const sessions=await pages<TrainingSession>(last=>{const q=db.from("rg_release_training_sessions").select("id,practiced_at,environment,platform,drill_key,minutes,successes,setup,notes,created_at").eq("user_id",ownerId).is("voided_at",null).order("id").limit(500);return last?q.gt("id",last):q;},r=>r.id);
 const daily=await pages<TrainingDaily>(last=>{const q=db.from("rg_release_training_daily").select("practiced_at,minutes,xp,rule_version").eq("user_id",ownerId).order("practiced_at").limit(500);return last?q.gt("practiced_at",last):q;},r=>r.practiced_at);
 return buildTraining(sessions,daily,today,pro);
}
export async function loadStagingData(db:Awaited<ReturnType<typeof createClient>>,ownerId:string,today:string,reviewer=false) {
  const [history,catalogData,prefs,receipts,setupRow,profileRow,simSettlement,showcase,legacyRow,founderGrantRow,paidRow]=await Promise.all([
    loadStagingRounds(db,ownerId),
    loadCatalog(db,ownerId,reviewer),
    db.from("rg_release_staging_preferences").select("featured_keys,read_notice_keys").eq("user_id",ownerId).maybeSingle(),
    loadStagingReceipts(db,ownerId),
    db.from("rg_release_player_setup").select("display_name,focus").eq("user_id",ownerId).maybeSingle(),
    db.rpc("rg_release_my_tier"),
    loadSimulatorSettlement(db),
    db.from("rg_release_season_showcase").select("selected_key").eq("user_id",ownerId).maybeSingle(),
    db.from("rg_release_legacy_baselines").select("version,legacy_xp,pioneer_xp,snapshot,imported_at").eq("user_id",ownerId).maybeSingle(),
    db.from("rg_release_founder_grants").select("grant_key,starts_on,ends_before").eq("user_id",ownerId).maybeSingle(),
    // Only a settled active period qualifies. Never infer billing from a Pro grant.
    db.from("rg_release_paid_subscriptions").select("status,valid_until").eq("user_id",ownerId)
      .in("status",["active","past_due","paused","unpaid","trialing"]),
  ]);
  if(founderGrantRow.error||legacyRow.error||prefs.error||setupRow.error||profileRow.error||showcase.error||!profileRow.data) throw new Error("Staging data unavailable");
  const simRounds=simSettlement.cards;
  const simulatorProgression=buildSimulatorProgression(simRounds,today,simSettlement.events);
  const setup=setupRow.data?parseCareerSetup(setupRow.data.display_name,setupRow.data.focus):null;
  // A malformed cosmetic setting should not hide verified rounds or rewards; let the owner repair it.
  const {rounds,proIds,teeIds}=history;
  const detailIds=[...new Set([...teeIds.values(),...catalogData.catalog.reports.map(r=>r.tee_id)])];
  const teeDetails:Record<string,StagingTee>={};
  for(let i=0;i<detailIds.length;i+=80){
   const batch=await db.from("rg_release_staging_tees").select("id,course_id,course_name,tee_box,holes,par,course_rating,slope_rating,segment,rating_category,source_kind,trust,flagged,confirmations").in("id",detailIds.slice(i,i+80));
   if(batch.error||!batch.data)throw new Error("Tee details unavailable");
   for(const t of batch.data as StagingTee[])teeDetails[t.id]=t;
  }
  const career=buildCareerSnapshot(rounds,today);
  const cards=buildProgression(career).cards;
  const economy=buildRewardEconomy(cards,today);
  const engagement=buildEngagement(cards,economy,today);
  const premium=buildProProgress(cards,proIds,today);
  const plan=careerPlan(profileRow.data);
  const coach=buildCoachQuests(cards,proIds,teeIds,today);
  const rewardSummary=verifyCareerReceipts(receipts,[...expectedCareerReceipts(economy,engagement),...premium.receipts,...coach.receipts]);
  const membership={plan,challenges:premium.challenges,collection:[...premium.collection,...coach.collection].sort((a,b)=>b.earnedAt.localeCompare(a.earnedAt)||a.key.localeCompare(b.key)),analytics:plan==="pro"?buildProAnalytics(cards):null,coachQuests:plan==="pro"?coach.current:null,coachAnalytics:plan==="pro"?buildCoachAnalytics(cards,today,teeIds):null};
  const outdoor=cards.map(c=>({id:c.round.id,played_at:c.round.played_at,holes:c.round.holes,pro:proIds.has(c.round.id)}));
  const seasonPass=buildSeasonPass(outdoor,simRounds,today,showcase.data?.selected_key??null);
  const [competition,training]=await Promise.all([loadSimCompetition(db,ownerId,reviewer,simRounds,today),loadTraining(db,ownerId,today,plan==="pro")]);
  const springTour=buildWinterTour(competition.events,competition.tourFinalizations,competition.tourResults,competition.entries,2027,today);
  const roadToSpring=buildRoadToSpring(outdoor,simRounds,training,ownSpringTourCredits(springTour,competition.tourFinalizations,today),today,setup?.focus??"improve");
  const starterJourney=buildStarterJourney(outdoor.map(r=>r.played_at),simRounds.map(r=>r.played_at),training.daily.map(r=>r.practiced_at),today);
  const momentum=buildCareerMomentum(outdoor.map(r=>r.played_at),simRounds.map(r=>r.played_at),training.daily.map(r=>r.practiced_at),today,setup?.focus??"improve");
  const legacy=legacyRow.data?parseLegacyBaseline(legacyRow.data,today):null;
  const founderGrant=parseFounderGrant(founderGrantRow.data);
  if(legacy){
    const proofs=await db.rpc("rg_archive_my_proofs").select("round_id");
    legacy.proofIds=Array.isArray(proofs.data)?proofs.data.map(row=>row.round_id):[];
  }
  const subscriptions = paidRow.error ? [] : paidRow.data ?? [];
  const hasPaidSubscription = subscriptions.some(s=>s.status==="active" && Date.parse(s.valid_until)>Date.now());
  const needsBillingAccess = subscriptions.some(s=>s.status!=="active");
  return {rounds,legacy,founderGrant,hasPaidSubscription,needsBillingAccess,...catalogData,catalog:{...catalogData.catalog,teeDetails,played:Object.fromEntries(teeIds)},simulatorProgression,starterJourney,momentum,roadToSpring,seasonPass,competition,training,simulator:simulatorHistory(simRounds),setup, preferences:(prefs.data??{featured_keys:[],read_notice_keys:[]}) as StagingPreferences,
    career,economy,engagement,rewardSummary,membership};
}
