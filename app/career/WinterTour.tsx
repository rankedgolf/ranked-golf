"use client";

import { useState } from "react";
import type { SimCompetition } from "@/lib/career-staging/simulator-competition";
import { buildWinterTour, currentWinterYear, formatTourPoints, winterTourYears, WINTER_TOUR_POINTS } from "@/lib/career-staging/winter-tour";

const statusLabels={upcoming:"Upcoming",open:"Open",awaiting:"Awaiting finalization",final:"Final"};
const pts=formatTourPoints;

export function WinterTourOverview({competition,today}:{competition:SimCompetition;today:string}){
 const tour=buildWinterTour(competition.events,competition.tourFinalizations,competition.tourResults,competition.entries,currentWinterYear(today),today);
 return <section className="rg-stat-card rg-winter-preview">
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div><p className="rg-kicker">Simulator competition · Jan–Mar</p><h2 className="text-2xl font-black mt-1">{tour.year} Winter Tour</h2><p className="mt-2 text-sm rg-muted">{tour.next?tour.next.event.title+" · "+tour.next.event.start_date:"Build your winter season one reviewed event at a time."}</p></div>
   <a href="#winter-tour" className="rg-primary-button">Tour standings ↗</a>
  </div>
  <div className="mt-4 grid grid-cols-3 gap-2">
   {[["Tour rank",tour.me?"#"+tour.me.rank:"—"],["Points",pts(tour.me?.points??0)],["Starts",tour.me?.starts??0]].map(([label,value])=><div className="rg-coach-tile min-w-0" key={label}><p className="text-xs rg-muted">{label}</p><p className="mt-1 text-xl font-black tabular-nums">{value}</p></div>)}
  </div>
 </section>;
}

