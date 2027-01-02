import { founderGrantStatus, type FounderGrant } from "@/lib/career-staging/founder-grant";
import type { LegacyProgress } from "@/lib/career-staging/legacy";
import { buildCareerSnapshot, exclusionLabels } from "@/lib/career-preview/snapshot";

const number=(n:number)=>n.toLocaleString("en-US");
export function CareerPioneer({legacy,today,founderGrant}:{legacy:LegacyProgress;today:string;founderGrant?:FounderGrant|null}){
 const career=buildCareerSnapshot(legacy.rounds,today), excluded=new Map(career.excluded.map(r=>[r.id,r.reason]));
 return <section className="rg-stat-card mt-5" id="career-legacy" aria-label="Career Pioneer legacy progress">
  <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="rg-kicker">Your legacy carries forward</p><h2 className="text-2xl font-extrabold">🏆 Career Pioneer</h2><p className="mt-2 rg-muted">Exclusive launch collectible · Legendary</p></div><span className="rg-plan-chip">+{number(legacy.pioneerXP)} XP</span></header>
  {founderGrant&&<div className="mt-4 rounded-xl border border-emerald-600/40 bg-emerald-950/30 p-4"><h3 className="font-bold">Founding Member · Pro extension</h3><p className="text-sm rg-muted mt-1">{founderGrantStatus(founderGrant,today)==="expired"?"Complimentary extension ended March 31, 2027.":"Complimentary Pro through March 31, 2027 (Eastern time)."} Complimentary membership is separate from paid billing.</p></div>}
  <p className="mt-3 rg-muted">Thank you for helping shape Ranked Golf. Your earlier earned XP and history stay yours, and you receive a one-time Pioneer launch bonus. New Career rewards use new activity only.</p>
  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
   {[["Carried-over XP",number(legacy.legacyXP)],["Pioneer XP",number(legacy.pioneerXP)],["Archived scorecards",legacy.rounds.length],["Legacy achievements",legacy.achievements.length]].map(([label,value])=><div key={label} className="rg-stat-card"><p className="text-sm rg-muted">{label}</p><p className="mt-1 text-xl font-extrabold">{value}</p></div>)}
  </div>
  <p className="mt-3 text-sm rg-muted">{legacy.founding?"🏛️ Founding Member retained · ":""}{legacy.badges.length} legacy badges · {legacy.practiceCount} practice logs · {legacy.referralCount} referrals · {legacy.challengeCount} challenge records · {legacy.missionCount} mission records.</p>
  <details className="mt-4 rounded-xl border p-4"><summary className="cursor-pointer font-semibold">View legacy achievements and badges</summary><div className="mt-3 flex flex-wrap gap-2">{legacy.achievements.map((a,i)=><span key={a.key+":"+i} className="rounded-lg border px-3 py-2 text-sm">{a.icon||"🏅"} {a.name}</span>)}{legacy.badges.map((b,i)=><span key={"badge:"+b.key+":"+i} className="rounded-lg border px-3 py-2 text-sm">{b.icon||"🏅"} {b.name}</span>)}</div></details>
  <details className="mt-3 rounded-xl border p-4"><summary className="cursor-pointer font-semibold">View archived scorecards ({legacy.rounds.length})</summary><div className="mt-3 space-y-2">
   {legacy.rounds.map(r=><article key={r.id} className="rounded-lg border p-3 text-sm"><strong>{r.course_name||"Course unavailable"} · {r.score??"—"} strokes / {r.holes??"—"} holes</strong><p className="rg-muted">{r.played_at||"Date unavailable"} · {r.tee_box||"Tee unavailable"} · {excluded.has(r.id)?exclusionLabels[excluded.get(r.id)!]:r.holes===9?"Nine-hole record; no Career Rating":"Eligible historical individual scorecard"}</p>{legacy.proofIds?.includes(r.id)&&<a className="block underline" href={"/api/round-proof?id="+encodeURIComponent(r.id)}>Open private proof</a>}</article>)}
   {!legacy.rounds.length&&<p className="rg-muted">No archived rounds yet.</p>}
  </div></details>
  <p className="mt-3 text-xs rg-muted">Legacy scores may contribute to your personal Career Rating and records, not official competition standings or newly awarded XP. Historical rating inputs were self-reported and may need review.</p>
 </section>;
}
