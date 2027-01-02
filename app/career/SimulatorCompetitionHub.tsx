"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { eventPhase, rankSimStandings, type SimCompetition, type SimEvent, type SimEntry } from "@/lib/career-staging/simulator-competition";
import { createSimulatorEvent, registerSimulatorEvent, reviewSimulatorEvent, submitSimulatorEvent, finalizeWinterTourEvent } from "./staging-actions";

import { WinterTour } from "./WinterTour";
import { formatTourPoints } from "@/lib/career-staging/winter-tour";

const input="mt-1 w-full min-w-0 rounded-lg border px-3 py-2 text-base";
const labels:Record<string,string>={full18:"Full 18",front9:"Front 9",back9:"Back 9",manual:"Manual putt",gimmes:"Gimmes",auto:"Auto putt"};
const notices:Record<string,string>={finalized:"Tour event finalized. Season standings and trophies are updated.",finalize_failed:"Could not finalize. Confirm the event has ended and resolve every pending result first.",registered:"Ranked Golf tracking enabled. Join and play the actual competition on its simulator platform.",submitted:"Result submitted. Your score will appear after organizer approval.",reviewed:"Review saved. Approved results are now on the event leaderboard.",created:"Event tracking record created in staging. No event was created on the simulator platform.",invalid:"Check the required fields, dates, score and confirmation.",failed:"Unable to complete the request. Check the event status and try again."};
function Submit({children,small=false}:{children:React.ReactNode;small?:boolean}){
 const {pending}=useFormStatus();
 return <button type="submit" disabled={pending} className={(small?"rg-outline-button":"rg-primary-button")+" disabled:opacity-50"}>{pending?"Saving…":children}</button>;
}
function EventEntry({event,entry,name,today}:{event:SimEvent;entry?:SimEntry;name:string;today:string}){
 const phase=eventPhase(event,today);
 if(!entry) return phase==="closed"?<p className="text-sm rg-muted">Tracking enrollment closed.</p>:<form action={registerSimulatorEvent} className="space-y-3">
  <input type="hidden" name="event_id" value={event.id}/>
  <label className="block text-sm font-bold">Leaderboard alias<input required name="alias" defaultValue={name.slice(0,40)} minLength={2} maxLength={40} className={input}/></label>
  <label className="flex items-start gap-2 text-xs rg-muted"><input className="mt-0.5" type="checkbox" name="consent" required/>I agree to share this alias and my approved result with enrolled players. {event.tour_kind&&"My first finalized tour event establishes my season alias."}</label>
  <Submit>Track my result ↗</Submit>
 </form>;
 if(entry.status==="approved")return <p className="text-sm rg-coach-accent font-bold">✓ Result approved · Score {entry.score}</p>;
 if(entry.status==="pending")return <p className="text-sm rg-coach-accent">Score {entry.score} · Awaiting review</p>;
 if(entry.status==="rejected")return <div className="text-sm"><p className="font-bold">Result not approved</p><p className="mt-1 rg-muted break-words">{entry.review_note}</p><p className="mt-1 text-xs rg-muted">Contact the event organizer for a correction.</p></div>;
 if(phase==="upcoming")return <p className="font-bold text-sm rg-coach-accent">✓ Tracking enabled · Opens {event.start_date}</p>;
 if(phase==="closed")return <p className="text-sm rg-muted">Event closed before a result was submitted.</p>;
 return <form action={submitSimulatorEvent} className="grid gap-3 sm:grid-cols-2">
  <input type="hidden" name="entry_id" value={entry.id}/>
  <label className="text-sm font-bold">Gross score<input name="score" type="number" min={event.holes} max={event.holes*20} step={1} required className={input}/></label>
  <label className="text-sm font-bold">Played date<input name="played_at" type="date" min={event.start_date} max={today<event.end_date?today:event.end_date} defaultValue={today} required className={input}/></label>
  <label className="sm:col-span-2 text-sm font-bold">Platform result reference<input name="evidence" required minLength={5} maxLength={300} placeholder="Club leaderboard entry / match ID" className={input}/><span className="block mt-1 text-xs rg-muted">Private to you and the organizer. Do not include passwords or personal contact details.</span></label>
  <label className="sm:col-span-2 flex items-start gap-2 text-sm"><input type="checkbox" name="rules_confirmed" required className="mt-1"/>I played the exact course, tee, hole count and settings above, with no mulligans.</label>
  <div className="sm:col-span-2"><Submit>Submit for review</Submit></div>
 </form>;
}
function EventCard({event,competition,today,name}:{event:SimEvent;competition:SimCompetition;today:string;name:string}){
 const entry=competition.entries.find(e=>e.event_id===event.id),phase=eventPhase(event,today);
 const finalized=competition.tourFinalizations.some(f=>f.event_id===event.id);
 const rows=finalized?competition.tourResults.filter(r=>r.event_id===event.id).sort((a,b)=>a.finish-b.finish||a.player_alias.localeCompare(b.player_alias)).map(r=>({...r,rank:r.finish})):rankSimStandings(competition.standings,event.id).map(r=>({...r,points:null}));
 return <article className="rg-stat-card space-y-4">
  <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="rg-kicker">{event.platform} · {event.holes} holes{event.tour_kind?event.tour_kind==="major"?" · Winter major":" · Winter Tour":""}</p><h3 className="mt-1 text-xl font-extrabold break-words">{event.title}</h3></div><span className="rg-coach-chip">{phase==="open"?"OPEN":phase==="upcoming"?"UPCOMING":"CLOSED"}{event.fixture?" · TEST":""}</span></div>
  <div><p className="font-bold break-words">{event.course_name} · {event.tee_name}</p><p className="mt-1 text-xs rg-muted">{labels[event.segment]} · Par {event.par} · {event.start_date} – {event.end_date} UTC</p></div>
  <div className="rg-coach-tile"><h4 className="font-bold text-sm">Competition rules</h4><p className="mt-2 text-sm rg-muted break-words whitespace-pre-wrap">{event.ruleset}</p></div>
  {event.fixture?<p className="text-xs rg-muted">Fictional test event. Not available to play on the simulator platform.</p>:event.platform==="Pureplay"&&competition.clubUrl?<div className="flex flex-wrap gap-2 items-center"><a href={competition.clubUrl} target="_blank" rel="noopener noreferrer" className="rg-outline-button">Find event in Pureplay ↗</a><p className="text-xs rg-muted">Join the competition in Pureplay; enable result tracking here before you play.</p></div>:<p className="text-xs rg-muted">Join the event on its host platform; enable result tracking here before play.</p>}
  <EventEntry event={event} entry={entry} name={name} today={today}/>
  <details className="border-t pt-3">
   <summary className="cursor-pointer font-bold text-sm">{finalized?"Final leaderboard":"Reviewed leaderboard"} · {rows.length} scores</summary>
   {rows.length?<div className="mt-3 overflow-x-auto" tabIndex={0} aria-label="Simulator event standings"><table className="min-w-[250px] w-full text-left text-sm"><thead><tr className="rg-muted"><th scope="col" className="py-2 pr-2">Rank</th><th scope="col" className="py-2 pr-2">Player</th><th scope="col" className="py-2 text-right">Gross</th>{finalized&&<th scope="col" className="py-2 pl-2 text-right">Points</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.entry_id} className="border-t"><td className="py-2 pr-2 font-bold">#{r.rank}</td><td className="py-2 pr-2 break-words">{r.player_alias}</td><td className="py-2 text-right font-bold">{r.score}</td>{finalized&&<td className="py-2 pl-2 text-right font-bold">{r.points==null?"—":formatTourPoints(Number(r.points))}</td>}</tr>)}</tbody></table></div>:<p className="mt-2 text-xs rg-muted">No approved results yet. Pending results never appear here.</p>}
   <p className="mt-3 text-xs rg-muted">Lowest gross wins; tied scores share rank. {event.tour_kind?finalized?"Placements and points are frozen.":"No season points until finalization.":"Results are for this event only."}</p>
  </details>
 </article>;
}
function EventAdmin({competition,today}:{competition:SimCompetition;today:string}){
 const [holes,setHoles]=useState("18");
 return <section className="rg-stat-card space-y-4">
  <div><p className="rg-kicker">Competition organizer</p><h2 className="text-xl font-extrabold mt-1">Manage virtual competitions</h2></div>
  <details><summary className="cursor-pointer font-bold">Add an externally hosted event</summary>
   <form action={createSimulatorEvent} className="mt-4 grid gap-3 sm:grid-cols-2">
    <label className="text-sm font-bold sm:col-span-2">Event title<input name="title" minLength={3} maxLength={100} required className={input}/></label>
    <label className="text-sm font-bold">Platform<select name="platform" defaultValue="Pureplay" className={input}>{["Pureplay","GSPro","Trackman","Foresight / FSX","E6 Connect"].map(p=><option key={p}>{p}</option>)}</select></label>
    <label className="text-sm font-bold">Course<input name="course_name" minLength={2} maxLength={100} required className={input}/></label>
    <label className="text-sm font-bold">Tees<input name="tee_name" maxLength={60} required className={input}/></label>
    <label className="text-sm font-bold">Holes<select name="holes" value={holes} onChange={e=>setHoles(e.target.value)} className={input}><option value="18">18</option><option value="9">9</option></select></label>
    <label className="text-sm font-bold">Layout<select name="segment" key={holes} className={input}>{holes==="18"?<option value="full18">Full 18</option>:<><option value="front9">Front 9</option><option value="back9">Back 9</option></>}</select></label>
    <label className="text-sm font-bold">Par<input name="par" type="number" required min={Number(holes)*3} max={Number(holes)*5} step={1} key={"par"+holes} className={input}/></label>
    <label className="text-sm font-bold sm:col-span-2">Winter Tour classification<select name="tour_kind" className={input} defaultValue=""><option value="">Not a Winter Tour event</option><option value="regular">Winter Tour · Regular</option><option value="major">Winter Tour · Major (1.5×)</option></select><span className="text-xs rg-muted block mt-1">Only actual Pureplay full 18 events held January–March of the same year qualify.</span></label>
    <label className="text-sm font-bold">Start (UTC)<input name="start_date" type="date" min={today} required className={input}/></label>
    <label className="text-sm font-bold">End (UTC)<input name="end_date" type="date" min={today} required className={input}/></label>
    <label className="text-sm font-bold sm:col-span-2">Exact ruleset<textarea name="ruleset" required minLength={20} maxLength={500} rows={4} className={input} placeholder="Individual stroke play; putting mode, gimme distance, wind, green speed, boost, elevation, zero mulligans; verification method."/></label>
    <p className="sm:col-span-2 text-xs rg-muted">Create the actual event on its host platform first. Match the published rules and dates here. Maximum 32 calendar days; details are locked once created. No paid or prize events.</p>
    <div className="sm:col-span-2"><Submit>Add tracking record</Submit></div>
   </form>
  </details>
  <div className="border-t pt-4"><h3 className="font-bold">Review queue ({competition.pending.length})</h3><p className="text-xs rg-muted mt-1">Check the original platform result and all rules before approving. Cannot review your own result.</p>
   {competition.pending.map(e=><form action={reviewSimulatorEvent} key={e.id} className="rg-coach-tile mt-3 space-y-3">
    <input name="entry_id" type="hidden" value={e.id}/><p className="font-bold break-words">{e.player_alias} · {competition.events.find(v=>v.id===e.event_id)?.title??"Event"}</p><p className="text-sm">{e.played_at} · Score {e.score}</p><p className="text-sm rg-muted break-all">Reference: {e.evidence}</p>
    <label className="block text-sm font-bold">Decision<select name="decision" className={input} required defaultValue=""><option value="" disabled>Select decision</option><option value="approved">Approve verified result</option><option value="rejected">Reject result</option></select></label>
    <label className="block text-sm font-bold">Review note<input name="note" minLength={5} maxLength={300} required className={input} placeholder="What did you check?"/></label>
    <label className="flex gap-2 text-sm"><input type="checkbox" name="review_confirmed" required/>I reviewed the source and rules.</label><Submit small>Save decision</Submit>
   </form>)}
  </div>
  <div className="border-t pt-4"><h3 className="font-bold">Finalize Winter Tour events</h3><p className="mt-1 text-xs rg-muted">After the event ends, review every pending entry. Finalization permanently locks the tracked field, placements and season points; there is no correction flow yet.</p>
   {competition.events.filter(e=>e.tour_kind&&today>e.end_date&&!competition.tourFinalizations.some(f=>f.event_id===e.id)).map(e=><form key={e.id} action={finalizeWinterTourEvent} className="mt-3 rg-coach-tile space-y-3"><input type="hidden" name="event_id" value={e.id}/><p className="font-bold">{e.title}</p><p className="text-xs rg-muted">{competition.standings.filter(s=>s.event_id===e.id).length} approved scores · {competition.pending.filter(s=>s.event_id===e.id).length} visible pending</p><label className="flex items-start gap-2 text-sm"><input type="checkbox" name="final_confirmed" required className="mt-1"/>I reviewed the tracked field and understand final standings cannot be edited.</label><Submit small>Finalize and award points</Submit></form>)}
  </div>
 </section>;
}
export function SimulatorCompetitionHub({competition,today,notice,name}:{competition:SimCompetition;today:string;notice:string|null;name:string}){
 const [showAll,setShowAll]=useState(false);
 const [platform,setPlatform]=useState("all");
 const [archive,setArchive]=useState(false);
 const ratings=competition.ratings.filter(r=>platform==="all"||r.platform===platform);
 const earned=competition.badges.filter(b=>b.earned).length;
 const events=competition.events.filter(e=>archive?eventPhase(e,today)==="closed":eventPhase(e,today)!=="closed").sort((a,b)=>a.start_date.localeCompare(b.start_date)||a.id.localeCompare(b.id));
 return <>
  <section id="simulator-competition" className="rg-stat-card rg-sim-hero">
   <p className="rg-kicker">Ranked Golf · Virtual Club</p>
   <h2 className="mt-2 text-3xl font-black sm:text-4xl">Your season never ends.</h2>
   <p className="mt-2 max-w-lg text-sm rg-muted">Play club tournaments in Pureplay, then build your simulator ratings and earn indoor achievements in Ranked Golf. Independent of outdoor golf and official handicaps.</p>
   <div className="mt-5 flex flex-wrap gap-2">{competition.clubUrl?<a href={competition.clubUrl} target="_blank" rel="noopener noreferrer" className="rg-primary-button">Visit Ranked Golf Club on Pureplay ↗</a>:<span className="rg-coach-chip">Pureplay club link unavailable</span>}<a href="#simulator-submit" className="rg-outline-button">Log simulator round ↗</a></div>
   <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">{[["Active setups",competition.ratings.length],["Achievements",earned+" / "+competition.badges.length],["Reviewed events",competition.entries.filter(e=>e.status==="approved").length]].map(([label,value])=><div className="rg-coach-tile" key={label}><p className="text-xs rg-muted">{label}</p><p className="text-2xl font-black mt-1">{value}</p></div>)}</div>
  </section>
  {notice&&notice!=="finalized"&&notices[notice]&&<p role={["failed","invalid","finalize_failed"].includes(notice)?"alert":"status"} className="rg-coach-tile text-sm">{notices[notice]}</p>}
  <div className="flex flex-wrap gap-2"><a className="rg-outline-button" href="#winter-tour">Winter Tour</a><a className="rg-outline-button" href="#simulator-events">Events</a><a className="rg-outline-button" href="#simulator-ratings">Ratings</a><a className="rg-outline-button" href="#simulator-achievements">Achievements</a></div>
  <WinterTour competition={competition} today={today} finalizedNotice={notice==="finalized"}/>
  <section id="simulator-events" className="space-y-3">
   <div className="flex flex-wrap justify-between items-center gap-2"><div><h2 className="text-2xl font-extrabold">Simulator events</h2><p className="mt-1 text-sm rg-muted">Play on the host platform. Track reviewed results and separate event standings here.</p></div><button className="rg-outline-button" type="button" onClick={()=>setArchive(v=>!v)}>{archive?"Upcoming & open":"Past events"}</button></div>
   {events.length?<div className="grid gap-3 xl:grid-cols-2">{events.map(e=><EventCard key={e.id} event={e} competition={competition} name={name} today={today}/>)}</div>:<p className="rg-stat-card text-sm rg-muted">{archive?"No past events yet.":"No mirrored events yet. Visit the Pureplay club for its current schedule."}</p>}
  </section>
  <section id="simulator-ratings" className="rg-stat-card">
   <div className="flex flex-wrap justify-between items-start gap-3"><div><p className="rg-kicker">Personal performance</p><h2 className="text-2xl mt-1 font-extrabold">Simulator ratings</h2></div><label className="text-sm font-bold">Platform<select value={platform} onChange={e=>{setPlatform(e.target.value);setShowAll(false);}} className={input}><option value="all">All setups</option>{[...new Set(competition.ratings.map(r=>r.platform))].map(p=><option key={p}>{p}</option>)}</select></label></div>
   <p className="mt-2 text-sm rg-muted">Every comparable setup has its own rating. 100 equals par; each stroke under par adds one point. Your rating averages the latest ten matching rounds. Five rounds establish a rating. These are private, self-reported estimates — not a cross-course skill rating, handicap or official ranking.</p>
   {ratings.length?<div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{ratings.slice(0,showAll?ratings.length:6).map(r=><article key={r.key} className="rg-coach-tile"><div className="flex items-start justify-between gap-2"><p className="text-xs rg-muted">{r.platform} · {r.holes} holes</p><span className="rg-coach-chip">{r.provisional?"PROVISIONAL":"ESTABLISHED"}</span></div><p className="mt-3 text-4xl font-black rg-coach-accent tabular-nums">{r.rating.toFixed(1)}</p><h3 className="mt-2 font-bold break-words">{r.course} · {r.tee}</h3><p className="text-xs rg-muted mt-1 break-words">{labels[r.segment]} · Par {r.par} · {labels[r.putting]} · {r.conditions}</p><p className="mt-3 text-sm">Latest <strong>{r.latestRating}</strong> · Best <strong>{r.bestRating}</strong></p><p className="mt-1 text-xs rg-muted">{r.counting}/10 counting · {r.count} total{r.provisional?" · "+(5-r.count)+" until established":""}</p></article>)}</div>:<div className="mt-4 rg-coach-tile"><h3 className="font-bold">Get your first simulator rating</h3><p className="mt-1 text-sm rg-muted">Log a 9- or 18-hole round with a known platform, specified putting and conditions, and no mulligans. Ratings stay separate by course, tees, layout and settings.</p><a href="#simulator-submit" className="rg-text-link inline-block mt-3 text-sm">Log a round ↗</a></div>}
   {ratings.length>6&&<button type="button" className="mt-3 rg-outline-button" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show fewer setups":"Show all setups ("+ratings.length+")"}</button>}
  </section>
  <section id="simulator-achievements" className="rg-stat-card"><p className="rg-kicker">Virtual trophy case</p><div className="flex justify-between items-center gap-2"><h2 className="mt-1 text-2xl font-extrabold">Simulator achievements</h2><span className="rg-coach-chip">{earned}/{competition.badges.length}</span></div><p className="mt-2 text-sm rg-muted">Earn cosmetic milestones through simulator play and reviewed event results. These do not grant outdoor achievements or additional XP. Corrections may change progress.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{competition.badges.map(b=><article className={"rg-coach-tile "+(b.earned?"rg-sim-earned":"")} key={b.key}><div className="flex gap-3 items-center"><span className="text-2xl" aria-hidden="true">{b.emblem}</span><div className="min-w-0"><p className="font-bold">{b.title}</p><p className="text-xs rg-muted">{b.earned?"Unlocked":"In progress"}</p></div></div><p className="mt-2 text-sm rg-muted">{b.description}</p><progress className="w-full h-2 mt-3 accent-lime-400" aria-label={b.title+" progress"} value={b.progress} max={b.target}/><p className="text-xs rg-muted mt-1">{b.progress} / {b.target}</p></article>)}</div></section>
  {competition.reviewer&&<EventAdmin competition={competition} today={today}/>}
 </>;
}
