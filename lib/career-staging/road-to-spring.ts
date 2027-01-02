// Road to Spring v1 is a cosmetic campaign over existing verified histories.
// It never writes XP, changes membership, computes a golf rating or settles Tour points.
import type { ProgressNotice } from "../career-preview/engagement";
import type { CareerFocus } from "../career-preview/onboarding";
import type { PassOutdoorRound, SimulatorRound } from "./season-pass";
import type { TrainingProgress } from "./training";
import type { WinterTour, TourFinalization } from "./winter-tour";

// Cosmetic title ladder. No XP, skill rating, Season Points or Tour points.
export const SPRING_TITLES_VERSION="road-to-spring-titles-v1";
const TITLES=[
 {title:"Season Rookie",symbol:"✦",days:1,weeks:0,chapters:0},
 {title:"Winter Challenger",symbol:"◈",days:6,weeks:2,chapters:0},
 {title:"Season Contender",symbol:"◆",days:12,weeks:4,chapters:1},
 {title:"Spring Ready",symbol:"✹",days:18,weeks:6,chapters:2},
 {title:"Season Legend",symbol:"♛",days:24,weeks:8,chapters:3},
] as const;
export function buildSpringTitles(activeDates:readonly string[],weekDates:readonly string[],chapterDates:readonly string[]){
 const days=[...new Set(activeDates)].sort(),weeks=[...weekDates].sort(),chapters=[...chapterDates].sort();
 const titles=TITLES.map((t,i)=>{
  const eligible=days.length>=t.days&&weeks.length>=t.weeks&&chapters.length>=t.chapters;
  const qualifying=[days[t.days-1],t.weeks?weeks[t.weeks-1]:null,t.chapters?chapters[t.chapters-1]:null].filter((s):s is string=>!!s).sort();
  return {...t,key:SPRING_TITLES_VERSION+":"+(i+1),earnedAt:eligible?qualifying.at(-1)!:null,progress:{days:Math.min(t.days,days.length),weeks:Math.min(t.weeks,weeks.length),chapters:Math.min(t.chapters,chapters.length)}};
 });
 return {titles,current:titles.filter(t=>t.earnedAt).at(-1)??null,next:titles.find(t=>!t.earnedAt)??null};
}

