"use client";
import {useFormStatus} from "react-dom";
import {ratingCategoryLabel,segmentLabel,type TeeException} from "@/lib/career-staging/catalog";
import {decideTeeException} from "./staging-actions";

function Decisions({proposal}:{proposal:boolean}){
 const {pending}=useFormStatus();
 return <div className="mt-3 flex flex-wrap gap-2">
  <button disabled={pending} name="operation" value={proposal?"approved":"restore"} className="rounded-lg bg-emerald-800 px-4 py-2 font-bold text-white disabled:opacity-50">{proposal?"Verify tee & award 100 XP":"Keep current values"}</button>
  <button disabled={pending} name="operation" value={proposal?"rejected":"retire"} className="rounded-lg border border-red-300 px-4 py-2 font-bold text-red-800 disabled:opacity-50"
    onClick={e=>{if(!window.confirm("Remove this tee from future play and standings? Existing scorecards will remain."))e.preventDefault()}}>{proposal?"Reject tee":"Retire tee"}</button>
 </div>;
}

export default function TeeExceptionQueue({items}:{items:TeeException[]}){
 return <section aria-label="Tee Reviewer" className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-slate-900">
  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Tee Reviewer</p>
  <h3 className="mt-1 text-xl font-bold">Tee exceptions · {items.length}{items.length===50?"+":""}</h3>
  {!items.length?<p className="mt-2">No tee exceptions need your review.</p>:<p className="mt-2 text-sm">Check the exact layout and rating category against a current scorecard. Your own contributions and reports require a different reviewer.</p>}
  {items.map(t=><article className="mt-3 min-w-0 rounded-xl border bg-white p-4 text-sm [overflow-wrap:anywhere]" key={t.tee_id}>
   <h4 className="font-bold">{t.course_name} · {t.tee_box}</h4>
   <p>{[t.city,t.state].filter(Boolean).join(", ")} · {segmentLabel(t.segment)} · {ratingCategoryLabel(t.rating_category)}</p>
   <p className="mt-2 font-bold">Par {t.par} · Rating {Number(t.course_rating).toFixed(1)} · Slope {t.slope_rating}</p>
   <p className="mt-1">Source · {t.source_reference}</p>
   {!t.reports.length?<p className="mt-2 text-amber-900">Unusual rating or slope</p>:t.reports.map((r,i)=><p key={i} className="mt-2 rounded bg-amber-50 p-2">Report · {r}</p>)}
   <form action={decideTeeException} className="mt-3">
    <input type="hidden" name="target" value={t.tee_id}/>
    <label className="font-semibold">Decision reason<textarea name="note" required minLength={5} maxLength={400} rows={2} className="mt-1 block w-full rounded-lg border p-2 text-base" placeholder="Cite the checked source. Omit personal information."/></label>
    <Decisions proposal={!!t.request_id}/>
   </form>
  </article>)}
 </section>;
}
