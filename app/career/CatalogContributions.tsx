"use client";
import {ResolveTee} from "./TeeFeedback";
import TeeExceptionQueue from "./TeeExceptionQueue";
import {useState} from "react";
import {useFormStatus} from "react-dom";
import {useCourseSearch} from "./useCourseSearch";
import {submitCatalogContribution,reviewCatalogContribution} from "./staging-actions";
import {CATALOG_BADGES,COURSE_CONTRIBUTION_XP,TEE_CONTRIBUTION_XP,segmentLabel,ratingCategoryLabel,type CatalogUI,type CatalogRequest,type CatalogCourse,type CatalogRewards} from "@/lib/career-staging/catalog";

const field="mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
const caption="block text-sm font-semibold";
const notices:Record<string,string>={
 provisional:"Tee saved for immediate play. Contribution XP unlocks after confirmation.",
 resolved:"Report resolved.",
 tee_decided:"Tee decision recorded. The queue is up to date.",
 tee_invalid:"Enter a review reason of 5 to 400 characters.",
 submitted:"Contribution sent for review. XP will be awarded automatically if it is approved.",
 approved:"Approved. The catalog record and contributor’s XP were saved together.",
 rejected:"Contribution declined. The contributor can see the review reason.",
 invalid:"Check the required fields, rating range, segment and pending request limit (10).",
 duplicate:"That catalog configuration already exists or is pending review. No additional XP is awarded.",
 denied:"A different authorized reviewer is required.",
 failed:"The contribution could not be confirmed. Check your requests before retrying.",
 review_failed:"The review could not be completed. Reload the queue before trying again.",
};
function SubmitButton({disabled=false}:{disabled?:boolean}){
 const {pending}=useFormStatus();
 return <button disabled={pending||disabled} className="w-full rounded-lg bg-emerald-800 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{pending?"Submitting…":"Save contribution"}</button>;
}
function ReviewButtons(){
 const {pending}=useFormStatus();
 return <div className="flex flex-wrap gap-2"><button disabled={pending} name="decision" value="approved" className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Approve & award XP</button><button disabled={pending} name="decision" value="rejected" className="rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-800 disabled:opacity-50">Reject</button></div>;
}
function requestTitle(r:CatalogRequest,courses:CatalogCourse[]){
 return r.kind==="course"?r.course_name??"Course":(courses.find(c=>c.id===r.course_id)?.name??"Course")+" · "+r.tee_box;
}
function requestDetails(r:CatalogRequest){
 return r.kind==="course"?[r.city,r.state,r.country].filter(Boolean).join(", "):segmentLabel(r.segment)+" · "+ratingCategoryLabel(r.rating_category)+" · Par "+r.par+" · Rating "+r.course_rating+" · Slope "+r.slope_rating;
}
export function ContributionBadges({rewards}:{rewards:CatalogRewards}){
 return <div className="grid gap-3 sm:grid-cols-2">{CATALOG_BADGES.map(b=>{
  const earned=rewards.badges.some(a=>a.badge_key===b.key);
  return <div key={b.key} className={`rounded-xl border p-4 ${earned?"border-emerald-300 bg-emerald-50":"border-slate-200 bg-slate-50"}`}>
   <p className="text-2xl">{b.icon}</p><h3 className="mt-2 font-bold">{b.name}</h3>
   <p className="mt-1 text-sm text-slate-600">{earned?"Unlocked":Math.min(rewards.approvedCount,b.target)+" / "+b.target+" approved contributions"}</p>
   <progress className="mt-2 h-2 w-full accent-emerald-700" aria-label={b.name+" progress"} value={Math.min(rewards.approvedCount,b.target)} max={b.target}/>
  </div>;
 })}</div>;
}
export default function CatalogContributions({catalog}:{catalog:CatalogUI}){
 const [kind,setKind]=useState<"tee"|"course">("tee");

 const [visible,setVisible]=useState(8);
 const [courseSearch,setCourseSearch]=useState("");
 const [courseId,setCourseId]=useState("");
 const lookup=useCourseSearch(courseSearch,catalog.courses);
 return <section id="course-catalog" className="mt-8 scroll-mt-6">
  <div className="flex flex-wrap items-end justify-between gap-3">
   <div><h2 className="text-2xl font-extrabold">Build the course catalog</h2><p className="mt-1 text-sm text-slate-600">Missing a tee or course? Help other golfers log accurate scores and earn lifetime Career XP.</p></div>
   <a href="#staging-submit" className="text-sm font-bold text-emerald-800 underline">Back to scorecard</a>
  </div>
  {catalog.notice&&notices[catalog.notice]&&<p role="status" className={`mt-4 rounded-lg p-3 text-sm font-semibold ${["submitted","approved","rejected","tee_decided"].includes(catalog.notice)?"bg-emerald-50 text-emerald-900":"bg-amber-50 text-amber-900"}`}>{notices[catalog.notice]}</p>}
  {catalog.teeExceptions&&<TeeExceptionQueue items={catalog.teeExceptions}/>}
  <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
   <div className="rounded-2xl border bg-white p-5 sm:p-6">
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={()=>setKind("tee")} aria-pressed={kind==="tee"} className={`rounded-lg px-4 py-2 text-sm font-bold ${kind==="tee"?"bg-emerald-800 text-white":"border bg-white"}`}>Add a tee</button>
      <button type="button" onClick={()=>setKind("course")} aria-pressed={kind==="course"} className={`rounded-lg px-4 py-2 text-sm font-bold ${kind==="course"?"bg-emerald-800 text-white":"border bg-white"}`}>Add a course</button>
    </div>
    <p className="mt-3 font-bold text-emerald-800">+{kind==="tee"?TEE_CONTRIBUTION_XP:COURSE_CONTRIBUTION_XP} XP after confirmation</p>
    <form key={kind} action={submitCatalogContribution} className="mt-4 space-y-3">
     <input name="kind" type="hidden" value={kind}/>
     {kind==="tee"?<>
      <label className={caption}>Search by course name<input type="search" value={courseSearch} onChange={e=>{setCourseSearch(e.target.value);setCourseId("");}} className={field} placeholder="Enter at least 2 characters"/></label><label className={caption}>Course directory<select name="course_id" className={field} required value={courseId} onChange={e=>setCourseId(e.target.value)}><option value="" disabled>{lookup.pending?"Searching…":lookup.error?"Search unavailable":lookup.courses.length?"Select a course":"No matching course"}</option>{lookup.courses.map(c=><option key={c.id} value={c.id}>{c.name}{c.city?", "+c.city:""}{c.state?", "+c.state:""}{c.identity_source==="legacy_directory"?" · Directory listing":""}</option>)}</select></label>
      <TeeFields/>
     </>:<>
      <label className={caption}>Course name<input name="course_name" required maxLength={120} className={field}/></label>
      <div className="grid gap-3 sm:grid-cols-2"><label className={caption}>City<input name="city" maxLength={80} required className={field}/></label><label className={caption}>State / region<input name="state" maxLength={80} required className={field}/></label></div>
      <label className={caption}>Country<input name="country" maxLength={80} defaultValue="USA" required className={field}/></label>
      <p className="text-xs text-slate-600">After approval, you can submit the course’s individual tee configurations.</p>
     </>}
     <SourceField/>
     <p className="text-xs text-slate-600">Enter only tee details you have permission to share. New tees are playable immediately. Three other golfers must confirm the values after playing. Unusual values and reports go to review. Keep personal information out of shared sources.</p>
     <SubmitButton disabled={kind==="tee"&&!courseId}/>
    </form>
   </div>
   <div className="rounded-2xl border bg-white p-5 sm:p-6">
    <h3 className="text-xl font-extrabold">Your contributions</h3>
    <div className="mt-3 grid grid-cols-2 gap-3">
     <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-900">Approved entries</p><p className="mt-1 text-3xl font-black text-emerald-950">{catalog.rewards.approvedCount}</p></div>
     <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-900">Contribution XP</p><p className="mt-1 text-3xl font-black text-emerald-950">+{catalog.rewards.xp.toLocaleString("en-US")}</p></div>
    </div>
    <p className="mt-3 text-xs text-slate-600">Contributions increase lifetime Career Level, not seasonal playing XP or skill ratings.</p>
    <div className="mt-4"><ContributionBadges rewards={catalog.rewards}/></div>
    <div className="mt-5 space-y-3">
      {catalog.mine.slice(0,visible).map(r=><div key={r.id} className="rounded-lg border p-3">
       <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold">{requestTitle(r,catalog.courses)}</p><span className={`rounded-full px-2 py-1 text-xs font-bold capitalize ${r.status==="approved"?"bg-emerald-100 text-emerald-900":r.status==="rejected"?"bg-red-100 text-red-900":"bg-amber-100 text-amber-900"}`}>{r.status==="pending"&&r.community_tee_id&&!r.needs_review?"Provisional":r.status}</span></div>
       <p className="mt-1 text-sm text-slate-600">{requestDetails(r)}</p>
       {r.review_reason&&<p className="mt-2 text-xs text-slate-600">Review: {r.review_reason}</p>}
       {r.status==="approved"&&<p className="mt-2 text-sm font-bold text-emerald-800">+{catalog.rewards.awards.find(a=>a.request_id===r.id)?.xp??0} XP saved</p>}
      </div>)}
      {!catalog.mine.length&&<p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No contributions yet.</p>}
      {visible<catalog.mine.length&&<button type="button" className="text-sm font-bold text-emerald-800 underline" onClick={()=>setVisible(v=>v+8)}>Show more entries</button>}
    </div>
   </div>
  </div>
  {catalog.reviewer&&<section id="catalog-review" className="mt-4 rounded-2xl border border-emerald-300 bg-white p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl font-extrabold">Catalog review queue</h3><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">Authorized reviewer</span></div>
    <p className="mt-1 text-sm text-slate-600">Review the source, course identity, rating category and layout. Approve only accurate, unique entries. Your own proposals require another reviewer.</p>
    {catalog.reports.map(report=>{
     const t=catalog.teeDetails[report.tee_id];
     return t&&<article className="mt-3 rounded-xl border bg-white p-3" key={report.id}>
       <h4 className="font-bold">{t.course_name} · {t.tee_box} · {segmentLabel(t.segment)} · {ratingCategoryLabel(t.rating_category)}</h4>
       <p>Par {t.par} · Rating {t.course_rating} · Slope {t.slope_rating}</p>
       <p className="break-words">Reported issue · {report.reason}</p>
       {t.trust==="provisional"?<p>Review the original submission below.</p>:<ResolveTee tee={t}/>}
     </article>;
    })}
    {catalog.pending.length===0&&<p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No other contributions awaiting review.</p>}
    <div className="mt-4 grid gap-3 lg:grid-cols-2">
     {catalog.pending.map(r=><div key={r.id} className="rounded-xl border p-4">
      <div className="flex flex-wrap gap-2 justify-between"><h4 className="font-bold">{requestTitle(r,catalog.courses)}</h4><span className="text-xs font-bold text-emerald-800">+{r.kind==="course"?COURSE_CONTRIBUTION_XP:TEE_CONTRIBUTION_XP} XP</span></div>
      <p className="mt-1 text-sm text-slate-600">{requestDetails(r)}</p>
      <p className="mt-3 break-words rounded-lg bg-slate-50 p-3 text-sm"><strong>Source:</strong> {r.source_reference}</p>
      <form action={reviewCatalogContribution} className="mt-3 space-y-3">
       <input type="hidden" name="request_id" value={r.id}/>
       <label className={caption}>Review reason<input name="reason" className={field} required maxLength={500} placeholder="Verified against scorecard / reason for rejection"/></label>
       <ReviewButtons/>
      </form>
     </div>)}
    </div>
    {catalog.pending.length===50&&<p className="mt-3 text-xs text-slate-600">Showing the oldest 50 pending requests. Further requests appear as reviews are completed.</p>}
  </section>}
 </section>;
}

