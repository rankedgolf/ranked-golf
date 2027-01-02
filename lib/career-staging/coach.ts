// Staging-only, server-derived coaching and replayable cosmetic quest rewards.
import type { CardProgress } from "../career-preview/progression";
import type { CareerReceipt } from "./receipts";

export const COACH_VERSION = "career-coach-v1";
// Staging launch cutoff by UTC played date. Earlier cards can establish benchmarks,
// never earn these newly introduced crests.
export const COACH_START = "2026-12-29";
type Kind = "week" | "month";
type Card = CardProgress;
const day = (date: string, delta: number) => {
  const d = new Date(date+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+delta);
  return d.toISOString().slice(0,10);
};
function period(date:string, kind:Kind) {
  const d=new Date(date+"T00:00:00Z");
  if(kind==="week"){
    const start=day(date,-((d.getUTCDay()+6)%7));return {start,end:day(start,6)};
  }
  d.setUTCDate(1);const start=d.toISOString().slice(0,10);
  d.setUTCMonth(d.getUTCMonth()+1);
  return {start,end:day(d.toISOString().slice(0,10),-1)};
}
function quarter(date:string){
  const d=new Date(date+"T00:00:00Z");d.setUTCDate(1);d.setUTCMonth(Math.floor(d.getUTCMonth()/3)*3);
  return d.toISOString().slice(0,10);
}
// Rating cutoff comparison uses exact integer tenths of approved course rating.
// This avoids a floating-point "99.9999999" disagreement with SQL near a threshold.
function wholeRating(c:Card){
  const r=c.round;
  return Math.floor((1000*r.slope_rating-(r.score*10-Math.round(r.course_rating*10))*113)/(10*r.slope_rating));
}
const teeKey=(c:Card,tees:ReadonlyMap<string,string>)=>JSON.stringify([tees.get(c.round.id),c.round.course_id,c.round.holes,c.round.course_rating,c.round.slope_rating,c.round.par]);
const slotTitle={week:"Benchmark Breaker Crest",month:"Personal Progress Crest"} as const;

export type CoachQuest={
  key:string; period:Kind; start:string; end:string; title:string; description:string; reason:string;
  target:number; current:number; reward:string; baselineRoundId:string|null; earnedRoundId:string|null;
  benchmark:number|null; unit:"round"|"days";
};
type Definition=Omit<CoachQuest,"current"|"earnedRoundId"> & {qualifies:(c:Card)=>boolean};
function definition(kind:Kind,start:string,end:string,prior:readonly Card[],tees:ReadonlyMap<string,string>):Definition{
  const base={key:COACH_VERSION+":"+kind+":"+start,period:kind,start,end,reward:slotTitle[kind],baselineRoundId:null,benchmark:null};
  if(kind==="week"){
    const rated=prior.filter(c=>c.rated).slice(-3);
    if(rated.length===3){
      const benchmark=rated.map(wholeRating).sort((a,b)=>a-b)[1]+1;
      return {...base,title:"Beat Your Benchmark",description:"Record an unrounded 18-hole Round Rating of "+benchmark+" or higher.",
        reason:"One whole rating point above the median whole-point rating of your last three rated rounds before this week.",
        benchmark,target:1,unit:"round",baselineRoundId:rated[2].round.id,qualifies:c=>!!c.rated&&wholeRating(c)>=benchmark};
    }
    return {...base,title:"Build Your Benchmark",description:"Record one eligible scorecard, nine or eighteen holes.",
      reason:"You have fewer than three prior rated rounds. Build a playing history before chasing a higher rating.",target:1,unit:"round",qualifies:()=>true};
  }
  const last=prior.at(-1);
  if(last&&last.round.played_at>=day(start,-90)&&tees.has(last.round.id)){
    const r=last.round;const benchmark=Math.max(r.holes,r.score-1);const key=teeKey(last,tees);
    return {...base,title:"One Stroke at a Time",description:"Shoot "+benchmark+" or better at "+r.course_name+" · "+r.tee_box+" ("+r.holes+" holes), on the same saved tee setup.",
      reason:"Uses your last eligible card before this month, within 90 days. Compare like-for-like gross scores.",
      benchmark,target:1,unit:"round",baselineRoundId:r.id,qualifies:c=>teeKey(c,tees)===key&&c.round.score<=benchmark};
  }
  return {...base,title:"Find Your Rhythm",description:"Play on two distinct dates this month, at any course.",
    reason:"No recent comparable tee baseline yet. Start with a flexible playing routine.",target:2,unit:"days",qualifies:()=>true};
}

/** Period targets depend only on cards before that period; same-period rounds
 * cannot move the goalposts. Corrections/backdating replay history consistently.
 * Only qualifying Pro-stamped cards on/after COACH_START earn unique receipts. */
