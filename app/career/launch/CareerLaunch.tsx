import { RATING_NOTICE, RATING_SHORT } from "@/lib/rating-research/rating-notice";
import Link from "next/link";


import { CAREER_PRO_PRICE, FREE_FEATURES, PRO_FEATURES, PLAN_FAIRNESS } from "@/lib/career-preview/membership-offering";

export default function CareerLaunch({ signup, preview }: {signup: boolean; preview: boolean}) {
  const signIn = preview ? "/career?mode=empty" : "/career";
  return <main className="rg-launch">
    <header className="rg-launch-nav">
      <Link href="/career/launch" className="rg-launch-brand">RANKED<span>GOLF</span></Link>
      <nav aria-label="Career overview"><a href="#play">How it works</a><a href="#plans">Membership</a><Link className="rg-launch-nav-login" href={signIn}>{preview ? "Try sample" : "Sign in"} ↗</Link></nav>
    </header>
    <section className="rg-launch-hero">
      <div className="rg-launch-content">
        <p className="rg-launch-eyebrow">Career Mode · Ranked Golf</p>
        <h1>Your golf career<br/>starts <em>here.</em></h1>
        <p>Every scorecard, practice session and simulator round is a new opportunity to improve. Earn your rating, build your record and unlock rewards year-round.</p>
        <div className="rg-launch-ctas"><a className="rg-launch-primary" href={signup?"/career?mode=signup":"/career"}>{signup?"Start for free":"Open Career Mode"} ↗</a><Link className="rg-launch-secondary" href={signIn}>{preview?"Explore fictional career":"Sign in"}</Link></div>
        <p className="rg-launch-note">{signup?"No payment required to start.":"Sign in with your existing Ranked Golf account."}</p>
      </div>
    </section>
    <section className="rg-launch-section" id="play">
      <p className="rg-launch-eyebrow">Three ways to progress</p><h2>Make every golf day count.</h2>
      <div className="rg-launch-grid">
        <article><div className="rg-launch-icon" aria-hidden="true">⚑</div><h3>Outdoor</h3><p>Log your rounds, see your rating and chase personal records. Eligible 18-hole rounds build your Career Rating. {RATING_SHORT}</p></article>
        <article><div className="rg-launch-icon" aria-hidden="true">▣</div><h3>Simulator</h3><p>Keep playing through winter. Earn Simulator XP and levels, track separate ratings, join community competitions and pursue indoor milestones.</p></article>
        <article><div className="rg-launch-icon" aria-hidden="true">◎</div><h3>Training</h3><p>Practice deliberately, log drills and sessions indoors or outdoors, and earn training XP within daily limits.</p></article>
      </div>
      <div className="rg-launch-season"><div><p className="rg-launch-eyebrow">January 1 – March 31, 2027</p><h2>Road to Spring</h2><p>Build momentum before the outdoor season. Play, practice, and progress through seasonal goals and rewards.</p></div><div className="rg-launch-season-badge" aria-hidden="true">2027<br/><span>SEASON 01</span></div></div>
    </section>
    <section className="rg-launch-section" id="plans">
      <p className="rg-launch-eyebrow">Choose your career</p><h2>Free to play. Pro to go deeper.</h2>
      <p className="rg-launch-intro">{PLAN_FAIRNESS}</p>
      <div className="rg-launch-plans">
        <article><h3>Career Free</h3><p className="rg-launch-price">$0 <span>/ month</span></p><ul>{FREE_FEATURES.map(item=><li key={item}>{item}</li>)}</ul></article>
        <article className="rg-launch-pro"><h3>Career Pro</h3><p className="rg-launch-price">{CAREER_PRO_PRICE} <span>/ month + applicable tax</span></p><ul>{PRO_FEATURES.map(item=><li key={item}>{item}</li>)}</ul></article>
      </div>
      <p className="rg-launch-disclaimer">Pro renews monthly until canceled. {RATING_NOTICE} <Link className="underline" href="/disclaimer#ratings">How ratings work</Link></p>
      <a className="rg-launch-primary" href={signup?"/career?mode=signup":"/career"}>{signup?"Start for free":"Open Career Mode"} ↗</a>
    </section>
    <footer className="rg-launch-footer"><strong>RANKED GOLF</strong><span><Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/refund-policy">Refunds</Link></span></footer>
  </main>;
}
