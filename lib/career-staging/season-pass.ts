// Versioned participation-only pass. Keep this independent of skill ratings and core XP.
export const SEASON_PASS_VERSION="career-season-pass-v1";
export const SEASON_PASS_START="2026-12-29";
export const SIM_PLATFORMS=["GSPro","Trackman","Foresight / FSX","E6 Connect","Pureplay","Other"] as const;
export const SIM_PUTTING=["manual","gimmes","auto","other"] as const;
export type SimulatorInput={platform:typeof SIM_PLATFORMS[number];course_name:string;tee_name:string;holes:9|18;segment:"front9"|"back9"|"other9"|"full18";score:number;par:number;played_at:string;putting:typeof SIM_PUTTING[number];mulligans:number;settings:string};
export type SimulatorRound=SimulatorInput&{id:string;pro_eligible:boolean};
export type PassOutdoorRound={id:string;played_at:string;holes:number;pro:boolean};
export type PassReward={key:string;season:string;track:"free"|"pro";target:number;title:string;emblem:string;earnedAt:string|null;sourceId:string|null;sourceMode:"outdoor"|"simulator"|null;progress:number};
export type PassPeriod={key:string;name:string;start:string;end:string;points:number;proPoints:number;outdoorDays:number;simulatorDays:number;rewards:PassReward[]};
const FREE=[{target:4,title:"Season Starter",emblem:"◈"},{target:12,title:"Fairway Regular",emblem:"✦"},{target:24,title:"Season Contender",emblem:"◆"},{target:48,title:"Season Veteran",emblem:"🏆"}] as const;
const PRO=[{target:8,title:"Clubhouse Select",emblem:"✧"},{target:20,title:"Season Pursuer",emblem:"◇"},{target:36,title:"Season Master",emblem:"✹"},{target:60,title:"Season Legend",emblem:"♛"}] as const;
const QUARTER_NAMES=["Winter","Spring","Summer","Fall"];
const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
export function parseSimulatorInput(form:FormData,today:string):SimulatorInput|null{
 const field=(name:string)=>String(form.get(name)??"").trim();
 const platform=field("platform"),course_name=field("course_name"),tee_name=field("tee_name"),segment=field("segment"),putting=field("putting"),settings=field("settings"),played_at=field("played_at");
 const holes=Number(field("holes")),score=Number(field("score")),par=Number(field("par")),mulligans=Number(field("mulligans"));
 const text=(value:string,min:number,max:number)=>value.length>=min&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
 if(!SIM_PLATFORMS.includes(platform as SimulatorInput["platform"])||!SIM_PUTTING.includes(putting as SimulatorInput["putting"])||!text(course_name,2,100)||!text(tee_name,1,60)||!text(settings,0,160)||
 !validDate(played_at)||played_at>today||played_at<"1900-01-01"||![9,18].includes(holes)||!["front9","back9","other9","full18"].includes(segment)||(holes===18)!==(segment==="full18")||
 !/^\d{1,3}$/.test(field("score"))||score<holes||score>holes*20||!/^\d{1,3}$/.test(field("par"))||par<holes*3||par>holes*5||!/^\d{1,2}$/.test(field("mulligans"))||mulligans<0||mulligans>holes)return null;
 return {platform:platform as SimulatorInput["platform"],course_name,tee_name,holes:holes as 9|18,segment:segment as SimulatorInput["segment"],score,par,played_at,putting:putting as SimulatorInput["putting"],mulligans,settings};
}
function period(date:string){
 const d=new Date(date+"T00:00:00Z"),q=Math.floor(d.getUTCMonth()/3);const year=d.getUTCFullYear();
 const start=new Date(Date.UTC(year,q*3,1)).toISOString().slice(0,10);
 return {key:start,name:QUARTER_NAMES[q]+" "+year,start,end:new Date(Date.UTC(year,q*3+3,0)).toISOString().slice(0,10)};
}
type Entry={id:string;date:string;mode:"outdoor"|"simulator";weight:number;pro:boolean};
function bestPerDay(entries:Entry[]){
 const days=new Map<string,Entry>();
 for(const e of entries){const previous=days.get(e.date);if(!previous||e.weight>previous.weight||(e.weight===previous.weight&&(e.mode==="outdoor"&&previous.mode==="simulator"||e.mode===previous.mode&&e.id<previous.id)))days.set(e.date,e);}
 return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function buildSeasonPass(outdoor:readonly PassOutdoorRound[],simulator:readonly SimulatorRound[],today:string,selectedKey:string|null){
 const entries:Entry[]=[...outdoor.filter(r=>r.holes===9||r.holes===18).map(r=>({id:r.id,date:r.played_at,mode:"outdoor" as const,weight:r.holes===18?4:2,pro:r.pro})),...simulator.map(r=>({id:r.id,date:r.played_at,mode:"simulator" as const,weight:r.holes===18?2:1,pro:r.pro_eligible}))].filter(e=>e.date>=SEASON_PASS_START&&e.date<=today&&validDate(e.date));
 const periods=new Map<string,Entry[]>();periods.set(period(today).key,[]);
 for(const e of entries){const key=period(e.date).key;const list=periods.get(key)??[];list.push(e);periods.set(key,list);}
 const seasons:PassPeriod[]=[...periods].map(([key,list])=>{
  const p=period(key),daily=bestPerDay(list),premium=bestPerDay(list.filter(e=>e.pro));
  function track(which:"free"|"pro",days:Entry[],defs:typeof FREE|typeof PRO){
   let cumulative=0;const milestones=defs.map(d=>({...d,earnedAt:null as string|null,sourceId:null as string|null,sourceMode:null as Entry["mode"]|null}));
   for(const day of days){cumulative+=day.weight;for(const m of milestones)if(m.earnedAt===null&&cumulative>=m.target){m.earnedAt=day.date;m.sourceId=day.id;m.sourceMode=day.mode;}}
   return {points:cumulative,rewards:milestones.map(m=>({...m,key:SEASON_PASS_VERSION+":"+key+":"+which+":"+m.target,season:p.name,track:which,progress:Math.min(m.target,cumulative)}))};
  }
  const free=track("free",daily,FREE),pro=track("pro",premium,PRO);
  return {...p,points:free.points,proPoints:pro.points,outdoorDays:daily.filter(d=>d.mode==="outdoor").length,simulatorDays:daily.filter(d=>d.mode==="simulator").length,rewards:[...free.rewards,...pro.rewards]};
 }).sort((a,b)=>b.start.localeCompare(a.start));
 const earned=seasons.flatMap(s=>s.rewards.filter(r=>r.earnedAt!==null)).sort((a,b)=>b.earnedAt!.localeCompare(a.earnedAt!)||b.target-a.target||a.key.localeCompare(b.key));
 return {current:seasons[0],seasons,earned,equipped:earned.find(r=>r.key===selectedKey)??null};
}
export type SeasonPass=ReturnType<typeof buildSeasonPass>;
export function simulatorHistory(cards:readonly SimulatorRound[]){
 const recent=[...cards].sort((a,b)=>b.played_at.localeCompare(a.played_at)||a.id.localeCompare(b.id));
 // Gross-score comparisons only within matching self-reported setups, never an official rating.
 const groups=new Map<string,SimulatorRound[]>();
 for(const c of recent){if(c.platform==="Other"||c.mulligans!==0||c.putting==="other"||!c.settings)continue;
  const key=JSON.stringify([c.platform,c.course_name.toLowerCase(),c.tee_name.toLowerCase(),c.holes,c.segment,c.par,c.putting,c.settings.toLowerCase()]);
  const group=groups.get(key)??[];group.push(c);groups.set(key,group);
 }
 const records=[...groups.entries()].filter(([,g])=>g.length>=2).map(([key,g])=>({key,latest:g[0],best:g.reduce((min,c)=>Math.min(min,c.score),g[0].score),rounds:g.length}));
 return {recent:recent.slice(0,30),count:recent.length,nine:recent.filter(r=>r.holes===9).length,platformCount:new Set(recent.map(r=>r.platform)).size,records:records.slice(0,12)};
}
export type SimulatorHistory=ReturnType<typeof simulatorHistory>;
