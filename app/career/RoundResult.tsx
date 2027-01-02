"use client";

import RatingGuide from "./RatingGuide";
import { RATING_SHORT, RATING_NOTICE } from "@/lib/rating-research/rating-notice";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { recordValue, type RoundResult as RoundResultData } from "@/lib/career-preview/progression";
import { CAREER_RATING_ESTABLISHED_ROUNDS } from "@/lib/rating-research/careerRating";
import type { RoundRewards } from "@/lib/career-preview/economy";
import { rewardCategory, rewardBar } from "./CareerRewards";
import type { ProgressNotice, Engagement } from "@/lib/career-preview/engagement";

import ShareRoundCard from "./ShareRoundCard";
import { RoadToSpringActivity } from "./RoadToSpring";
import type { RoadToSpring } from "@/lib/career-staging/road-to-spring";
import type { ShareCardData } from "@/lib/career-preview/social";

const rating = (n: number | null | undefined) => n == null ? "—" : n.toFixed(1);
const signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(1);

export default function RoundResult({ result, fresh, mode, rewards, notices, questChanges, shareCard, published, onPublish, onCommunity, onBack, onNext, catalogXP=0, trainingXP=0, simulatorXP=0, legacyOpeningXP=0, currentLifetimeXP, nextObjective, proCrests=[], seasonRewards=[],roadToSpring,onSeason }: {
  result: RoundResultData; fresh: boolean; mode: "sample" | "history" | "staging"; rewards: RoundRewards;
  notices: readonly ProgressNotice[];
  questChanges: NonNullable<ReturnType<Engagement["questChanges"]["get"]>>;
  shareCard: ShareCardData | null; published: boolean; onPublish:()=>void; onCommunity:()=>void;
  onBack: () => void; onNext: () => void; catalogXP?:number;trainingXP?:number;simulatorXP?:number;legacyOpeningXP?:number;currentLifetimeXP?:number;nextObjective?:ReactNode;proCrests?:{key:string;title:string}[];seasonRewards?:{key:string;title:string;emblem:string;season:string}[];roadToSpring?:RoadToSpring;onSeason?:()=>void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [result.round.id]);

  const { round, rated, before, after } = result;
  const newRecords = result.recordEvents.filter(record => record.status === "improved");
  const firstRecords = result.recordEvents.filter(record => record.status === "first");
  const ties = result.recordEvents.filter(record => record.status === "matched");
  const finished = result.challengeChanges.filter(change => change.completedNow).length + rewards.seasonChanges.filter(change => change.completedNow).length;
  const unlockedAchievements = notices.filter(n=>n.kind==="achievement");
  const completedQuests = questChanges.filter(q=>q.completed);
  const levelUp = rewards.afterLevel.level > rewards.beforeLevel.level;
  const toPar = round.score - round.par;
  const status = !after ? "Not rated yet" : result.ratedCount < CAREER_RATING_ESTABLISHED_ROUNDS ? "Provisional estimate" : "Established estimate";

  return <main id="career-main" tabIndex={-1} className="rg-subpage">
    <div className="mx-auto max-w-4xl">
      <button type="button" onClick={onBack} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:border-emerald-800">← Back to Career Mode</button>
      <header className="mt-6">
        <p className="text-sm font-bold text-emerald-800">{mode === "sample" ? "Fictional result · local preview" : mode==="staging"?"Saved scorecard · replayed result":"Local test history · replayed result"}</p>
        <h1 ref={heading} tabIndex={-1} className="mt-1 text-4xl font-extrabold tracking-tight outline-none sm:text-5xl">{fresh ? "Round complete!" : "Round results"}</h1>
        <p className="mt-2 text-slate-600">{round.course_name} · {round.tee_box} · {round.played_at}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {shareCard && <a href="#share-round" className="rounded-full bg-emerald-800 px-3 py-1.5 text-sm font-bold text-white">Share round card</a>}
          {rewards.earnedXP > 0 && <a href="#result-rewards" className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-900">+{rewards.earnedXP.toLocaleString("en-US")} {mode==="staging"?"Career XP":"preview XP"}</a>}
          {levelUp && catalogXP+trainingXP+simulatorXP+legacyOpeningXP===0 && <a href="#result-rewards" className="rounded-full bg-amber-100 px-3 py-1.5 text-sm font-bold text-amber-900">Level up! {rewards.afterLevel.level}</a>}
          {newRecords.length > 0 && <a href="#result-records" className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-900">🏆 {newRecords.length} personal record{newRecords.length === 1 ? "" : "s"}</a>}
          {finished > 0 && <a href="#result-challenges" className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-900">✓ {finished} challenge{finished === 1 ? "" : "s"} complete</a>}
          {unlockedAchievements.length > 0 && <a href="#result-engagement" className="rounded-full bg-amber-100 px-3 py-1.5 text-sm font-bold text-amber-900">🏅 {unlockedAchievements.length} achievement{unlockedAchievements.length===1?"":"s"}</a>}
          {completedQuests.length>0 && <a href="#result-engagement" className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-900">🎯 {completedQuests.length} quest stamp{completedQuests.length===1?"":"s"}</a>}
          {result.milestone !== null && <a href="#result-records" className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-900">Career milestone</a>}
        </div>
      </header>
      {roadToSpring&&<RoadToSpringActivity progress={roadToSpring} activityDate={round.played_at} onSeason={onSeason}/>}
      <div className="rg-result-hero mt-5 p-6 sm:p-8">
        <div className="grid gap-6 sm:grid-cols-[1.3fr_1fr] sm:items-center">
          <div>
            <p className="text-sm font-semibold text-emerald-100">{rated ? "Round Rating" : "9-hole scorecard"}</p>
            <p className="mt-2 rg-rating-number">{rated ? rating(rated.roundRating) : round.score}</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-emerald-100">{rated ? "Higher is better. This estimate uses the course rating and slope for your tees." : "This card builds your nine-hole records and playing goals. No 18-hole rating is calculated."}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:border-l sm:border-white/20 sm:pl-6">
            {[
              ...(rated ? [["Gross score", String(round.score)], ["Holes", String(round.holes)]] : []),
              ["Score to par", toPar === 0 ? "E" : toPar > 0 ? "+" + toPar : String(toPar)],
              ["Par", String(round.par)], ["Course rating", round.course_rating.toFixed(1)], ["Slope", String(round.slope_rating)],
            ].map(([label, value]) => <div key={label} className="rounded-lg bg-white/10 p-3">
              <p className="text-xs text-emerald-100">{label}</p><p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
            </div>)}
          </div>
        </div>
      </div>
      <section className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]" aria-label="Round progression">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Career Rating after this round</h2>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">{status}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-2xl font-bold text-slate-500 tabular-nums">{rating(before?.careerRating)}</span>
            <span className="text-xl text-slate-400" aria-hidden="true">→</span>
            <span className="text-4xl font-black text-emerald-900 tabular-nums">{rating(after?.careerRating)}</span>
            {result.ratingChange !== null && <span className={`rounded-lg px-2.5 py-1 text-sm font-bold ${result.ratingChange > 0 ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}>{signed(result.ratingChange)}</span>}
          </div>
          <p className="mt-3 text-sm text-slate-600">{RATING_SHORT}</p>
          <RatingGuide/>
          <p className="mt-3 text-sm leading-6 text-slate-600">{!rated ? "Nine-hole cards leave the 18-hole rating unchanged." :
            !before ? "Your first Career Rating is provisional." :
            result.establishedNow ? "Your fifth eligible rated round establishes your estimate." :
            (result.ratingChange ?? 0) < 0 ? "Every recent rated round matters. A lower rating does not remove career milestones or lifetime XP." :
            `${after?.countingRounds} recent eligible 18-hole rounds count toward this estimate.`}</p>
          <p className="mt-2 text-xs text-slate-500">Chronological replay from effective cards, not a saved official rating.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-bold">{mode==="staging"?"Saved Career XP from this card":"Preview XP from this card"}</h2>
          <p className="mt-3 text-4xl font-black tabular-nums text-emerald-900">+{rewards.earnedXP.toLocaleString("en-US")}</p>
          <p className="mt-1 text-sm text-slate-600">{rewards.beforeXP.toLocaleString("en-US")} → {rewards.afterXP.toLocaleString("en-US")} {catalogXP+trainingXP+simulatorXP+legacyOpeningXP>0?"playing XP":"lifetime XP"}</p>
          <p className="mt-4 text-xl font-bold">{catalogXP+trainingXP+simulatorXP+legacyOpeningXP>0?"Playing XP · ":""}{levelUp ? `Level ${rewards.beforeLevel.level} → ${rewards.afterLevel.level}` : `Level ${rewards.afterLevel.level}`}</p>
          <p className="mt-1 text-sm font-semibold text-emerald-800">{rewards.afterLevel.rank.icon} {rewards.afterLevel.rank.title}</p>
          {rewards.afterLevel.nextLevelXP !== null && <>
            <progress className={`mt-3 ${rewardBar}`} aria-label="XP progress after this round" max={rewards.afterLevel.nextLevelXP - rewards.afterLevel.levelStart} value={rewards.afterXP - rewards.afterLevel.levelStart} />
            <p className="mt-2 text-xs text-slate-600">{rewards.afterLevel.xpToNext.toLocaleString("en-US")} XP to next level</p>
          </>}
          {catalogXP+trainingXP+simulatorXP+legacyOpeningXP>0&&<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Current lifetime XP: {(currentLifetimeXP??0).toLocaleString("en-US")} (includes {catalogXP.toLocaleString("en-US")} contribution XP and {trainingXP.toLocaleString("en-US")} Training XP and {simulatorXP.toLocaleString("en-US")} Simulator XP{legacyOpeningXP>0?" and "+legacyOpeningXP.toLocaleString("en-US")+" legacy and Pioneer XP":""}).</p>}
          <p className="mt-3 text-xs leading-5 text-slate-500">Reward replay at this card&apos;s played-date position. No saved account XP changes.</p>
        </div>
      </section>

      {seasonRewards.length>0&&<section className="rg-stat-card mt-6"><h2 className="font-extrabold">Season Pass rewards</h2><div className="mt-3 flex flex-wrap gap-2">{seasonRewards.map(r=><span key={r.key} className="rg-coach-chip">{r.emblem} {r.title} · {r.season}</span>)}</div></section>}
      {proCrests.length>0&&<section className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5" aria-label="Pro challenge rewards">
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Pro challenge rewards</p>
        <h2 className="mt-2 text-xl font-extrabold">🏅 {fresh?"Challenge crest unlocked!":"Crests earned on this scorecard"}</h2>
        <div className="mt-3 flex flex-wrap gap-2">{proCrests.map(crest=><span key={crest.key} className="rounded-full border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900">{crest.title}</span>)}</div>
        <p className="mt-3 text-xs text-emerald-900">Saved to your Pro collection; your rating and core XP are unchanged.</p>
      </section>}
      {nextObjective&&<div className="mt-6">{nextObjective}</div>}
      {shareCard && <ShareRoundCard card={shareCard} published={published} onPublish={onPublish} onCommunity={onCommunity}/>}
      <section id="result-rewards" className="mt-6 scroll-mt-6" aria-label="XP and season rewards">
        <h2 className="text-2xl font-extrabold">{mode==="staging"?"Rewards earned":"Rewards earned in preview"}</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">XP breakdown</h3>
            {rewards.awards.length > 0 ? <div className="mt-3 space-y-2">
              {rewards.awards.map(award => <div key={award.key} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div><p className="text-sm font-semibold">{award.title}</p><p className="text-xs text-slate-500">{rewardCategory[award.category]}</p></div>
                <span className="text-sm font-bold tabular-nums text-emerald-800">+{award.xp} XP</span>
              </div>)}
            </div> : <p className="mt-3 text-sm leading-6 text-slate-600">No additional XP at this point in the replay. Daily play credit is capped; a round still contributes to eligible records and playing history.</p>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">{rewards.season.name} Challenge Pass</h3>
            <p className="mt-3 text-2xl font-extrabold tabular-nums text-emerald-900">+{rewards.earnedSeasonXP} season XP</p>
            <p className="mt-1 text-sm text-slate-600">{rewards.beforeSeasonXP.toLocaleString("en-US")} → {rewards.afterSeasonXP.toLocaleString("en-US")} season XP</p>
            <p className="mt-2 text-xs leading-5 text-slate-500">Season XP is already included in lifetime XP. One-time career milestones do not count twice.</p>
            {rewards.newTiers.length > 0 && <div className="mt-4 space-y-2">
              {rewards.newTiers.map(tier => <div key={tier.tier} className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <span className="text-2xl" aria-hidden="true">{tier.icon}</span><div><p className="text-xs font-semibold text-emerald-800">Tier {tier.tier} unlocked</p><p className="font-bold">{tier.name}</p></div>
              </div>)}
            </div>}
            {rewards.awards.some(award => award.badge) && <div className="mt-4 border-t border-slate-200 pt-3">
              <h4 className="text-sm font-bold">Lifetime badges unlocked</h4>
              <div className="mt-2 flex flex-wrap gap-2">{rewards.awards.filter(award => award.badge).map(award => <span key={award.key} className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900">🏅 {award.badge}</span>)}</div>
            </div>}
          </div>
        </div>
      </section>

      {(unlockedAchievements.length>0 || questChanges.length>0) && <section id="result-engagement" className="mt-6 scroll-mt-6" aria-label="Achievements and personal quests from round">
        <h2 className="text-2xl font-extrabold">Career accomplishments</h2>
        <p className="mt-2 text-sm text-slate-600">New badge and quest stamp milestones from this card. No additional XP is awarded.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {unlockedAchievements.map(n=><div key={n.key} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <span className="text-2xl" aria-hidden="true">{n.icon}</span><h3 className="mt-2 font-bold">{n.title}</h3><p className="mt-1 text-sm text-slate-600">{n.detail}</p>
          </div>)}
          {questChanges.map(q=><div key={q.questKey} className={`rounded-xl border p-4 ${q.completed?"border-emerald-200 bg-emerald-50":"border-slate-200 bg-white"}`}>
            <h3 className="font-bold">{q.title}</h3><p className="mt-1 text-sm font-semibold text-emerald-800">{q.completed?"✓ Quest stamp earned":"Personal quest progress"}</p>
            <progress className={`mt-3 ${rewardBar}`} aria-label={q.title+" progress"} max={q.target} value={q.current}/><p className="mt-2 text-xs text-slate-600">{q.prior} → {q.current} / {q.target}</p>
          </div>)}
        </div>
      </section>}

      <section id="result-records" className="mt-6 scroll-mt-6" aria-label="Records and milestones">
        <h2 className="text-2xl font-extrabold">Records &amp; milestones</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {result.milestone !== null && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Career milestone</p>
            <p className="mt-1 text-xl font-extrabold">{result.milestone === 1 ? "First individual round" : `${result.milestone} individual rounds`}</p>
          </div>}
          {result.establishedNow && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Rating milestone</p><p className="mt-1 text-xl font-extrabold">5 rated rounds</p></div>}
          {newRecords.map(record => <div key={record.kind} className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">🏆 New personal record</p>
            <h3 className="mt-1 font-bold">{record.label}</h3>
            <p className="mt-2 text-2xl font-extrabold tabular-nums"><span className="text-base text-slate-500">{recordValue({ kind: record.kind, value: record.previous! })} → </span>{recordValue(record)}</p>
            {recordValue({ kind: record.kind, value: record.previous! }) === recordValue(record) &&
              <p className="mt-1 text-xs text-slate-600">Improved at full precision; displayed rating unchanged.</p>}
          </div>)}
          {firstRecords.map(record => <div key={record.kind} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-emerald-800">First record set</p>
            <h3 className="mt-1 font-bold">{record.label}</h3>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{recordValue(record)}</p>
          </div>)}
          {ties.map(record => <div key={record.kind} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-600">Record matched</p><h3 className="mt-1 font-bold">{record.label}</h3>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{recordValue(record)}</p>
          </div>)}
        </div>
        {!result.recordEvents.length && result.milestone === null && !result.establishedNow && <div className="mt-3 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">Another eligible round in your career. No personal record was set or matched on this card.</div>}
      </section>
      <section id="result-challenges" className="mt-6 scroll-mt-6" aria-label="Challenge progress from round">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold">Challenge progress</h2>
          {finished > 0 && <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">{finished} completed on this card</span>}
        </div>
        <p className="mt-2 text-sm text-slate-600">Credit within the week, month and season of {round.played_at}, based on the eligible cards through this round.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {result.challengeChanges.map(change => <div key={change.kind + change.title} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2"><h3 className="font-bold">{change.title}</h3><span className="text-xs font-semibold uppercase text-slate-500">{change.kind === "week" ? "Weekly" : "Monthly"}</span></div>
            <progress aria-label={change.title + " after round"} className="mt-3 block h-2 w-full appearance-none overflow-hidden rounded-full bg-slate-200 accent-emerald-700 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-700 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-emerald-700" max={change.target} value={change.current} />
            <p className="mt-2 flex flex-wrap items-center justify-between gap-1 text-sm"><span className="tabular-nums text-slate-600">{change.previous} → {change.current} / {change.target}</span>{change.completedNow && <strong className="text-emerald-800">✓ Complete</strong>}</p>
          </div>)}
          {rewards.seasonChanges.map(change => <div key={change.goal.key} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2"><h3 className="font-bold">{change.goal.title}</h3><span className="text-xs font-semibold uppercase text-slate-500">Season</span></div>
            <progress className={`mt-3 ${rewardBar}`} aria-label={change.goal.title + " after round"} max={change.goal.target} value={change.current}/>
            <p className="mt-2 flex flex-wrap items-center justify-between gap-1 text-sm"><span className="tabular-nums text-slate-600">{change.previous} → {change.current} / {change.goal.target}</span>{change.completedNow && <strong className="text-emerald-800">✓ Reward included</strong>}</p>
          </div>)}
        </div>
        {!result.challengeChanges.length && !rewards.seasonChanges.length && <p className="mt-3 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">No unfinished challenge advanced on this card. Your round still counts toward your eligible playing history.</p>}
      </section>

      <div className="mt-7 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-5">
        <button type="button" onClick={onBack} className="rounded-lg bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900">View Career Mode</button>
        {mode === "staging" ? <button type="button" onClick={onNext} className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-bold text-emerald-900">Submit another round</button> : mode === "sample" ? <button type="button" onClick={onNext} className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-bold text-emerald-900">Simulate another round</button> :
          <Link href="/submit-round" className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-bold text-emerald-900">Submit a real round</Link>}
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">{mode === "sample" ? "This simulated result is not saved. " : mode==="staging"?"Scorecard saved privately. ":"No saved records have been changed. "}All records and challenges reflect current effective data. {mode==="staging"?"Rewards have saved receipts. ":""}Same-day order is stable record ID order. {RATING_NOTICE}</p>
    </div>
  </main>;
}
