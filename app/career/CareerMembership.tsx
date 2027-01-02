import {useRef,useState} from "react";
import type { MembershipProgress } from "@/lib/career-staging/progression";
import { CAREER_PRO_PRICE, FREE_FEATURES, PRO_FEATURES, PLAN_FAIRNESS } from "@/lib/career-preview/membership-offering";

import { founderGrantStatus, type FounderGrant } from "@/lib/career-staging/founder-grant";

type MembershipAccess = { founderGrant?: FounderGrant | null; founderToday?: string; hasPaidSubscription: boolean; needsBillingAccess?: boolean };
const founderMessage = "Complimentary Pro through March 31, 2027 (Eastern time).";

function planDisplay(access: MembershipAccess, pro: boolean) {
  const founder = !!access.founderGrant && !!access.founderToday &&
    founderGrantStatus(access.founderGrant, access.founderToday) === "active";
  const paid = access.hasPaidSubscription;
  return { founder, paid, showPrice: paid || (!founder && !pro) };
}

export function CareerPlanHub({membership,access,started,billingEnabled=false,billingNotice}:{access:MembershipAccess;membership:MembershipProgress;started:boolean;billingEnabled?:boolean;billingNotice?:string|null}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const lock=useRef(false);
  async function openBilling(action:"checkout"|"portal"){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");
    try{
      const res=await fetch("/api/career/billing/"+action,{method:"POST"});
      const data=await res.json().catch(()=>null);
      if(!res.ok||!data?.url)throw new Error(data?.error||"Billing is unavailable.");
      const url=new URL(data.url);
      if(url.protocol!=="https:"||url.hostname!==(action==="checkout"?"checkout.stripe.com":"billing.stripe.com"))throw new Error("Unrecognized billing destination.");
      window.location.assign(url.href);
    }catch(e){setError(e instanceof Error?e.message:"Billing unavailable.");lock.current=false;setBusy(false);}
  }
  const pro=membership.plan==="pro";
  const { founder, paid, showPrice } = planDisplay(access,pro);
  return <section id="career-membership" aria-label="Compare Career plans">
    <div className="rg-membership-hero">
      <div>
        <p className="rg-kicker">{founder?"Founding Member":"Your golf career. Your way."}</p>
        <h2>{founder?"Complimentary Pro through March 31, 2027":pro?"Make the most of Career Pro":"Play for free. Improve with Pro."}</h2>
        <p>{founder
          ? paid ? "Your founder benefit ends March 31, Eastern time. Your paid subscription is separate."
            : "Your founder benefit ends March 31, Eastern time. It won’t renew automatically or start a paid subscription."
          : pro?"Your premium quests, insights and reward tracks are unlocked. Choose your next improvement goal.":"Track every round, practice and personal breakthrough free. Pro gives you the insights and challenges to make your next golf day more purposeful."}</p>
        <span className="rg-plan-badge rg-plan-pro">{pro?"PRO · ACTIVE":"YOUR PLAN · FREE"}</span>
      </div>
      {showPrice&&<div className="rg-membership-price"><strong>{CAREER_PRO_PRICE}</strong><span> / month</span><p>{billingEnabled?"Renews monthly · plus applicable tax":"Planned membership price · plus applicable tax"}</p></div>}
    </div>
    {showPrice&&billingEnabled&&billingNotice==="success"&&<p role="status" className="rg-stat-card mt-4">{pro?"Pro is active. Your coaching and premium rewards are unlocked.":"Waiting for Stripe to confirm payment. Reload to check your membership."}</p>}
    {showPrice&&billingEnabled&&billingNotice==="cancelled"&&<p role="status" className="rg-stat-card mt-4">Checkout canceled. Your Free progress is unchanged.</p>}
    {error&&<p role="alert" className="rg-stat-card mt-4 text-red-800">{error}</p>}
    <div className="rg-membership-grid" aria-label="Membership features">
      <article className="rg-stat-card rg-membership-card">
        <div className="rg-membership-card-title"><h3>Career Free</h3>{!pro&&<span className="rg-plan-badge">CURRENT PLAN</span>}</div>
        {showPrice&&<p className="rg-membership-card-price">$0 <span>/ month</span></p>}
        <p className="rg-muted text-sm">Everything you need to build a golf career.</p>
        <ul>{FREE_FEATURES.map(feature=><li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul>
        <a className="rg-outline-button" href={started?"#career-heading":"#career-setup"}>{pro?"Back to your career":started?"Continue with Free":"Start your free career"} ↗</a>
      </article>
      <article className="rg-stat-card rg-membership-card rg-membership-premium">
        <div className="rg-membership-card-title"><h3>Career Pro</h3><span className="rg-plan-badge rg-plan-pro">{pro?"CURRENT PLAN":"PRO"}</span></div>
        {showPrice?<p className="rg-membership-card-price">{CAREER_PRO_PRICE} <span>/ month + applicable tax{billingEnabled?" · recurring":" · planned"}</span></p>:<p className="text-sm font-bold">{founder?"Included with founding membership":"Pro access included"}</p>}
        <p className="rg-muted text-sm">A personalized improvement plan and more goals to chase.</p>
        <ul>{PRO_FEATURES.map(feature=><li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul>
        {pro||founder?<a className="rg-primary-button" href="#pro-coach-quests">Open my coaching quests ↗</a>:billingEnabled?<button type="button" className="rg-primary-button" disabled={busy} onClick={()=>void openBilling("checkout")}>{busy?"Opening Stripe…":"Subscribe to Pro · $5.99/mo + tax ↗"}</button>:<span>Checkout unavailable</span>}
        {showPrice&&<p className="text-xs rg-muted">{billingEnabled?"Renews monthly until canceled. Applicable taxes are calculated at checkout and on renewals. Cancel anytime using Stripe's subscription portal. Founding and manual access are independent of billing.":pro?"Your membership is active.":"Checkout is currently unavailable."}</p>}
        {(paid||(!founder&&access.needsBillingAccess))&&billingEnabled&&<button type="button" className="rg-outline-button" disabled={busy} onClick={()=>void openBilling("portal")}>Manage subscription ↗</button>}
      </article>
    </div>
    <h2 className="rg-membership-heading">What Pro helps you do</h2>
    <div className="rg-membership-benefits">
      <article className="rg-stat-card"><p className="rg-kicker">Play with purpose</p><h3>Career Coach</h3><p>Your weekly and monthly quests adapt to your history. After three rated rounds, unlock a suggested score target for your latest rated tee.</p><a className="rg-text-link" href="#pro-coach-quests">{pro?"My quests":"Explore coaching quests"} ↗</a></article>
      <article className="rg-stat-card"><p className="rg-kicker">See improvement</p><h3>Performance insights</h3><p>Compare recent ratings and repeat-tee scores. See 30- and 90-day form; compare matching training drills after two sessions.</p><a className="rg-text-link" href="#pro-coach-analytics">{pro?"My analytics":"Explore analytics"} ↗</a></article>
      <article className="rg-stat-card"><p className="rg-kicker">Chase rewards</p><h3>Premium challenges</h3><p>Complete weekly, monthly and season-long goals for collectible crests, plus the premium Playing Season Pass reward track.</p><a className="rg-text-link" href="#pro-challenges">{pro?"My challenges":"Preview challenges"} ↗</a><a className="rg-text-link" href="#season-pass">View season rewards ↗</a></article>
    </div>
    <aside className="rg-stat-card rg-membership-fairness"><h3>Every golfer competes on the same terms.</h3><p>{PLAN_FAIRNESS}</p><p>Official sanctioned competition is separate and not included in this membership. Pro is not an official handicap or rating certification. Free progress stays yours; Pro-only crests depend on eligible activity logged with Pro access.</p></aside>
    <a className="rg-outline-button mt-5" href="#career-heading">← Back to Career Home</a>
  </section>;
}


const value = (n: number | null) => n === null ? "—" : n.toFixed(1);

export function CareerMembershipCard({ membership,access,billingEnabled=false }: { access:MembershipAccess;membership: MembershipProgress;billingEnabled?:boolean }) {
  const pro = membership.plan === "pro";
  const { founder, paid } = planDisplay(access,pro);
  return <section className="rg-stat-card" aria-label="Career membership">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="rg-kicker">Your membership</p>
        <h2 className="mt-1 text-xl font-extrabold">{pro ? "Career Pro" : "Career Free"}</h2>
      </div>
      <span className={pro?"rounded-full bg-emerald-900 px-3 py-1 text-xs font-bold text-white":"rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700"}>
        {pro?"PRO · ACTIVE":"FREE"}
      </span>
    </div>
    {founder&&<p className="mt-3 text-sm font-bold">{founderMessage}</p>}
    <p className="mt-3 text-sm leading-6 rg-muted">{pro?"Your personalized coaching quests, Pro challenges, collectible crests, premium seasonal rewards, detailed rating analytics and matching-setup drill insights are unlocked.":"Log unlimited rounds and training sessions within the daily credit limits, develop your rating, earn XP, unlock core achievements and complete regular challenges for free."}</p>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <a href="#career-membership" className="rg-outline-button">{pro?"View membership":billingEnabled?"Compare plans · $5.99/mo":"Compare plans · $5.99/mo planned"} ↗</a>
      {paid&&billingEnabled&&<span className="text-xs text-slate-500">Monthly billing</span>}
    </div>
  </section>;
}

export function CareerProChallenges({ membership,billingEnabled=false }: { membership: MembershipProgress;billingEnabled?:boolean }) {
  const pro=membership.plan==="pro";
  return <section id="pro-challenges" className="scroll-mt-6 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="rg-kicker">Pro challenge track</p>
        <h2 className="mt-1 text-2xl font-extrabold">Go beyond your next round</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 rg-muted">Earn exclusive crests for consistent play. Ratings and core XP follow the same rules on both plans.</p>
      </div>
      <span className="rounded-full bg-emerald-900 px-3 py-1 text-xs font-bold text-white">{pro?"PRO ACTIVE":"PRO PREVIEW"}</span>
    </div>
    {!pro&&<div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"><strong>{billingEnabled?"$5.99/month plus applicable tax.":"Planned at $5.99/month plus applicable tax."}</strong> Your Free career stays intact. {billingEnabled?"Subscribe from your membership page.":"Checkout is currently unavailable."} <a className="font-bold underline" href="#career-membership">Compare plans ↗</a></div>}
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      {membership.challenges.map(goal=><article key={goal.key} className="rounded-xl border border-slate-200 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{goal.period==="season"?"Seasonal":goal.period==="month"?"Monthly":"Weekly"}</p>
        <h3 className="mt-2 font-extrabold">{goal.title}</h3>
        <p className="mt-2 text-sm text-slate-600">{goal.description}</p>
        <p className="mt-4 text-xs font-semibold text-slate-500">Reward: {goal.reward}</p>
        {(pro||goal.earned) ? <><progress className="mt-3 h-2 w-full accent-emerald-700" max={goal.target} value={goal.current} aria-label={goal.title+" progress"}/><p className="mt-1 text-sm font-bold text-emerald-800">{goal.earned?"✓ Earned":goal.current+" / "+goal.target}</p></> : <p className="mt-3 text-sm font-semibold text-slate-500">🔒 Pro required</p>}
        <p className="mt-2 text-xs text-slate-500">Period starts {goal.periodStart} UTC</p>
      </article>)}
    </div>
    <p className="mt-4 text-xs leading-5 text-slate-500">Only eligible scorecards saved while enrolled in Pro count; their played dates determine the period. Previously saved Free cards do not qualify retroactively. Crests are cosmetic, and earned crests stay in your collection after downgrading, subject to scorecard corrections.</p>
    {pro&&<a href="#staging-submit" className="rg-primary-button mt-4 inline-flex">Log your next round ↗</a>}
  </section>;
}

export function CareerProCollection({membership,openResult}:{membership:MembershipProgress;openResult:(id:string)=>void}) {
  return <section className="rg-stat-card" aria-label="Pro collection">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-extrabold">Pro crest collection</h2>
      <span className="text-sm font-bold text-emerald-800">{membership.collection.length} earned</span>
    </div>
    {membership.collection.length===0?<p className="mt-3 text-sm rg-muted">Your first Pro crest will appear here after completing a premium challenge.</p>:
      <div className="mt-4 grid gap-3 sm:grid-cols-3">{membership.collection.map(crest=><article key={crest.key} className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="text-2xl" aria-hidden="true">🏅</p><h3 className="mt-2 font-extrabold">{crest.title}</h3><p className="mt-1 text-xs text-slate-600">Earned {crest.earnedAt}</p>
        <button type="button" onClick={()=>openResult(crest.roundId)} className="mt-2 text-sm font-semibold text-emerald-800 underline">View qualifying round</button>
      </article>)}</div>}
    <a href="#pro-challenges" className="mt-4 inline-block text-sm font-semibold text-emerald-800 underline">View premium challenges ↗</a>
  </section>;
}

export function CareerProAnalytics({ membership }: { membership: MembershipProgress }) {
  const analytics=membership.analytics;
  return <section className="rg-stat-card" aria-label="Pro rating analytics">
    <p className="rg-kicker">Pro insights</p><h2 className="mt-2 text-xl font-extrabold">Performance breakdown</h2>
    {analytics?<><p className="mt-2 text-sm rg-muted">Your latest {analytics.recentCount} eligible 18-hole ratings (up to five). These insights do not affect your Career Rating.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Recent rating average",value(analytics.recentAverage)],["Best recent rating",value(analytics.bestRecent)],["Change vs prior five",analytics.trend===null?"—":(analytics.trend>0?"+":"")+value(analytics.trend)],["Rating spread",value(analytics.consistency)]].map(([label,number])=><div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-600">{label}</p><p className="mt-2 text-2xl font-extrabold tabular-nums">{number}</p></div>)}
      </div><p className="mt-3 text-xs leading-5 text-slate-500">Spread is standard deviation (lower means more consistent); requires three ratings. Change requires ten ratings, comparing the latest five with the five before them.</p></>:
      <><p className="mt-3 text-sm rg-muted">🔒 Compare recent form, rating consistency and your latest five rounds with Career Pro.</p><a href="#career-membership" className="mt-4 inline-block text-sm font-semibold text-emerald-800 underline">Explore Pro ↗</a></>}
  </section>;
}

