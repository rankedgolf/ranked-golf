// Read-only season aggregation. Awarded points are frozen by the staging DB at finalization.
import type { SimEvent, SimEntry } from "./simulator-competition";

export const WINTER_TOUR_POINTS=[100,80,60,50,40,30,25,20,15,10] as const;
export const WINTER_MAJOR_MULTIPLIER=1.5;
export type TourFinalization={event_id:string;finalized_at:string};
export type TourResult={entry_id:string;event_id:string;tour_year:number;player_id:string;player_alias:string;score:number;finish:number;field_size:number;points:number};
export type TourPlayer={playerId:string;alias:string;points:number;starts:number;competitiveStarts:number;wins:number;majorWins:number;topFive:number;winRate:number|null;rank:number;mine:boolean};
export type TourEventSummary={event:SimEvent;status:"upcoming"|"open"|"awaiting"|"final";results:TourResult[];ownEntry:SimEntry|null;ownResult:TourResult|null};
export type TourBadge={key:string;title:string;description:string;current:number;target:number;earned:boolean};

export function currentWinterYear(today:string) {
 const year=Number(today.slice(0,4)),month=Number(today.slice(5,7));
 return month>=10?year+1:year;
}
export function tourEventEligible(platform:string,holes:number,start:string,end:string){
 return platform==="Pureplay"&&holes===18&&start.slice(0,4)===end.slice(0,4)&&start>=start.slice(0,4)+"-01-01"&&end<=end.slice(0,4)+"-03-31"&&end>=start;
}
export function formatTourPoints(points:number){return points.toLocaleString("en-US",{maximumFractionDigits:1});}
export function winterTourYears(events:readonly SimEvent[],today:string){
 return [...new Set([currentWinterYear(today),...events.filter(e=>!e.fixture&&e.tour_kind&&e.tour_year).map(e=>e.tour_year!)])].sort((a,b)=>b-a);
}
export function buildWinterTour(events:readonly SimEvent[],finalizations:readonly TourFinalization[],results:readonly TourResult[],entries:readonly SimEntry[],year:number,today:string){
 const selected=events.filter(e=>!e.fixture&&e.tour_kind&&e.tour_year===year&&e.segment==="full18"&&tourEventEligible(e.platform,e.holes,e.start_date,e.end_date)).sort((a,b)=>a.start_date.localeCompare(b.start_date)||a.id.localeCompare(b.id));
 const completed=new Set(finalizations.map(f=>f.event_id));
 const owned=new Set(entries.filter(e=>e.status==="approved").map(e=>e.id));
 const people=new Map<string,Omit<TourPlayer,"rank"|"winRate">>();
 const used=new Set<string>();
 const summaries:TourEventSummary[]=selected.map(event=>{
  const final=completed.has(event.id)&&today>event.end_date;
  const status=final?"final":today<event.start_date?"upcoming":today>event.end_date?"awaiting":"open";
  // Pending/rejected cards, recreational play and other events never enter the tour aggregate.
  const eventResults=final?results.filter(r=>r.event_id===event.id&&r.tour_year===year).sort((a,b)=>a.finish-b.finish||a.player_alias.localeCompare(b.player_alias)||a.player_id.localeCompare(b.player_id)):[];
  for(const row of eventResults){
   const key=row.event_id+":"+row.player_id,points=Number(row.points);
   if(used.has(key)||!Number.isFinite(points)||points<0||!Number.isInteger(row.finish)||!Number.isInteger(row.field_size)||row.finish<1||row.finish>row.field_size)throw new Error("Invalid finalized tour result");
   used.add(key);
   const p=people.get(row.player_id)??{playerId:row.player_id,alias:row.player_alias,points:0,starts:0,competitiveStarts:0,wins:0,majorWins:0,topFive:0,mine:false};
   p.points+=points;p.starts++;
   if(row.field_size>=2){p.competitiveStarts++;if(row.finish===1){p.wins++;if(event.tour_kind==="major")p.majorWins++;}}
   if(row.field_size>=5&&row.finish<=5)p.topFive++;
   if(owned.has(row.entry_id))p.mine=true;
   people.set(row.player_id,p);
  }
  return {event,status,results:eventResults,ownEntry:entries.find(e=>e.event_id===event.id)??null,ownResult:eventResults.find(r=>owned.has(r.entry_id))??null};
 });
 const ordered=[...people.values()].sort((a,b)=>b.points-a.points||a.alias.localeCompare(b.alias)||a.playerId.localeCompare(b.playerId));
 let rank=0;
 const standings:TourPlayer[]=ordered.map((p,i)=>{if(i===0||p.points!==ordered[i-1].points)rank=i+1;return {...p,rank,winRate:p.competitiveStarts?100*p.wins/p.competitiveStarts:null};});
 const me=standings.find(p=>p.mine)??null;
 const badgeDefs:[string,string,string,number,number][]=[
  ["debut","Winter Tour Debut","Finish a finalized tour event.",me?.starts??0,1],
  ["regular","Tour Regular","Finish three finalized tour events.",me?.starts??0,3],
  ["win","First Tour Victory","Share or win first place in a field of at least two.",me?.wins??0,1],
  ["major","Major Moment","Share or win first place in a major with at least two players.",me?.majorWins??0,1],
  ["points","250 Club","Earn 250 Winter Tour points.",me?.points??0,250],
 ];
 const badges:TourBadge[]=badgeDefs.map(([key,title,description,value,target])=>({key:"winter-"+year+":"+key,title,description,current:Math.min(value,target),target,earned:value>=target}));
 return {year,standings,me,badges,events:summaries,finalized:summaries.filter(e=>e.status==="final").length,awaiting:summaries.filter(e=>e.status==="awaiting").length,next:summaries.find(e=>e.status==="open")??summaries.find(e=>e.status==="upcoming")??null};
}
export type WinterTour=ReturnType<typeof buildWinterTour>;
