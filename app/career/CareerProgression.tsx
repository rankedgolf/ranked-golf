"use client";

import { useState } from "react";
import { challengeAwardXP } from "@/lib/career-preview/economy";
import { buildChallenges, recordValue, type CardProgress, type PersonalRecord } from "@/lib/career-preview/progression";

export function CareerChallenges({ cards, today }: { cards: CardProgress[]; today: string }) {
  const [previous, setPrevious] = useState(false);
  const periods = [buildChallenges(cards, today, "week", previous), buildChallenges(cards, today, "month", previous)];
  return <section id="career-challenges" className="mt-8 scroll-mt-6" aria-label="Career challenges">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-extrabold">Career challenges</h2>
        <p className="mt-1 text-sm text-slate-600">Build a consistent golf career, one goal at a time.</p>
      </div>
      <div className="flex rounded-lg border border-slate-200 bg-white p-1" aria-label="Challenge period">
        {([false, true] as const).map(value => <button key={String(value)} type="button" aria-pressed={previous === value}
          onClick={() => setPrevious(value)} className={`rounded-md px-3 py-2 text-sm font-semibold ${previous === value ? "bg-emerald-800 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
          {value ? "Previous" : "Current"}
        </button>)}
      </div>
    </div>
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
      {periods.map(period => <article key={period.key} aria-label={period.kind === "week" ? "Weekly challenges" : "Monthly challenges"} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold">{period.kind === "week" ? "Weekly challenges" : "Monthly challenges"}</h3>
            <p className="mt-1 text-xs text-slate-500">{period.start} – {period.end} · UTC</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{period.completed}/{period.goals.length} complete</span>
        </div>
        <div className="mt-4 space-y-3">
          {period.goals.map(goal => {
            const done = goal.current >= goal.target;
            return <div key={goal.key} className={`rounded-xl border p-4 ${done ? "border-emerald-200 bg-emerald-50/70" : "border-slate-200 bg-white"}`}>
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-bold text-slate-900">{goal.title}</h4>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${done ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}>+{challengeAwardXP(goal.key)} XP</span>
              </div>
              <p className="mt-1 text-sm leading-5 text-slate-600">{goal.description}</p>
              <progress aria-label={goal.title + " progress"} className="mt-3 block h-2 w-full appearance-none overflow-hidden rounded-full bg-slate-200 accent-emerald-700 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-700 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-emerald-700" max={goal.target} value={Math.min(goal.current, goal.target)} />
              <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600"><span>{Math.min(goal.current, goal.target)} / {goal.target} {goal.unit}</span><span className={done ? "text-emerald-800" : "text-slate-500"}>{done ? "✓ Reward included" : previous ? "Period ended" : "In progress"}</span></p>
            </div>;
          })}
        </div>
      </article>)}
    </div>
    <p className="mt-3 text-xs leading-5 text-slate-600">Calculated from eligible played dates, not submission dates. Nine-hole cards count toward playing goals; the Rating Builder requires 18 holes. Corrections replay progress. Listed XP is credited once per period in the preview ledger. No real XP, badges or payouts are granted.</p>
  </section>;
}

const recordOrder = ["roundRating", "careerRating", "score18", "score9", "vsPar18", "vsPar9"] as const;
const recordLabels = {
  roundRating: "Best Round Rating",
  careerRating: "Highest Career Rating",
  score18: "Best 18-Hole Score",
  score9: "Best 9-Hole Score",
  vsPar18: "Best 18-Hole vs Par",
  vsPar9: "Best 9-Hole vs Par",
};

export function CareerRecords({ records, teeRecords, openResult }: {
  records: PersonalRecord[]; teeRecords: PersonalRecord[]; openResult: (id: string) => void;
}) {
  return <section id="personal-records" className="mt-8 scroll-mt-6" aria-label="Career personal records">
    <div>
      <h2 className="text-2xl font-extrabold">Personal records</h2>
      <p className="mt-1 text-sm text-slate-600">Your career bests, with the scorecards that set them.</p>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
      {recordOrder.map(kind => {
        const record = records.find(item => item.kind === kind);
        return <div key={kind} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-600">{recordLabels[kind]}</h3>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-900">{record ? recordValue(record) : "—"}</p>
          {record ? <>
            <p className="mt-2 break-words text-xs font-medium text-slate-700">{record.round.course_name}</p>
            <p className="mt-1 text-xs text-slate-500">{record.round.played_at}</p>
            <button type="button" onClick={() => openResult(record.round.id)} className="mt-3 text-left text-xs font-bold text-emerald-800 underline">View record round</button>
          </> : <p className="mt-2 text-xs text-slate-500">No eligible record yet</p>}
        </div>;
      })}
    </div>
    <details className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer font-bold text-emerald-900">Course &amp; tee records ({teeRecords.length})</summary>
      <p className="mt-2 text-sm text-slate-600">Best gross score for each unique recorded course, tee, hole count, rating, slope and par. Equivalent tee details are not evidence of an officially identical layout.</p>
      {teeRecords.length === 0 ? <p className="mt-4 text-sm text-slate-500">Record your first eligible round to get started.</p> :
        <div className="mt-4 max-h-[28rem] overflow-auto rounded-lg border border-slate-200" tabIndex={0} aria-label="Scrollable course and tee records">
          <table className="min-w-[560px] w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-slate-600"><tr><th scope="col" className="p-3">Course / tee</th><th scope="col" className="p-3">Holes</th><th scope="col" className="p-3">Best score</th><th scope="col" className="p-3">Date</th></tr></thead>
            <tbody>{teeRecords.map(record => <tr key={record.round.id} className="border-t border-slate-200">
              <td className="p-3"><p className="font-semibold">{record.round.course_name}</p><p className="text-xs text-slate-600">{record.round.tee_box} · {record.round.course_rating.toFixed(1)} / {record.round.slope_rating} · par {record.round.par}</p></td>
              <td className="p-3">{record.round.holes}</td>
              <td className="p-3 font-bold tabular-nums">{record.value}</td>
              <td className="p-3"><button type="button" onClick={() => openResult(record.round.id)} className="text-left font-semibold text-emerald-800 underline">{record.round.played_at}</button></td>
            </tr>)}</tbody>
          </table>
        </div>}
    </details>
    <p className="mt-3 text-xs leading-5 text-slate-500">Gross and score-to-par records are separate for 9 and 18 holes. Different courses aren&apos;t necessarily equally difficult; the round rating is the difficulty-adjusted estimate. These records are calculated from effective cards, not archived awards.</p>
  </section>;
}
