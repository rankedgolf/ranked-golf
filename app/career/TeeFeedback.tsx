"use client";
import {useActionState} from "react";
import type {StagingTee} from "@/lib/career-staging/types";
import {segmentLabel,ratingCategoryLabel,type CatalogUI} from "@/lib/career-staging/catalog";
import {teeFeedback} from "./staging-actions";

export function trustLabel(t:StagingTee){
 if(t.trust==="retired")return "Retired";
 if(t.flagged)return "Under review";
 if(t.source_kind==="fictional_fixture")return "Test tee";
 return t.trust==="verified"?"Verified":t.trust==="community"?"Community confirmed":"Provisional · "+t.confirmations+"/3";
}
const messages:Record<string,string>={
 counted:"Thanks. Your confirmation was counted.",already:"Already recorded.",community:"Community confirmed. The contributor earned 100 XP.",
 queued:"Report queued for independent review. Existing standings are unchanged.",
 reported:"Report sent. This tee is under review.",denied:"This action needs an independent eligible account.",
 invalid:"Enter a reason of 5–400 characters.",failed:"Unable to save. Check the daily report limit or try again."
};
export function ResolveTee({tee}:{tee:StagingTee}){
 const [result,action,busy]=useActionState(teeFeedback,"");
 return <form action={action} className="mt-3 space-y-2">
  <input type="hidden" name="target" value={tee.id}/>
  <label>Review reason<input required minLength={5} maxLength={400} name="note" className="block w-full rounded-lg border p-2"/></label>
  <button disabled={busy} className="mr-3 font-bold text-emerald-800" name="operation" value="restore">Keep current values</button>
  <button disabled={busy} className="text-red-800" name="operation" value="retire">Retire tee</button>
  <p role="status">{messages[result]}</p>
 </form>;
}
export default function TeeFeedback({tee,catalog}:{tee?:StagingTee;catalog:CatalogUI}){
 const [result,action,busy]=useActionState(teeFeedback,"");
 if(!tee||tee.source_kind==="fictional_fixture")return null;
 const owner=catalog.mine.some(r=>r.community_tee_id===tee.id);
 const eligible=!owner&&Object.values(catalog.played).includes(tee.id);
 const updated=result==="reported"?"Under review":result==="community"?"Community confirmed":result==="counted"?"Provisional · confirmation saved":trustLabel(tee);
 return <section className="my-4 rounded-xl border border-emerald-200 bg-white p-4 text-sm text-slate-900">
  <h3 className="font-bold">{tee.course_name} · {tee.tee_box} · {updated}</h3>
  <p>{segmentLabel(tee.segment)} · {ratingCategoryLabel(tee.rating_category)} · Par {tee.par} · Rating {Number(tee.course_rating).toFixed(1)} · Slope {tee.slope_rating}</p>
  {tee.trust==="provisional"&&!tee.flagged&&result!=="community"&&result!=="reported"&&<>
   <p className="mt-2">Personal XP applies immediately. Standings wait for three other golfers to confirm the scorecard or an independent review.</p>
   {eligible&&!result&&<form action={action} className="mt-3">
    <input type="hidden" name="target" value={tee.id}/>
    <button name="operation" value="confirm" disabled={busy} className="rounded-lg bg-emerald-800 px-4 py-2 font-bold text-white">I checked these values against the scorecard</button>
   </form>}
  </>}
  {(tee.flagged||tee.trust==="retired"||result==="reported")&&<p>Scores on this tee are excluded from standings.</p>}
  {tee.trust!=="retired"&&result!=="reported"&&result!=="queued"&&<details className="mt-2">
   <summary className="cursor-pointer font-bold underline">Report incorrect tee details</summary>
   <form action={action} className="mt-2">
    <input type="hidden" name="target" value={tee.id}/>
    <label>What needs correcting? Include a scorecard reference and omit personal details.
     <textarea name="note" minLength={5} maxLength={400} required className="my-2 block w-full rounded-lg border p-2"/>
    </label>
    <button disabled={busy} name="operation" value="report" className="font-bold text-emerald-800">Send report</button>
   </form>
  </details>}
  {result&&<p role="status" className="mt-2 font-bold">{messages[result]}</p>}
 </section>;
}
