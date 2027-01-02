"use client";
import SimulatorProgress from "./SimulatorProgress";
import type { SimulatorProgression } from "@/lib/career-staging/simulator-progression";
import { useActionState, useState } from "react";
import { SIM_PLATFORMS, SIM_PUTTING, type SimulatorHistory, type SeasonPass } from "@/lib/career-staging/season-pass";
import { simSetupKey, type SimRating } from "@/lib/career-staging/simulator-competition";
import { RoadToSpringActivity } from "./RoadToSpring";
import type { RoadToSpring } from "@/lib/career-staging/road-to-spring";
import { saveSimulatorRound, voidSimulatorRound } from "./staging-actions";

const puttingLabels={manual:"Manual putting",gimmes:"Gimmes",auto:"Auto putting",other:"Other / unknown"};
const field="mt-1 w-full min-w-0 rounded-lg border px-3 py-2 text-base";
export function SimulatorRoundForm({today,requestId}:{today:string;requestId:string}){
 const [state,action,pending]=useActionState(saveSimulatorRound,{error:null});
 const [form,setForm]=useState({platform:"",course_name:"",tee_name:"",holes:"18",segment:"full18",score:"",par:"",played_at:today,putting:"manual",mulligans:"0",settings:""});
 function change(key:keyof typeof form,value:string){setForm(prev=>({...prev,[key]:value,...(key==="holes"?{segment:value==="18"?"full18":"front9",par:""}:{})}));}
 return <section id="simulator-submit" className="rg-stat-card rg-season-panel">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="rg-kicker">Indoor golf</p><h2 className="mt-1 text-2xl font-extrabold">Log a simulator round</h2></div><span className="rg-coach-chip">CAREER ONLY</span></div>
  <p className="mt-2 text-sm rg-muted">Record your completed virtual scorecard, earn Simulator XP and build seasonal progress. Exact matching setups with no mulligans earn private simulator ratings. No outdoor rating or slope required.</p>
  {state.error&&<p role="alert" className="mt-3 rounded-lg border border-red-300 p-3 text-sm">{state.error}</p>}
  <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
   <input type="hidden" name="request" value={requestId}/>
   <label className="text-sm font-bold">Simulator platform<select name="platform" required value={form.platform} onChange={e=>change("platform",e.target.value)} className={field}><option value="">Select platform</option>{SIM_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></label>
   <label className="text-sm font-bold">Date played<input name="played_at" type="date" required min="1900-01-01" max={today} value={form.played_at} onChange={e=>change("played_at",e.target.value)} className={field}/></label>
   <label className="text-sm font-bold">Virtual course<input name="course_name" required minLength={2} maxLength={100} value={form.course_name} onChange={e=>change("course_name",e.target.value)} placeholder="Course name as shown in simulator" className={field}/></label>
   <label className="text-sm font-bold">Virtual tees<input name="tee_name" required maxLength={60} value={form.tee_name} onChange={e=>change("tee_name",e.target.value)} placeholder="e.g. Blue" className={field}/></label>
   <label className="text-sm font-bold">Holes played<select name="holes" value={form.holes} onChange={e=>change("holes",e.target.value)} className={field}><option value="18">18 holes</option><option value="9">9 holes</option></select></label>
   <label className="text-sm font-bold">Layout<select name="segment" value={form.segment} onChange={e=>change("segment",e.target.value)} className={field}>{form.holes==="18"?<option value="full18">Full 18</option>:<><option value="front9">Front 9</option><option value="back9">Back 9</option><option value="other9">Other 9</option></>}</select></label>
   <label className="text-sm font-bold">Gross score<input type="number" inputMode="numeric" name="score" required min={Number(form.holes)} max={Number(form.holes)*20} step={1} value={form.score} onChange={e=>change("score",e.target.value)} className={field}/></label>
   <label className="text-sm font-bold">Layout par<input type="number" inputMode="numeric" name="par" required min={Number(form.holes)*3} max={Number(form.holes)*5} step={1} value={form.par} onChange={e=>change("par",e.target.value)} className={field}/></label>
   <label className="text-sm font-bold">Putting settings<select name="putting" value={form.putting} onChange={e=>change("putting",e.target.value)} className={field}>{SIM_PUTTING.map(v=><option key={v} value={v}>{puttingLabels[v]}</option>)}</select></label>
   <label className="text-sm font-bold">Mulligans used<input type="number" inputMode="numeric" name="mulligans" required min={0} max={Number(form.holes)} step={1} value={form.mulligans} onChange={e=>change("mulligans",e.target.value)} className={field}/></label>
   <label className="text-sm font-bold sm:col-span-2">Round conditions (optional)<input name="settings" value={form.settings} onChange={e=>change("settings",e.target.value)} maxLength={160} placeholder="e.g. 6 ft gimmes, no boost, normal greens, firm fairways" className={field}/><span className="mt-1 block text-xs rg-muted">Repeat your exact conditions for personal gross-score comparisons.</span></label>
   <div className="sm:col-span-2 rg-coach-tile"><p className="text-sm font-bold">Up to {form.holes==="18"?100:50} Simulator XP · {form.holes==="18"?2:1} Season Points</p><p className="mt-1 text-xs rg-muted">Best eligible scorecard of the day counts in each respective track. Manual and assisted rounds are self-reported recreational play, never ranked competitive scores.</p></div>
   <button type="submit" disabled={pending} className="rg-primary-button sm:col-span-2 disabled:opacity-50">{pending?"Saving simulator scorecard…":"Save simulator round ↗"}</button>
  </form>
  <a href="#simulator-history" className="rg-text-link mt-4 inline-block text-sm">My simulator history ↗</a>
 </section>;
}
export function SimulatorRecords({progression,roadToSpring,history,pass,notice,resultId,ratings}:{progression:SimulatorProgression;roadToSpring:RoadToSpring;history:SimulatorHistory;pass:SeasonPass;notice:string|null;resultId:string|null;ratings:SimRating[]}){
 const [confirm,setConfirm]=useState<string|null>(null);
 const result=history.recent.find(r=>r.id===resultId);
 const resultRating=result?ratings.find(r=>r.key===simSetupKey(result)):null;
 const dailyCredit=result?progression.ledger.find(d=>d.date===result.played_at):null;
 const cardXP=result?progression.events.filter(e=>e.trigger_round_id===result.id&&e.reason==="card_saved").reduce((sum,e)=>sum+e.delta_xp,0):0;
 const newRewards=result?pass.earned.filter(r=>r.sourceMode==="simulator"&&r.sourceId===result.id):[];
 return <section id="simulator-history" className="rg-stat-card rg-season-panel">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="rg-kicker">Private simulator records</p><h2 className="mt-1 text-2xl font-extrabold">Simulator golf</h2><p className="mt-2 text-sm rg-muted">Separate from outdoor ratings, best scores and achievements.</p></div><a href="#simulator-submit" className="rg-primary-button">Log round ↗</a></div>
  {notice==="saved"&&<div role="status" className="mt-4 rg-coach-tile"><h3 className="font-bold rg-coach-accent">Simulator round saved ✓</h3>{result&&<p className="mt-2 text-sm">{result.course_name} · {result.holes} holes · Score {result.score}</p>}{result&&resultRating&&<div className="mt-3 grid grid-cols-2 gap-3"><div><p className="text-xs rg-muted">Round rating</p><p className="mt-1 text-3xl font-black rg-coach-accent">{100-(result.score-result.par)}</p></div><div><p className="text-xs rg-muted">Current setup rating</p><p className="mt-1 text-3xl font-black">{resultRating.rating.toFixed(1)}</p><p className="text-xs rg-muted">{resultRating.provisional?"Provisional":"Established"} · {resultRating.counting} counting</p></div></div>}{result&&!resultRating&&<p className="mt-2 text-xs rg-muted">Participation-only card; no comparable rating for these settings.</p>}<p className="mt-1 text-xs rg-muted">Your Simulator XP, Career level, Season Pass, private ratings and virtual achievements are updated.</p>{result&&<p className="mt-2 text-sm font-bold rg-coach-accent">{progression.settlementSource==="saved"&&<>{cardXP>0?"+"+cardXP:cardXP} Simulator XP recorded for this card. </>}{dailyCredit?dailyCredit.xp+" daily Simulator XP for "+result.played_at:"No Simulator XP available for this date"} · current total {progression.xp} XP. Same-date cards share one credit.</p>}{newRewards.length>0&&<p className="mt-2 text-sm font-bold">{newRewards.map(r=>r.emblem+" "+r.title).join(" · ")} earned!</p>}<div className="mt-2 flex flex-wrap gap-3"><a href="#simulator-ratings" className="rg-text-link text-sm">View simulator ratings ↗</a><a href="#simulator-achievements" className="rg-text-link text-sm">View achievements ↗</a><a href="#season-pass" className="rg-text-link text-sm">View Season Pass ↗</a></div></div>}
  {notice==="saved"&&result&&<RoadToSpringActivity progress={roadToSpring} activityDate={result.played_at}/>}
  {notice==="voided"&&<p role="status" className="mt-3 text-sm rg-coach-accent">Simulator card removed. Any XP adjustment has been saved to your activity log. Ratings and season progress are updated.</p>}{notice==="failed"&&<p role="alert" className="mt-3 text-sm">Unable to update that simulator round.</p>}
  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">{[["Rounds",history.count],["18 holes",history.count-history.nine],["9 holes",history.nine],["Platforms",history.platformCount]].map(([label,n])=><div key={label} className="rg-coach-tile"><p className="text-xs rg-muted">{label}</p><p className="mt-1 text-2xl font-black">{n}</p></div>)}</div>
  <SimulatorProgress progress={progression}/>
  <h3 className="mt-5 font-extrabold">Comparable personal setups</h3><p className="mt-1 text-xs rg-muted">Same reported platform, course, tee, layout, par, putting and conditions; no mulligans. These are not verified or portable handicap results.</p>
  {history.records.length?<div className="mt-3 grid gap-3 sm:grid-cols-2">{history.records.map(r=><article key={r.key} className="rg-coach-detail"><h4 className="font-bold break-words">{r.latest.course_name} · {r.latest.tee_name}</h4><p className="text-xs rg-muted mt-1">{r.latest.platform} · {r.latest.holes} holes · {r.rounds} rounds</p><p className="mt-2 text-sm">Best <strong>{r.best}</strong> · latest <strong>{r.latest.score}</strong></p><p className="mt-1 text-xs rg-muted break-words">{puttingLabels[r.latest.putting]} · {r.latest.settings}</p></article>)}</div>:<p className="mt-3 text-sm rg-muted">Log two matching no-mulligan setups with specified conditions to compare gross scores.</p>}
  <h3 className="mt-5 font-extrabold">Recent simulator rounds</h3>
  {!history.recent.length?<p className="mt-3 text-sm rg-muted">No simulator rounds yet.</p>:<div className="mt-3 space-y-3">{history.recent.map(r=><article className="rg-coach-detail" key={r.id}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-bold break-words">{r.course_name} · {r.tee_name}</p><p className="mt-1 text-xs rg-muted">{r.played_at} · {r.platform} · {r.holes} holes</p><p className="mt-1 text-xs rg-muted break-words">{puttingLabels[r.putting]} · {r.mulligans} mulligans{r.settings?" · "+r.settings:""}</p></div><div className="text-right"><p className="text-2xl font-extrabold">{r.score}</p><p className="text-xs rg-muted">Par {r.par}</p></div></div>
  {confirm===r.id?<form action={voidSimulatorRound} className="mt-3 flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={r.id}/><p className="w-full text-xs rg-muted">Remove this card? Earned participation rewards, ratings and achievements may change.</p><button className="rg-outline-button" type="submit">Confirm remove</button><button className="rg-text-link text-sm" type="button" onClick={()=>setConfirm(null)}>Cancel</button></form>:<button type="button" className="mt-3 text-xs underline rg-muted" onClick={()=>setConfirm(r.id)}>Remove incorrect card</button>}
  </article>)}</div>}
  <p className="mt-4 text-xs rg-muted">Showing up to 30 recent active scorecards and 12 comparable setups. All season-eligible cards contribute to pass replay.</p>
 </section>;
}