export function buildCoachQuests(cards:readonly Card[],proRoundIds:ReadonlySet<string>,tees:ReadonlyMap<string,string>,today:string){
  const eligible=cards.filter(c=>c.round.played_at<=today);
  const receipts:CareerReceipt[]=[];
  const current:CoachQuest[]=[];
  for(const kind of ["week","month"] as const){
    const groups=new Map<string,{start:string;end:string;index:number;within:Card[]}>();
    for(const [i,c] of eligible.entries()){
      if(c.round.played_at<COACH_START)continue;
      const p=period(c.round.played_at,kind);
      if(!groups.has(p.start))groups.set(p.start,{...p,index:i,within:[]});
      groups.get(p.start)!.within.push(c);
    }
    const now=period(today,kind);
    if(today>=COACH_START&&!groups.has(now.start))groups.set(now.start,{...now,index:eligible.length,within:[]});
    for(const g of groups.values()){
      // Cutoff may land mid-period; pre-cutoff cards in that period do not set the baseline.
      const prior=eligible.slice(0,g.index).filter(c=>c.round.played_at<g.start);
      const {qualifies,...d}=definition(kind,g.start,g.end,prior,tees);
      const seen=new Set<string>();let earnedRoundId:string|null=null;
      for(const c of g.within){
        if(!proRoundIds.has(c.round.id)||!qualifies(c)||seen.has(c.round.played_at))continue;
        seen.add(c.round.played_at);
        if(seen.size===d.target){
          earnedRoundId=c.round.id;
          receipts.push({receipt_key:d.key,kind:"collection",xp:0,source_round_id:c.round.id,played_at:c.round.played_at,season_key:"season:"+quarter(c.round.played_at)});
          break;
        }
      }
      if(g.start===now.start)current.push({...d,current:seen.size,earnedRoundId});
    }
  }
  const collection=receipts.map(r=>({key:r.receipt_key,title:r.receipt_key.includes(":week:")?slotTitle.week:slotTitle.month,earnedAt:r.played_at,roundId:r.source_round_id}));
  return {current,receipts,collection};
}
const mean=(v:number[])=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
const spread=(v:number[])=>{const m=mean(v);return m!==null&&v.length>=3?Math.sqrt(v.reduce((s,n)=>s+(n-m)**2,0)/v.length):null;};
const ratedValues=(cards:readonly Card[])=>cards.flatMap(c=>c.rated?[c.rated.roundRawRating]:[]);

export function buildCoachAnalytics(cards:readonly Card[],today:string,tees:ReadonlyMap<string,string>){
  const eligible=cards.filter(c=>c.round.played_at<=today);
  const rated=eligible.filter(c=>c.rated);
  const trend=rated.slice(-12).map((c,i,window)=>{
    const idx=rated.length-window.length+i;
    return {id:c.round.id,date:c.round.played_at,course:c.round.course_name,rating:c.rated!.roundRawRating,
      rollingFive:idx>=4?mean(ratedValues(rated.slice(idx-4,idx+1))):null};
  });
  const windows=[30,90].map(days=>{
    const inWindow=eligible.filter(c=>c.round.played_at>=day(today,1-days));
    const vals=ratedValues(inWindow);
    return {days,rounds:inWindow.length,nine:inWindow.filter(c=>c.round.holes===9).length,rated:vals.length,
      playingDays:new Set(inWindow.map(c=>c.round.played_at)).size,average:mean(vals),spread:spread(vals)};
  });
  const courseGroups=new Map<string,Card[]>();
  const teeGroups=new Map<string,Card[]>();
  for(const c of eligible){const id=c.round.course_id;const cs=courseGroups.get(id)??[];cs.push(c);courseGroups.set(id,cs);
    if(tees.has(c.round.id)){const key=teeKey(c,tees);const ts=teeGroups.get(key)??[];ts.push(c);teeGroups.set(key,ts);}}
  const courses=[...courseGroups.entries()].map(([id,cs])=>{
    const last=cs.at(-1)!;const vals=ratedValues(cs);
    return {id,name:last.round.course_name,latestDate:last.round.played_at,latestId:last.round.id,rounds:cs.length,nine:cs.filter(c=>c.round.holes===9).length,
      rated:vals.length,average:mean(vals),best:vals.length?Math.max(...vals):null,spread:spread(vals)};
  }).sort((a,b)=>b.latestDate.localeCompare(a.latestDate)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  const repeats=[...teeGroups.entries()].filter(([,cs])=>cs.length>=2).map(([key,cs])=>{
    const latest=cs.at(-1)!;const previous=cs.at(-2)!;const r=latest.round;
    return {key,course:r.course_name,tee:r.tee_box,teeId:tees.get(r.id)!,holes:r.holes,courseRating:r.course_rating,slope:r.slope_rating,par:r.par,rounds:cs.length,
      latestDate:r.played_at,latestId:r.id,latestScore:r.score,best:Math.min(...cs.map(c=>c.round.score)),change:r.score-previous.round.score};
  }).sort((a,b)=>b.latestDate.localeCompare(a.latestDate)||a.key.localeCompare(b.key));
  const last=rated.at(-1);
  let nextTarget:null|{course:string;tee:string;teeId:string;rating:number;score:number;roundId:string}=null;
  if(last&&rated.length>=3){
    const benchmark=rated.slice(-3).map(wholeRating).sort((a,b)=>a-b)[1]+1;
    const r=last.round;
    const score=Math.floor((Math.round(r.course_rating*10)*113+(100-benchmark)*r.slope_rating*10)/1130);
    const id=tees.get(r.id);
    if(id&&score>=18&&score<=360)nextTarget={course:r.course_name,tee:r.tee_box,teeId:id,rating:benchmark,score,roundId:r.id};
  }
  return {trend,windows,courseCount:courses.length,courses:courses.slice(0,12),repeatCount:repeats.length,repeats:repeats.slice(0,12),nextTarget};
}
export type CoachAnalytics=ReturnType<typeof buildCoachAnalytics>;