export function WinterTour({competition,today,finalizedNotice=false}:{competition:SimCompetition;today:string;finalizedNotice?:boolean}){
 const [year,setYear]=useState(currentWinterYear(today));
 const tour=buildWinterTour(competition.events,competition.tourFinalizations,competition.tourResults,competition.entries,year,today);
 const mine=tour.me;
 return <section id="winter-tour" className="space-y-3">
  {finalizedNotice&&<p role="status" className="rg-coach-tile text-sm">Tour event finalized. Season standings and trophies are updated.</p>}
  <div className="rg-stat-card rg-winter-preview">
   <div className="flex flex-wrap justify-between items-start gap-3">
    <div><p className="rg-kicker">Pureplay · January–March</p><h2 className="mt-1 text-3xl font-black">{year} Winter Tour</h2><p className="mt-2 text-sm rg-muted max-w-xl">Play weekly club competitions. Collect season points from reviewed, finalized results. Your outdoor ranking is unaffected.</p></div>
    <label className="text-xs font-bold">Season<select aria-label="Winter Tour season" value={year} onChange={e=>setYear(Number(e.target.value))} className="mt-1 block rounded-lg border px-3 py-2 text-base">{winterTourYears(competition.events,today).map(y=><option key={y} value={y}>{y}</option>)}</select></label>
   </div>
   <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {[["My rank",mine?"#"+mine.rank:"—"],["Tour points",pts(mine?.points??0)],["Starts",mine?.starts??0],["Wins",mine?.wins??0]].map(([label,value])=><div className="rg-coach-tile" key={label}><p className="text-xs rg-muted">{label}</p><p className="mt-1 text-3xl font-black tabular-nums rg-coach-accent">{value}</p></div>)}
   </div>
   <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm"><span>Major wins <strong>{mine?.majorWins??0}</strong></span><span>Top 5s <strong>{mine?.topFive??0}</strong></span><span>Win rate <strong>{mine?.winRate==null?"—":mine.winRate.toFixed(0)+"%"}</strong></span></div>
   <div className="mt-4 flex flex-wrap gap-2">{competition.clubUrl&&<a className="rg-primary-button" href={competition.clubUrl} target="_blank" rel="noopener noreferrer">Join / play in Pureplay ↗</a>}<a className="rg-outline-button" href="#simulator-events">Track event results ↗</a></div>
  </div>
  <article className="rg-stat-card">
   <div className="flex items-start justify-between flex-wrap gap-2"><div><h3 className="text-xl font-extrabold">Season standings</h3><p className="mt-1 text-xs rg-muted">{tour.finalized} finalized · {tour.awaiting} awaiting finalization · {tour.standings.length} ranked</p></div></div>
   {tour.standings.length?<div className="overflow-x-auto mt-4" tabIndex={0} aria-label="Winter Tour season standings"><table className="w-full min-w-[570px] text-sm text-left">
    <thead><tr className="rg-muted">{["Rank","Golfer","Points","Starts","Wins","Major wins","Top 5s"].map((h,i)=><th key={h} scope="col" className={"py-2 px-2 "+(i>=2?"text-right":"")}>{h}</th>)}</tr></thead>
    <tbody>{tour.standings.map(p=><tr key={p.playerId} className={"border-t "+(p.mine?"rg-winter-own":"")}><td className="py-3 px-2 font-black">#{p.rank}</td><td className="px-2 font-bold break-words">{p.alias}{p.mine&&<span className="ml-2 text-xs rg-coach-accent">YOU</span>}</td><td className="px-2 text-right font-black tabular-nums">{pts(p.points)}</td>{[p.starts,p.wins,p.majorWins,p.topFive].map((v,i)=><td key={i} className="px-2 text-right tabular-nums">{v}</td>)}</tr>)}</tbody>
   </table></div>:<div className="mt-4 rg-coach-tile"><p className="font-bold">The season is wide open.</p><p className="mt-1 text-sm rg-muted">Standings begin when the first event is finalized. Register for tracking before playing, then submit your result for review.</p></div>}
   <p className="mt-3 text-xs rg-muted">Only consenting Ranked Golf tracking participants with finalized, approved results are counted — not the full Pureplay leaderboard. Tied points share rank.</p>
   <details className="mt-4 border-t pt-3"><summary className="cursor-pointer font-bold text-sm">How tour points work</summary><div className="mt-3 grid grid-cols-5 gap-2">{WINTER_TOUR_POINTS.map((p,i)=><div key={i} className="rg-coach-tile text-center !p-2"><p className="text-xs rg-muted">#{i+1}</p><p className="font-bold tabular-nums">{p}</p></div>)}</div><p className="mt-3 text-xs rg-muted">Other finishers earn 10 points; majors award 1.5×. With only one reviewed finisher, award 10 participation points (15 for a major) and no win. Ties share placement and points. Win rate counts starts with at least two reviewed finishers; top 5s require at least five. Results lock on finalization. No additional XP, prizes or official ratings.</p></details>
  </article>
  <article className="rg-stat-card">
   <h3 className="text-xl font-extrabold">Tour schedule & results</h3>
   {tour.events.length?<div className="mt-3 space-y-3">{tour.events.map(({event,status,ownResult,results,ownEntry})=><div key={event.id} className="rg-coach-tile">
    <div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs rg-coach-accent font-bold uppercase">{event.tour_kind==="major"?"Major · 1.5×":"Regular event"}</p><h4 className="font-bold mt-1 break-words">{event.title}</h4><p className="text-xs rg-muted mt-1">{event.start_date} – {event.end_date} UTC · {event.course_name}</p></div><span className="rg-coach-chip">{statusLabels[status]}</span></div>
    {ownResult?<p className="mt-2 text-sm font-bold">Your result: #{ownResult.finish} of {ownResult.field_size} · {pts(ownResult.points)} points</p>:ownEntry?<p className="mt-2 text-xs rg-muted">Your tracking status: {ownEntry.status}</p>:null}
    {status==="final"&&<p className="mt-2 text-xs rg-muted">{results.length} retained finalized results</p>}
   </div>)}</div>:<p className="mt-3 text-sm rg-muted">No tour events have been added in Ranked Golf yet. Check the club for its published schedule.</p>}
  </article>
  <article className="rg-stat-card"><div className="flex flex-wrap justify-between items-center gap-2"><h3 className="text-xl font-extrabold">Winter Tour trophies</h3><span className="rg-coach-chip">{tour.badges.filter(b=>b.earned).length}/{tour.badges.length}</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{tour.badges.map(b=><div key={b.key} className={"rg-coach-tile "+(b.earned?"rg-sim-earned":"")}><p className="text-xs rg-muted">{b.earned?"Unlocked":"In progress"}</p><h4 className="font-bold mt-1">{b.earned?"🏆 ":""}{b.title}</h4><p className="text-xs rg-muted mt-1">{b.description}</p><progress className="w-full h-2 mt-3 accent-lime-400" value={b.current} max={b.target} aria-label={b.title+" progress"}/><p className="text-xs rg-muted">{pts(b.current)} / {b.target}</p></div>)}</div></article>
 </section>;
}