export function SourceField(){
 return (<label className={caption}>Rating source or course reference<textarea name="source_reference" required minLength={5} maxLength={500} rows={3} className={field} placeholder="Official scorecard or course website reference."/></label>);
}
export function TeeFields(){
 const [segment,setSegment]=useState("full");
 return <>
      <label className={caption}>Tee name<input name="tee_box" className={field} required maxLength={80} placeholder="e.g. Blue"/></label>
      <div className="grid gap-3 sm:grid-cols-2">
       <label className={caption}>Layout<select name="segment" className={field} value={segment} onChange={e=>setSegment(e.target.value)}><option value="full">Full 18 holes</option><option value="front">Front 9</option><option value="back">Back 9</option></select></label>
       <label className={caption}>Rating category<select name="rating_category" required defaultValue="" className={field}><option value="" disabled>Choose rating category</option><option value="men">Men’s rating</option><option value="women">Women’s rating</option></select></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
       <label className={caption}>Par<input key={"par"+segment} name="par" className={field} type="number" min={segment==="full"?60:27} max={segment==="full"?80:45} step={1} placeholder={segment==="full"?"72":"36"} required/></label>
       <label className={caption}>Course rating<input key={"rating"+segment} name="course_rating" className={field} type="number" min={segment==="full"?45:20} max={segment==="full"?85:45} step={0.1} placeholder={segment==="full"?"71.8":"35.9"} required/></label>
       <label className={caption}>Slope<input name="slope_rating" className={field} type="number" min={55} max={155} step={1} placeholder="125" required/></label>
      </div>
      <p className="text-xs text-slate-600">Use the rating for the selected layout and category, not the full-course rating for nine holes.</p>

 </>;
}
