import type { ProgressNotice } from "../career-preview/engagement";
import { isDateOnly } from "../career-preview/snapshot";
import { parseSimulatorInput, type SimulatorRound } from "./season-pass";

// Version 1 settlement rules. Preview replays cards; staging verifies stored append-only events.
// No mutation of profile XP or outdoor award receipts.
export const SIM_XP_VERSION = "career-simulator-xp-v1";
export const SIM_XP_START = "2026-12-29";
export const SIM_XP_9 = 50;
export const SIM_XP_18 = 100;
const LEVELS = [
 {xp:0,title:"Indoor Rookie"},{xp:100,title:"Virtual Starter"},{xp:300,title:"Range Regular"},
 {xp:600,title:"Indoor Contender"},{xp:1000,title:"Simulator Specialist"},{xp:1500,title:"Winter Warrior"},
 {xp:2200,title:"Virtual Veteran"},{xp:3200,title:"Indoor Elite"},{xp:4500,title:"Simulator Master"},
 {xp:6000,title:"Simulator Legend"},
] as const;
const shift=(date:string,offset:number)=>new Date(Date.parse(date+"T00:00:00Z")+offset*86400000).toISOString().slice(0,10);
const monday=(date:string)=>shift(date,-((new Date(date+"T00:00:00Z").getUTCDay()+6)%7));
const month=(date:string)=>date.slice(0,7)+"-01";
export type SimulatorXPEvent={played_at:string;revision:number;rule_version:string;before_xp:number;after_xp:number;delta_xp:number;previous_round_id:string|null;source_round_id:string|null;trigger_round_id:string|null;reason:"backfill"|"card_saved"|"card_voided"|"card_deleted";created_at:string};
type DailyCredit={key:string;date:string;xp:number;roundId:string;holes:9|18};
type Challenge={key:string;title:string;description:string;scope:"Lifetime"|"Weekly"|"Monthly";current:number;target:number;earnedAt:string|null;roundId:string|null};
function validate(card:SimulatorRound,today:string){
 const form=new FormData();
 const fields=["platform","course_name","tee_name","holes","segment","score","par","played_at","putting","mulligans","settings"] as const;
 for(const field of fields)form.set(field,String(card[field]??""));
 return card.id && parseSimulatorInput(form,today)!==null;
}
// The RPC returns cards and receipt events in one MVCC snapshot. Validate the entire
// receipt chain and reconcile it with the frozen v1 rule, never silently fall back to replay.
export function verifySimulatorXPEvents(events:readonly SimulatorXPEvent[],expected:readonly DailyCredit[],today:string){
 const fail=()=>{throw new Error("Invalid saved simulator XP ledger");};
 const latest=new Map<string,SimulatorXPEvent>();
 const ordered=[...events].sort((a,b)=>a.played_at.localeCompare(b.played_at)||a.revision-b.revision);
 for(const e of ordered){
  if(!isDateOnly(e.played_at)||e.played_at<SIM_XP_START||e.played_at>today||e.rule_version!==SIM_XP_VERSION||!Number.isFinite(Date.parse(e.created_at)))fail();
  if(![0,50,100].includes(e.before_xp)||![0,50,100].includes(e.after_xp)||e.delta_xp!==e.after_xp-e.before_xp)fail();
  if(!["backfill","card_saved","card_voided","card_deleted"].includes(e.reason)||(e.reason==="backfill")!==(e.trigger_round_id===null))fail();
  if((e.before_xp===0)!==(e.previous_round_id===null)||(e.after_xp===0)!==(e.source_round_id===null))fail();
  const prior=latest.get(e.played_at);
  if(e.revision!==(prior?.revision??0)+1||e.before_xp!==(prior?.after_xp??0)||e.previous_round_id!==(prior?.source_round_id??null))fail();
  if(e.reason==="backfill"&&(e.revision!==1||e.after_xp===0))fail();
  if(e.before_xp===e.after_xp&&e.previous_round_id===e.source_round_id)fail();
  latest.set(e.played_at,e);
 }
 const active=[...latest.values()].filter(e=>e.after_xp>0);
 if(active.length!==expected.length)fail();
 const ledger:DailyCredit[]=expected.map(d=>{
  const e=latest.get(d.date);
  if(!e||e.after_xp!==d.xp||e.source_round_id!==d.roundId)throw new Error("Saved simulator credit does not match active cards");
  return {...d,xp:e.after_xp,roundId:e.source_round_id};
 });
 const xp=ordered.reduce((sum,e)=>sum+e.delta_xp,0);
 if(xp!==ledger.reduce((sum,e)=>sum+e.xp,0))fail();
 return {ledger,xp,events:ordered,source:"saved" as const};
}
export function buildSimulatorProgression(cards:readonly SimulatorRound[],today:string,savedEvents?:readonly SimulatorXPEvent[]){
 if(!isDateOnly(today))throw new Error("Invalid simulator progression date");
 const seen=new Set<string>(),daily=new Map<string,DailyCredit>();
 const normalized=[...cards].sort((a,b)=>a.played_at.localeCompare(b.played_at)||a.id.localeCompare(b.id));
 // Malformed/future active histories must fail closed, never produce a partial balance.
 for(const r of normalized){
  if(seen.has(r.id)||!validate(r,today))throw new Error("Invalid simulator history");
  seen.add(r.id);
  if(r.played_at<SIM_XP_START)continue;
  const value=r.holes===18?SIM_XP_18:SIM_XP_9;
  const previous=daily.get(r.played_at);
  if(!previous||value>previous.xp)daily.set(r.played_at,{key:SIM_XP_VERSION+":day:"+r.played_at,date:r.played_at,xp:value,roundId:r.id,holes:r.holes});
 }
 const expected=[...daily.values()].sort((a,b)=>a.date.localeCompare(b.date));
 const settlement=savedEvents===undefined?{ledger:expected,xp:expected.reduce((sum,credit)=>sum+credit.xp,0),events:[] as SimulatorXPEvent[],source:"preview" as const}:verifySimulatorXPEvents(savedEvents,expected,today);
 const {ledger,xp}=settlement;
 const index=LEVELS.findLastIndex(l=>l.xp<=xp);
 const level={number:index+1,title:LEVELS[index].title,start:LEVELS[index].xp,next:LEVELS[index+1]?.xp??null,nextTitle:LEVELS[index+1]?.title??null};
 const milestones:Challenge[]=[];
 const add=(scope:Challenge["scope"],period:string,key:string,title:string,description:string,entries:DailyCredit[],target:number)=>{
   const source=entries[target-1];
   milestones.push({key:SIM_XP_VERSION+":"+period+":"+key,title,description,scope,current:Math.min(entries.length,target),target,earnedAt:source?.date??null,roundId:source?.roundId??null});
 };
 add("Lifetime","lifetime","first","First Virtual Tee","Record your first simulator playing date.",ledger,1);
 add("Lifetime","lifetime","five","Indoor Regular","Play on five different simulator dates.",ledger,5);
 add("Lifetime","lifetime","fifteen","Winter Grinder","Play on 15 different simulator dates.",ledger,15);
 add("Lifetime","lifetime","thirty","Simulator Veteran","Play on 30 different simulator dates.",ledger,30);
 add("Lifetime","lifetime","full18","Full Course Specialist","Play 18 holes on ten distinct dates.",ledger.filter(d=>d.holes===18),10);
 // Keep prior completed weeks/months as collectibles and notices, show current goals even empty.
 const weekKeys=[...new Set([monday(today),...ledger.map(d=>monday(d.date))])].sort();
 const monthKeys=[...new Set([month(today),...ledger.map(d=>month(d.date))])].sort();
 for(const key of weekKeys)add("Weekly","week:"+key,"rhythm","Indoor Rhythm","Play two separate simulator dates in the Monday–Sunday week.",ledger.filter(d=>monday(d.date)===key),2);
 for(const key of monthKeys)add("Monthly","month:"+key,"grind","Monthly Simulator Grind","Play six separate simulator dates in this calendar month.",ledger.filter(d=>month(d.date)===key),6);
 const current=milestones.filter(m=>m.scope==="Lifetime"||m.key.includes(":week:"+monday(today)+":")||m.key.includes(":month:"+month(today)+":"));
 const earned=milestones.filter(m=>m.earnedAt!==null).sort((a,b)=>b.earnedAt!.localeCompare(a.earnedAt!)||a.key.localeCompare(b.key));
 const notices:ProgressNotice[]=earned.map(m=>({key:m.key,kind:"simulator",title:m.title+" unlocked",detail:m.description+" · Cosmetic simulator milestone.",icon:"▣",roundId:m.roundId!,date:m.earnedAt!}));
 // Level notices use threshold rather than a mutable rank assignment.
 let total=0,priorLevel=0;
 for(const d of ledger){
  total+=d.xp;
  const nextLevel=LEVELS.findLastIndex(l=>l.xp<=total);
  for(let i=priorLevel+1;i<=nextLevel;i++)notices.push({key:SIM_XP_VERSION+":level:"+(i+1),kind:"simulator",title:"Simulator Level "+(i+1)+" reached",detail:LEVELS[i].title+" · "+LEVELS[i].xp.toLocaleString("en-US")+" Simulator XP",icon:"▣",roundId:d.roundId,date:d.date});
  priorLevel=nextLevel;
 }
 notices.sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
 return {version:SIM_XP_VERSION,xp,days:ledger.length,ledger,level,levels:LEVELS,current,earned,notices,settlementSource:settlement.source,events:settlement.events};
}
export type SimulatorProgression=ReturnType<typeof buildSimulatorProgression>;