export const SPRING_VERSION="road-to-spring-v1";
export const SPRING_START="2027-01-01";
export const SPRING_END="2027-03-31";
const shift=(d:string,n:number)=>new Date(Date.parse(d+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
const valid=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&shift(d,0)===d;
const within=(d:string,start:string,end:string)=>valid(d)&&d>=start&&d<=end;
type Day={date:string;outdoor:boolean;simulator:boolean;trainingMinutes:number};
type Status="upcoming"|"active"|"ended";
type WindowProgress={key:string;name:string;start:string;end:string;status:Status;activeDays:number;roundDays:number;trainingDays:number;trainingMinutes:number;dayTarget:number;roundTarget:number;minuteTarget:number;earnedAt:string|null};
type Trophy={key:string;title:string;description:string;symbol:string;current:number;target:number;earnedAt:string|null;optional:boolean};
type OwnTourCredit={eventId:string;earnedAt:string};
const chapterNames=["Build the foundation","Find your rhythm","Spring ready"];
const statusFor=(today:string,start:string,end:string):Status=>today<start?"upcoming":today>end?"ended":"active";
const ordered=(a:Day,b:Day)=>a.date.localeCompare(b.date);

/** Pass already-filtered, server-approved own active scorecards and reconciled training history.
 * Only a finalized, owned Winter Tour result qualifies for the optional tour trophy.
 * Late event finalization is permitted; the corresponding event and played date must be in-season.
 */
export function ownSpringTourCredits(tour:WinterTour,finalizations:readonly TourFinalization[],today:string):OwnTourCredit[]{
 if(tour.year!==2027)return [];
 const final=new Map(finalizations.map(f=>[f.event_id,f.finalized_at.slice(0,10)]));
 return tour.events.flatMap(({event,status,ownEntry,ownResult})=>{
  const earnedAt=final.get(event.id);
  if(event.fixture||status!=="final"||!ownEntry||ownEntry.status!=="approved"||
   !ownResult||ownResult.entry_id!==ownEntry.id||ownResult.event_id!==event.id||
   !ownEntry.played_at||!within(event.start_date,SPRING_START,SPRING_END)||!within(event.end_date,SPRING_START,SPRING_END)||
   !within(ownEntry.played_at,event.start_date,event.end_date)||!earnedAt||!valid(earnedAt)||earnedAt<=event.end_date||earnedAt>today)return [];
  return [{eventId:event.id,earnedAt}];
 }).sort((a,b)=>a.earnedAt.localeCompare(b.earnedAt)||a.eventId.localeCompare(b.eventId));
}
function windowProgress(days:Day[],key:string,name:string,start:string,end:string,today:string,dayTarget:number,roundTarget:number,minuteTarget:number):WindowProgress{
 let activeDays=0,roundDays=0,trainingDays=0,trainingMinutes=0,earnedAt:string|null=null;
 for(const d of days.filter(d=>d.date>=start&&d.date<=end)){
  activeDays++;if(d.outdoor||d.simulator)roundDays++;if(d.trainingMinutes>0)trainingDays++;
  trainingMinutes+=d.trainingMinutes;
  if(!earnedAt&&activeDays>=dayTarget&&(roundDays>=roundTarget||trainingMinutes>=minuteTarget))earnedAt=d.date;
 }
 return {key,name,start,end,status:statusFor(today,start,end),activeDays,roundDays,trainingDays,trainingMinutes,dayTarget,roundTarget,minuteTarget,earnedAt};
}
export function buildRoadToSpring(outdoor:readonly PassOutdoorRound[],simulator:readonly SimulatorRound[],training:Pick<TrainingProgress,"daily">,tourCredits:readonly OwnTourCredit[],today:string,focus:CareerFocus="improve"){
 if(!valid(today))throw new Error("Invalid campaign date");
 const status=statusFor(today,SPRING_START,SPRING_END);
 const cutoff=today<SPRING_END?today:SPRING_END;
 const days=new Map<string,Day>();
 const day=(date:string)=>{const prev=days.get(date);if(prev)return prev;const d={date,outdoor:false,simulator:false,trainingMinutes:0};days.set(date,d);return d;};
 for(const r of outdoor)if(within(r.played_at,SPRING_START,cutoff)&&(r.holes===9||r.holes===18))day(r.played_at).outdoor=true;
 for(const r of simulator)if(within(r.played_at,SPRING_START,cutoff)&&(r.holes===9||r.holes===18))day(r.played_at).simulator=true;
 // Daily receipts are reconciled against active training logs by buildTraining first.
 const trainingDates=new Set<string>();
 for(const r of training.daily){
  if(!within(r.practiced_at,SPRING_START,cutoff)||r.minutes===0)continue;
  if(trainingDates.has(r.practiced_at)||!Number.isInteger(r.minutes)||r.minutes<10||r.minutes>360)throw new Error("Invalid campaign training receipt");
  trainingDates.add(r.practiced_at);day(r.practiced_at).trainingMinutes=r.minutes;
 }
 const history=[...days.values()].sort(ordered);
 const weeks:WindowProgress[]=[];
 for(let start=SPRING_START,i=1;start<=SPRING_END;start=shift(start,7),i++){
  const end=shift(start,6)>SPRING_END?SPRING_END:shift(start,6);
  weeks.push(windowProgress(history,SPRING_VERSION+":week:"+i,"Week "+i,start,end,today,2,1,45));
 }
 const chapters=chapterNames.map((name,i)=>{
  const start="2027-0"+(i+1)+"-01",end=shift("2027-0"+(i+2)+"-01",-1);
  return windowProgress(history,SPRING_VERSION+":chapter:"+(i+1),name,start,end,today,6,3,120);
 });
 const completedWeeks=weeks.filter(w=>w.earnedAt!==null);
 const completedChapters=chapters.filter(w=>w.earnedAt!==null);
 const roundDays=history.filter(d=>d.outdoor||d.simulator);
 const practiceDays=history.filter(d=>d.trainingMinutes>0);
 const outdoorDays=history.filter(d=>d.outdoor);
 const simulatorDays=history.filter(d=>d.simulator);
 const trainingMinutes=history.reduce((sum,d)=>sum+d.trainingMinutes,0);
 const creditByEvent=new Map<string,OwnTourCredit>();
 for(const c of tourCredits.filter(c=>c.eventId&&valid(c.earnedAt)&&c.earnedAt>SPRING_START&&c.earnedAt<=today).sort((a,b)=>a.earnedAt.localeCompare(b.earnedAt)))if(!creditByEvent.has(c.eventId))creditByEvent.set(c.eventId,c);
 const validatedTourCredits=[...creditByEvent.values()];
 const weekDates=completedWeeks.map(w=>w.earnedAt!).sort(),chapterDates=completedChapters.map(c=>c.earnedAt!).sort();
 const trophies:Trophy[]=[];
 function trophy(key:string,title:string,description:string,symbol:string,dates:string[],target:number,optional=false){
  trophies.push({key:SPRING_VERSION+":trophy:"+key,title,description,symbol,current:Math.min(dates.length,target),target,earnedAt:dates[target-1]??null,optional});
 }
 trophy("first","First Step","Record one active golf day.","✦",history.map(d=>d.date),1);
 trophy("rhythm","Winter Rhythm","Complete three weekly objectives.","◈",weekDates,3);
 trophy("commitment","Season Regular","Complete six weekly objectives.","◆",weekDates,6);
 trophy("days","24-Day Club","Play or train on 24 distinct dates.","✹",history.map(d=>d.date),24);
 trophy("practice","Practice Specialist","Train on ten distinct dates.","◎",practiceDays.map(d=>d.date),10,true);
 trophy("play","Playing Regular","Record rounds on eight distinct dates.","⚑",roundDays.map(d=>d.date),8,true);
 trophy("dual","All-Season Golfer","Record an outdoor round and a simulator round.","◉",[outdoorDays[0]?.date,simulatorDays[0]?.date].filter((d):d is string=>!!d).sort(),2,true);
 trophy("tour","Winter Tour Debut","Finish a reviewed, finalized Winter Tour event.","🏆",validatedTourCredits.map(c=>c.earnedAt),1,true);
 trophy("finish","Road to Spring Finisher","Complete all three monthly chapters.","♛",chapterDates,3);
 const currentWeek=weeks.find(w=>w.status==="active")??null;
 const currentChapter=chapters.find(c=>c.status==="active")??null;
 const nextChapter=chapters.find(c=>c.status==="upcoming")??null;
 const earned=trophies.filter(t=>t.earnedAt!==null);
 const nextTrophy=trophies.find(t=>!t.optional&&!t.earnedAt)??null;
 const titleLadder=buildSpringTitles(history.map(d=>d.date),weekDates,chapterDates);
 const notices:ProgressNotice[]=[
  ...titleLadder.titles.filter(t=>t.earnedAt).map(t=>({key:t.key,kind:"campaign" as const,title:t.title+" unlocked",detail:"Road to Spring season title · cosmetic collectible",icon:t.symbol,roundId:t.key,date:t.earnedAt!})),
  ...completedWeeks.map(w=>({key:w.key,kind:"campaign" as const,title:"Road to Spring · "+w.name+" complete",detail:"Weekly stamp earned.",icon:"✦",roundId:w.key,date:w.earnedAt!})),
  ...completedChapters.map(c=>({key:c.key,kind:"campaign" as const,title:c.name+" complete",detail:"Road to Spring monthly chapter earned.",icon:"◈",roundId:c.key,date:c.earnedAt!})),
  ...earned.map(t=>({key:t.key,kind:"campaign" as const,title:t.title+" unlocked",detail:"Road to Spring collectible · "+t.description,icon:t.symbol,roundId:t.key,date:t.earnedAt!})),
 ].sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
 const recommend=()=>{
  if(status==="upcoming")return {title:"Get your baseline ready",detail:"Log practice now to start building your career. Season credit begins January 1.",anchor:"training-log",label:"Log practice"};
  if(status==="ended")return {title:"Review your season",detail:"Your collection stays in your career. Keep playing and training beyond the campaign.",anchor:"road-to-spring-trophies",label:"View collection"};
  const w=currentWeek!;
  if(w.earnedAt){
   if(currentChapter&&!currentChapter.earnedAt)return {title:"Work toward your monthly chapter",detail:"This week's stamp is earned. Build toward six active days this month, plus three round days or 120 training minutes.",anchor:"road-to-spring-chapters",label:"View chapter"};
   return {title:"Keep the momentum",detail:"You've earned this week's stamp and this month's chapter. Return for the next objective, or focus on your personal records.",anchor:"personal-records",label:"View records"};
  }
  if(w.activeDays>=w.dayTarget&&w.roundDays<w.roundTarget&&w.trainingMinutes<w.minuteTarget)return {title:"Finish your weekly objective",detail:"Log a round on any day this week, or complete "+(w.minuteTarget-w.trainingMinutes)+" more training minutes (subject to log limits).",anchor:"training-log",label:"Log training"};
  if(w.activeDays>0&&w.activeDays<w.dayTarget&&history.some(d=>d.date===today))return {title:"One more active day",detail:"You've logged golf today. Return another day before the weekly deadline. Extra same-day activity won't add another day.",anchor:"road-to-spring-week",label:"View weekly goal"};
  return focus==="explore"?{title:"Play somewhere new",detail:"Record an outdoor or simulator round on a new date. A familiar course works for the weekly goal too.",anchor:"staging-submit",label:"Log round"}:
   focus==="consistency"?{title:"Build a two-day routine",detail:"Play or train today, then return for another active date. Either environment counts.",anchor:"training-log",label:"Log training"}:
    {title:"Make time for a focused drill",detail:"Log a practice session or a round on a new date. For the weekly training path, work toward 45 total minutes.",anchor:"training-log",label:"Choose a drill"};
 };
 return {titleLadder,version:SPRING_VERSION,start:SPRING_START,end:SPRING_END,status,today,activeDays:history.length,roundDays:roundDays.length,practiceDays:practiceDays.length,outdoorDays:outdoorDays.length,simulatorDays:simulatorDays.length,trainingMinutes,tourStarts:validatedTourCredits.length,weeks,chapters,currentWeek,currentChapter,nextChapter,completedWeeks:completedWeeks.length,completedChapters:completedChapters.length,trophies,earned,nextTrophy,notices,recommendation:recommend()};
}
export type RoadToSpring=ReturnType<typeof buildRoadToSpring>;
export type RoadWindow=WindowProgress;
export type RoadTrophy=Trophy;
