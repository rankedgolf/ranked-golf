import type { TourFinalization, TourResult } from "./winter-tour";
import type { SimulatorRound } from "./season-pass";

export const SIM_RATING_VERSION = "sim-setup-par-v1";
export const SIM_RATING_WINDOW = 10;
export const SIM_RATING_MIN_ESTABLISHED = 5;
export type SimEvent = {id:string;title:string;platform:string;course_name:string;tee_name:string;holes:9|18;segment:string;par:number;ruleset:string;start_date:string;end_date:string;fixture:boolean;tour_kind:"regular"|"major"|null;tour_year:number|null};
export type SimEntry = {id:string;event_id:string;player_alias:string;status:"registered"|"pending"|"approved"|"rejected";score:number|null;played_at:string|null;evidence:string|null;review_note:string|null};
export type SimStanding = {entry_id:string;event_id:string;player_alias:string;score:number;played_at:string};
export type SimCompetition = {events:SimEvent[];entries:SimEntry[];standings:SimStanding[];pending:SimEntry[];tourFinalizations:TourFinalization[];tourResults:TourResult[];reviewer:boolean;clubUrl:string|null;ratings:SimRating[];badges:SimBadge[]};

const normalize=(v:string)=>v.trim().toLowerCase();
export function simSetupKey(c:SimulatorRound):string|null {
  if(c.platform==="Other"||c.putting==="other"||c.mulligans!==0||!c.settings.trim()||c.segment==="other9")return null;
  if(![9,18].includes(c.holes)||!Number.isInteger(c.score)||!Number.isInteger(c.par)||c.score<c.holes||c.score>c.holes*20||c.par<c.holes*3||c.par>c.holes*5)return null;
  return JSON.stringify([c.platform,normalize(c.course_name),normalize(c.tee_name),c.holes,c.segment,c.par,c.putting,normalize(c.settings)]);
}
export type SimRating = {key:string;platform:string;course:string;tee:string;holes:number;segment:string;putting:string;conditions:string;par:number;rating:number;latestRating:number;bestRating:number;count:number;counting:number;provisional:boolean;latestDate:string;latestId:string};
export function buildSimulatorRatings(cards:readonly SimulatorRound[],today:string):SimRating[]{
  const groups=new Map<string,SimulatorRound[]>();
  for(const card of cards){
    const key=simSetupKey(card);
    if(key===null||card.played_at>today)continue;
    const group=groups.get(key)??[];
    group.push(card);groups.set(key,group);
  }
  return [...groups.entries()].map(([key,group])=>{
    const sorted=[...group].sort((a,b)=>b.played_at.localeCompare(a.played_at)||a.id.localeCompare(b.id));
    const latest=sorted[0],recent=sorted.slice(0,SIM_RATING_WINDOW);
    const rating=(r:SimulatorRound)=>100-(r.score-r.par);
    return {key,platform:latest.platform,course:latest.course_name,tee:latest.tee_name,holes:latest.holes,segment:latest.segment,putting:latest.putting,conditions:latest.settings,par:latest.par,rating:recent.reduce((s,r)=>s+rating(r),0)/recent.length,latestRating:rating(latest),bestRating:Math.max(...sorted.map(rating)),count:sorted.length,counting:recent.length,provisional:sorted.length<SIM_RATING_MIN_ESTABLISHED,latestDate:latest.played_at,latestId:latest.id};
  }).sort((a,b)=>b.latestDate.localeCompare(a.latestDate)||a.key.localeCompare(b.key));
}
export type SimBadge={key:string;title:string;emblem:string;description:string;progress:number;target:number;earned:boolean};
export function buildSimulatorBadges(cards:readonly SimulatorRound[],ratings:readonly SimRating[],entries:readonly SimEntry[],today:string):SimBadge[]{
  const active=cards.filter(c=>c.played_at<=today);
  const days=new Set(active.map(c=>c.played_at)).size;
  const courses=new Set(active.map(c=>normalize(c.course_name))).size;
  const clean=active.filter(c=>simSetupKey(c)!==null);
  const definitions:[string,string,string,string,number,number][]=[
    ["first","Indoor Debut","⛳","Log your first simulator round.",active.length,1],
    ["pureplay","Pureplay Pioneer","◈","Log your first Pureplay round.",active.filter(c=>c.platform==="Pureplay").length,1],
    ["five_days","Winter Warrior","❄","Play on five different days.",days,5],
    ["ten_days","Indoor Regular","✦","Play on ten different days.",days,10],
    ["explorer","Virtual Explorer","🌎","Play three different named virtual courses.",courses,3],
    ["clean_card","Clean Card","✓","Log a matching-ready setup with no mulligans.",clean.length,1],
    ["even_par","Virtual Even Par","◎","Log an eligible 18-hole round at par or better.",clean.filter(c=>c.holes===18&&c.score<=c.par).length,1],
    ["established","Setup Specialist","◆","Establish a rating with five rounds on one setup.",Math.max(0,...ratings.map(r=>r.count)),5],
    ["compete","Virtual Competitor","🏆","Have your first simulator event result approved.",entries.filter(e=>e.status==="approved").length,1],
    ["tour_regular","Tour Regular","◇","Complete three reviewed simulator events.",entries.filter(e=>e.status==="approved").length,3],
  ];
  return definitions.map(([key,title,emblem,description,value,target])=>({key:"sim-badge-v1:"+key,title,emblem,description,progress:Math.min(value,target),target,earned:value>=target}));
}
export function eventPhase(event:SimEvent,today:string,entry?:SimEntry):"upcoming"|"open"|"closed" {
  if(today>event.end_date)return "closed";
  if(today<event.start_date)return "upcoming";
  // A player registered after the event begins may still enter, but only play from registration onward (DB gate).
  void entry;
  return "open";
}
export function rankSimStandings(rows:readonly SimStanding[],eventId:string){
  const sorted=rows.filter(r=>r.event_id===eventId).sort((a,b)=>a.score-b.score||a.entry_id.localeCompare(b.entry_id));
  return sorted.map((r,i)=>({...r,rank:i>0&&r.score===sorted[i-1].score?1+sorted.findIndex(x=>x.score===r.score):i+1}));
}
export function safeClubUrl(value:string|undefined):string|null{
  if(!value)return null;
  try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}
}

// User-supplied Ranked Golf club page. Used only by the gated staging experience.
// A club link opens Pureplay; it is not an API token or a registration confirmation.
export const RANKED_GOLF_PUREPLAY_CLUB_URL = "https://my.pureplaygolf.com/play/clubs/01a2c4a3-5f52-7dbd-afa0-dff434429bbb";
export function configuredPureplayClubUrl(value:string|undefined):string|null {
  const candidate=safeClubUrl(value?.trim()||RANKED_GOLF_PUREPLAY_CLUB_URL);
  if(!candidate)return null;
  const url=new URL(candidate);
  return url.hostname==="my.pureplaygolf.com"&&url.port===""&&/^\/play\/clubs\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(url.pathname)?url.href:null;
}
