// Training v1. All logs are self-reported; never mix with round, competition or handicap data.
import type { ProgressNotice } from "../career-preview/engagement";
export const TRAINING_VERSION="career-training-v1";
export const TRAINING_START="2026-12-29";
export const TRAINING_DAILY_XP_CAP=60;
export const TRAINING_DAILY_MINUTE_CAP=360;
export const TRAINING_PLATFORMS=["Pureplay","GSPro","Trackman","Foresight / FSX","E6 Connect","Other"] as const;
export const TRAINING_DRILLS=[
 {key:"general",title:"Open practice",skill:"Fundamentals",symbol:"◎",scored:false,description:"Work on a specific skill. Record your focused minutes and optionally note what you practiced."},
 {key:"putt_6ft",title:"The six-foot circle",skill:"Putting",symbol:"◉",scored:true,description:"Take 10 putts from 6 feet on a consistent surface. Count the putts holed."},
 {key:"chip_15yd",title:"Chip & stop",skill:"Short game",symbol:"◈",scored:true,description:"Hit 10 chips from 15 yards. Count balls finishing within 6 feet of the hole."},
 {key:"wedge_50yd",title:"Wedge window",skill:"Wedges",symbol:"◇",scored:true,description:"Hit 10 shots toward a 50-yard target. Count balls finishing within 10 yards of the target."},
 {key:"approach_100yd",title:"Find the green",skill:"Approaches",symbol:"⊕",scored:true,description:"Hit 10 approaches toward a 100-yard target. Count balls finishing within 15 yards of the target."},
 {key:"drive_corridor",title:"Fairway finder",skill:"Driving",symbol:"↗",scored:true,description:"Hit 10 drives at a target line. Count balls finishing within a 30-yard-wide corridor centered on the line."},
] as const;
export type TrainingDrill=typeof TRAINING_DRILLS[number];
export type TrainingInput={practiced_at:string;environment:"real"|"simulator";platform:string;drill_key:TrainingDrill["key"];minutes:number;successes:number|null;setup:string;notes:string};
export type TrainingSession=TrainingInput&{id:string;created_at:string};
export type TrainingDaily={practiced_at:string;minutes:number;xp:number;rule_version:string};
export type TrainingGoal={key:string;title:string;unit:"days"|"minutes"|"drills";current:number;target:number;earnedAt:string|null;sourceId:string|null;period:string};
const dateValid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
const dateShift=(s:string,n:number)=>new Date(Date.parse(s+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
const weekStart=(d:string)=>dateShift(d,-(new Date(d+"T00:00:00Z").getUTCDay()+6)%7);
const monthStart=(d:string)=>d.slice(0,7)+"-01";
const quarterStart=(d:string)=>d.slice(0,4)+"-"+String(Math.floor((Number(d.slice(5,7))-1)/3)*3+1).padStart(2,"0")+"-01";
const fmtQuarter=(d:string)=>["Winter","Spring","Summer","Fall"][(Number(d.slice(5,7))-1)/3]+" "+d.slice(0,4);
const nextMonth=(d:string,n:number)=>new Date(Date.UTC(Number(d.slice(0,4)),Number(d.slice(5,7))-1+n,1)).toISOString().slice(0,10);
const drillByKey=(k:string)=>TRAINING_DRILLS.find(d=>d.key===k);
const clean=(v:string,max:number)=>v===v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
export function validTrainingInput(item:TrainingInput,today:string){
 const drill=drillByKey(item.drill_key);
 return !!drill&&dateValid(item.practiced_at)&&item.practiced_at>=TRAINING_START&&item.practiced_at<=today&&
 ((item.environment==="real"&&item.platform==="")||(item.environment==="simulator"&&TRAINING_PLATFORMS.some(p=>p===item.platform)))&&
 Number.isInteger(item.minutes)&&item.minutes>=10&&item.minutes<=120&&clean(item.setup,100)&&clean(item.notes,300)&&
 (drill.scored?item.setup.length>=2&&item.successes!==null&&Number.isInteger(item.successes)&&item.successes>=0&&item.successes<=10:item.successes===null);
}
export function parseTrainingInput(form:FormData,today:string):TrainingInput|null{
 const field=(k:string)=>String(form.get(k)??"").trim();
 const environment=field("environment"),drill_key=field("drill_key"),minutes=field("minutes"),successes=field("successes");
 if(!/^\d{1,3}$/.test(minutes)||successes!==""&&!/^\d{1,2}$/.test(successes))return null;
 const input:TrainingInput={practiced_at:field("practiced_at"),environment:environment as TrainingInput["environment"],platform:environment==="real"?"":field("platform"),drill_key:drill_key as TrainingInput["drill_key"],minutes:Number(minutes),successes:successes===""?null:Number(successes),setup:field("setup"),notes:field("notes")};
 return validTrainingInput(input,today)?input:null;
}
const chronological=(a:TrainingSession,b:TrainingSession)=>a.practiced_at.localeCompare(b.practiced_at)||a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id);
function goals(rows:TrainingSession[],period:string,keyPrefix:string,defs:ReadonlyArray<readonly [string,string,TrainingGoal["unit"],number]>):TrainingGoal[]{
 const days=new Set<string>(),drills=new Set<string>();let minutes=0;
 const result=defs.map(([key,title,unit,target])=>({key:TRAINING_VERSION+":"+keyPrefix+":"+key,title,unit,target,current:0,earnedAt:null as string|null,sourceId:null as string|null,period}));
 for(const r of rows){days.add(r.practiced_at);minutes+=r.minutes;if(r.successes!==null)drills.add(r.drill_key);
  for(const g of result){g.current=Math.min(g.target,g.unit==="days"?days.size:g.unit==="minutes"?minutes:drills.size);
   if(g.current===g.target&&!g.earnedAt){g.earnedAt=r.practiced_at;g.sourceId=r.id;}
  }
 }
 return result;
}
const LIFETIME=[["first","First Practice","days",1],["five_days","Range Regular","days",5],["twentyfive_days","Dedicated Golfer","days",25],["fifty_days","Practice Veteran","days",50],["ten_hours","Ten Hour Technician","minutes",600],["five_drills","Complete Toolkit","drills",5]] as const;
const WEEK=[["three_days","Three-day rhythm","days",3],["one_hour","Focused hour","minutes",60]] as const;
const MONTH=[["eight_days","Monthly grind","days",8],["four_hours","Four-hour club","minutes",240]] as const;
const SEASON=[["season_days","Season Discipline","days",12],["season_minutes","Season Technician","minutes",600]] as const;
export function buildTraining(sessions:readonly TrainingSession[],daily:readonly TrainingDaily[],today:string,pro:boolean){
 const rows=[...sessions].sort(chronological),ids=new Set<string>(),unique=new Set<string>(),totals=new Map<string,number>();
 for(const r of rows){
  const key=[r.practiced_at,r.environment,r.platform,r.drill_key].join("|");
  if(ids.has(r.id)||unique.has(key)||!validTrainingInput(r,today))throw new Error("Invalid training history");
  ids.add(r.id);unique.add(key);totals.set(r.practiced_at,(totals.get(r.practiced_at)??0)+r.minutes);
 }
 const persisted=new Set<string>();let xp=0;
 for(const d of daily){
  if(persisted.has(d.practiced_at)||!dateValid(d.practiced_at)||d.practiced_at<TRAINING_START||d.practiced_at>today||d.rule_version!==TRAINING_VERSION||d.minutes!==(totals.get(d.practiced_at)??0)||d.minutes>TRAINING_DAILY_MINUTE_CAP||d.xp!==Math.min(d.minutes,TRAINING_DAILY_XP_CAP))throw new Error("Training XP receipt mismatch");
  persisted.add(d.practiced_at);xp+=d.xp;
 }
 if([...totals.keys()].some(d=>!persisted.has(d)))throw new Error("Missing training XP receipt");
 const week=weekStart(today),month=monthStart(today),season=quarterStart(today);
 const lifetime=goals(rows,"Lifetime","lifetime",LIFETIME);
 function grouped(start:(d:string)=>string,current:string,period:string,defs:typeof WEEK|typeof MONTH|typeof SEASON){
  const map=new Map<string,TrainingSession[]>([[current,[]]]);
  for(const r of rows){const k=start(r.practiced_at),g=map.get(k)??[];g.push(r);map.set(k,g);}
  return [...map.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,g])=>({start:k,end:period==="Week"?dateShift(k,6):dateShift(nextMonth(k,period==="Month"?1:3),-1),name:period==="Season"?fmtQuarter(k):period,goals:goals(g,period,period.toLowerCase()+":"+k,defs)}));
 }
 const weeks=grouped(weekStart,week,"Week",WEEK),months=grouped(monthStart,month,"Month",MONTH),seasons=grouped(quarterStart,season,"Season",SEASON);
 const notices:ProgressNotice[]=[...lifetime,...weeks.flatMap(w=>w.goals),...months.flatMap(m=>m.goals),...seasons.flatMap(s=>s.goals)].flatMap(g=>g.earnedAt&&g.sourceId?[{key:"training:"+g.key,kind:"training" as const,title:g.title+" unlocked",detail:g.period+" training milestone · "+g.target+" "+g.unit,icon:"🎯",roundId:g.sourceId,date:g.earnedAt}]:[]).sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
 // Only compare self-reported results from identical drill, environment, platform and setup label.
 const groups=new Map<string,TrainingSession[]>();
 for(const r of rows){if(r.successes===null)continue;const key=JSON.stringify([r.drill_key,r.environment,r.platform,r.setup.toLowerCase()]);const g=groups.get(key)??[];g.push(r);groups.set(key,g);}
 const analytics=pro?[...groups.entries()].map(([key,g])=>({key,drill:g[0].drill_key,environment:g[0].environment,platform:g[0].platform,setup:g[0].setup,count:g.length,latest:g.at(-1)!.successes!,best:Math.max(...g.map(r=>r.successes!)),first:g[0].successes!,lastDate:g.at(-1)!.practiced_at,trend:g.slice(-6).map(r=>({date:r.practiced_at,hits:r.successes!}))})).sort((a,b)=>b.lastDate.localeCompare(a.lastDate)||a.key.localeCompare(b.key)):null;
 const trained=new Set(rows.filter(r=>r.successes!==null).map(r=>r.drill_key));
 const untried=TRAINING_DRILLS.find(d=>d.scored&&!trained.has(d.key));
 const weakest=analytics?.filter(a=>a.count>=2).sort((a,b)=>a.latest-b.latest||a.key.localeCompare(b.key))[0];
 const recommendation=weakest?{drill:weakest.drill,title:drillByKey(weakest.drill)!.title,detail:"Repeat your "+weakest.setup+" setup. Latest: "+weakest.latest+"/10. Use this as a personal benchmark, not a skill rating."}:untried?{drill:untried.key,title:untried.title,detail:"Establish a repeatable baseline for this skill."}:{drill:"general" as const,title:"Open practice",detail:"Focus on the part of your game you want to improve next."};
 const latest=[...rows].reverse();
 return {xp,days:totals.size,minutes:rows.reduce((s,r)=>s+r.minutes,0),count:rows.length,realMinutes:rows.filter(r=>r.environment==="real").reduce((s,r)=>s+r.minutes,0),simMinutes:rows.filter(r=>r.environment==="simulator").reduce((s,r)=>s+r.minutes,0),todayXP:daily.find(d=>d.practiced_at===today)?.xp??0,daily:[...daily].filter(d=>d.minutes>0).sort((a,b)=>b.practiced_at.localeCompare(a.practiced_at)),recent:latest,lifetime,week:weeks[0],month:months[0],seasons,notices,analytics,recommendation};
}
export type TrainingProgress=ReturnType<typeof buildTraining>;
