"use client";
import { RATING_NOTICE } from "@/lib/rating-research/rating-notice";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {useCourseSearch} from "./useCourseSearch";
import TeeFeedback,{trustLabel} from "./TeeFeedback";
import {TeeFields,SourceField} from "./CatalogContributions";
import { saveStagingRound, proposeOutdoorCard, discardOutdoorDraft } from "./staging-actions";
import type { StagingTee } from "@/lib/career-staging/types";
import { segmentLabel, ratingCategoryLabel, type CatalogUI, type CatalogCourse } from "@/lib/career-staging/catalog";
function SaveButton({disabled}:{disabled:boolean}){
  const {pending}=useFormStatus();
  return <button disabled={disabled||pending} className="mt-4 w-full rounded-xl bg-emerald-800 px-4 py-3 font-bold text-white disabled:opacity-50">{pending?"Saving round…":"Save scorecard & view results"}</button>;
}
export default function StagingRoundForm({catalog,courses,tees,today,requestId,error,firstRound}:{catalog:CatalogUI;courses:CatalogCourse[];tees:StagingTee[];today:string;requestId:string;error:string|null;firstRound:boolean}){
  const [search,setSearch]=useState("");
  const [courseId,setCourseId]=useState("");
  const [selected,setSelected]=useState("");
  const [score,setScore]=useState("");
  const [date,setDate]=useState(today);
  const [retryKey]=useState(requestId);
  const [state,action,pending]=useActionState(saveStagingRound,{error});
  const lookup=useCourseSearch(search,courses,tees);
  const matching=lookup.courses;
  const course=matching.find(c=>c.id===courseId);
  const options=lookup.tees.filter(t=>t.course_id===course?.id).sort((a,b)=>b.holes-a.holes||a.tee_box.localeCompare(b.tee_box));
  const tee=options.find(t=>t.id===selected);
  const adding=!!course&&(selected==="new"||options.length===0);
  const [proposal,propose,proposing]=useActionState(proposeOutdoorCard,{error:null});
  const feedback=adding?proposal:state;
  const messages:Record<string,string>={conflict:"This tee has different saved values. Select it and report the discrepancy to protect existing scores.",proposal:"Could not save. Check your scorecard source and pending submissions. Try again later if you reached the limit.",invalid:"Check the score, date and tee details. Nine-hole scores must be 9–180 and 18-hole scores must be 18–360.",duplicate:"A matching scorecard is already saved. Check your records before submitting again.",save:"Could not confirm the save. Check your history or retry this same card."};
  const field="mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
  return <section id="staging-submit" className="mt-6 scroll-mt-6 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">{firstRound?"Your first outdoor scorecard":"Log an outdoor round"}</h2><a href="#course-catalog" className="text-sm font-bold text-emerald-800 underline">Missing course or tee?</a></div>
    <p className="mt-2 text-sm text-slate-600">Choose the exact course and tee configuration you played. Par, rating and slope fill in automatically. If a tee is missing, enter its details from your scorecard.</p>
    <p className="mt-2 text-sm text-slate-600">{RATING_NOTICE}</p>
    <DraftList catalog={catalog}/>
    {feedback.error&&messages[feedback.error]&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{messages[feedback.error]}</p>}
    <form onReset={event=>{if(adding)event.preventDefault()}} action={adding?propose:action} className="mt-4">
      <input type="hidden" name="request" value={retryKey}/>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Search courses<input type="search" placeholder="Search by course name" className={field} value={search} onChange={e=>{setSearch(e.target.value);setCourseId("");setSelected("");}}/></label>
        <label className="text-sm font-semibold">Course<select className={field} required value={course?.id??""} onChange={e=>{setCourseId(e.target.value);setSelected("");}}><option value="">{lookup.pending?"Searching…":lookup.error?"Search unavailable":search.trim().length===1?"Enter at least 2 characters":matching.length===0?"No matching course":"Select a course"}</option>{matching.map(c=><option key={c.id} value={c.id}>{c.name}{c.city?", "+c.city:""}{c.state?", "+c.state:""}{c.identity_source==="legacy_directory"?" · Directory listing":""}</option>)}</select></label>
        <label className="text-sm font-semibold sm:col-span-2">Tee, layout and rating category<select name="tee" className={field} required disabled={!course} value={adding?"new":tee?.id??""} onChange={e=>setSelected(e.target.value)}><option value="">{!course?"Choose a course first":options.length===0?"No tee configurations":"Select the tees you played"}</option>{options.map(t=><option key={t.id} value={t.id}>{t.tee_box} · {segmentLabel(t.segment)} · {ratingCategoryLabel(t.rating_category)} · {trustLabel(t)}</option>)}{course&&<option value="new">Add a missing tee and play now</option>}</select></label>
      </div>
      {adding&&course?<fieldset key={course.id} className="mt-4 space-y-3 rounded-xl bg-emerald-50 p-4">
        <legend className="font-bold text-emerald-950">Add tees at {course.name}</legend>
        <input type="hidden" name="kind" value="tee"/><input type="hidden" name="course_id" value={course.id}/>
        <TeeFields/><SourceField/>
        <p className="text-sm">Enter only tee details you have permission to share. Check them against the scorecard. Your score saves immediately. Tee details and the source are shared with golfers. Omit personal information. Earn 100 XP after confirmation.</p>
      </fieldset>:tee?<div className="mt-4 rounded-xl bg-emerald-50 p-4">
        <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-emerald-900"><span>{trustLabel(tee)}</span><span>{segmentLabel(tee.segment)} · {ratingCategoryLabel(tee.rating_category)}</span></div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-emerald-950">
          {[["Par",tee.par],["Course rating",Number(tee.course_rating).toFixed(1)],["Slope",tee.slope_rating]].map(([label,value])=><div key={label} className="rounded-lg bg-white p-3"><p className="text-xs font-semibold text-slate-600">{label}</p><p className="mt-1 text-xl font-extrabold tabular-nums">{value}</p></div>)}
        </div>
        <p className="mt-3 text-xs font-semibold text-emerald-900">{tee.holes===18?"This 18-hole round can earn a Round Rating and update your Career Rating.":"9-hole scorecards earn eligible XP and records, but do not receive an 18-hole rating."}</p>
      </div>:<p role="status" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{course&&options.length===0?"This course has no approved tee configuration yet.":"Choose your actual course and tee to continue."} <a href="#course-catalog" className="font-bold underline">Open course catalog.</a></p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Gross score<input name="score" className={field} type="number" inputMode="numeric" value={score} onChange={e=>setScore(e.target.value)} min={tee?.holes??9} max={(tee?.holes??18)*20} step="1" required/></label>
        <label className="text-sm font-semibold">Date played<input name="played_at" className={field} type="date" value={date} onChange={e=>setDate(e.target.value)} max={today} required/></label>
      </div>
      {adding?<button disabled={proposing} className="mt-4 w-full rounded-xl bg-emerald-800 px-4 py-3 font-bold text-white disabled:opacity-50">{proposing?"Saving…":"Save tee & view round results"}</button>:<SaveButton disabled={!tee||pending}/>}
      {state.error&&(state.error==="duplicate"||state.error==="save")&&<a className="mt-3 block text-sm font-semibold text-emerald-800 underline" href="#round-history">Check saved rounds ↗</a>}
    </form>
    {tee&&<TeeFeedback key={tee.id} tee={tee} catalog={catalog}/>}
  </section>;
}

function DraftList({catalog}:{catalog:CatalogUI}){
 const [state,action,pending]=useActionState(saveStagingRound,{error:null});
 return <>
  {catalog.notice==="discard_failed"&&<p role="alert">Could not discard this draft. Please try again.</p>}
  {state.error&&<p role="alert">{state.error==="duplicate"?"Check your history for a matching round.":"Unable to submit. Your draft is saved."}</p>}
  {catalog.drafts.map(d=>{
   const r=catalog.mine.find(m=>m.id===d.request_id);
   if(!r)return null;
   const course=catalog.courses.find(c=>c.id===r.course_id);
   return <article key={r.id} className="mt-3 rounded-xl border border-emerald-200 p-4 text-sm">
    <h3 className="font-bold">Private draft · {course?.name} · {course?.city}, {course?.state}</h3>
    <p>{r.tee_box} · {segmentLabel(r.segment)} · {ratingCategoryLabel(r.rating_category)} · Par {r.par} · Rating {r.course_rating} · Slope {r.slope_rating}</p>
    <p>{d.played_at} · Gross {d.score} · {r.status==="pending"?"Awaiting tee review":r.status==="approved"?"Ready to submit":"Declined — "+r.review_reason}</p>
    {r.approved_tee_id&&<form action={action}>
     <input type="hidden" name="request" value={r.id}/><input type="hidden" name="tee" value={r.approved_tee_id}/>
     <input type="hidden" name="score" value={d.score}/><input type="hidden" name="played_at" value={d.played_at}/>
     <SaveButton disabled={pending}/>
    </form>}
    <form action={discardOutdoorDraft} className="mt-2"><input type="hidden" name="request" value={r.id}/>
     <button className="underline" onClick={e=>{if(!window.confirm("Discard this score draft? The tee request will remain."))e.preventDefault()}}>Discard score draft</button>
    </form>
   </article>;
  })}
 </>;
}
