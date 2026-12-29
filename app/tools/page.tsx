import type { Metadata } from 'next';
import Link from 'next/link';
import { golfTools } from '@/lib/tools/catalog';

export const metadata: Metadata = {
  title:'Free Golf Calculators & Score Planning Tools | Ranked Golf',
  description:'Free golf calculators for handicaps, score differentials, scoring plans, personalized club carry distances and golf simulator room planning. No signup required.',
  alternates:{canonical:'/tools'},
};

const cardExamples = {
  'course-handicap-calculator': { value: '14', label: 'Course Handicap', detail: '12.0 index · 130 slope · par 72 · rating 72.0' },
  'score-differential-calculator': { value: '11.3', label: 'Score Differential', detail: '85 score · 130 slope · rating 72.0 · PCC 0' },
  'handicap-index-calculator': { value: '12.0', label: 'Estimated Handicap Index', detail: '5 finalized differentials · lowest counts' },
  'golf-club-distance-calculator': { value: '155 yd', label: 'Typical 7-iron carry', detail: '5 measured shots · median distance' },
  'golf-simulator-room-planner': { value: '1 ft', label: 'Example depth remaining', detail: '18 ft room · 1.5 ft setback · 8 ft ball gap · 7.5 ft device gap' },
  'break-90-score-planner': { value: '89', label: 'Projected score', detail: '5 pars · 9 bogeys · 4 doubles · par 72' },
};

export default function ToolsPage() {
  return <main className="min-h-screen bg-slate-50 text-slate-900">
    <header className="bg-emerald-950 text-white"><div className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-8 sm:pt-16"><h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Free golf calculators for your next round.</h1><p className="mt-4 max-w-2xl text-lg leading-relaxed text-emerald-100">Know your strokes, measure your club distances and plan your home simulator. Every tool is free and works without an account.</p></div></header>
    <div className="mx-auto -mt-8 max-w-6xl px-4 pb-14 sm:px-8">
      <div className="grid gap-5 md:grid-cols-3">{golfTools.map(tool=>{
        const example=cardExamples[tool.slug];
        return <Link key={tool.slug} href={`/tools/${tool.slug}`} className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-600 hover:shadow-md sm:p-6"><h2 className="text-xl font-extrabold leading-tight tracking-tight">{tool.title}</h2><p className="mt-3 text-sm leading-relaxed text-slate-600">{tool.description}</p><div className="mt-5 rounded-2xl bg-slate-100 p-4"><p className="text-xs text-slate-500">Example: {example.label}</p><p className="mt-1 text-4xl font-extrabold tabular-nums text-emerald-950">{example.value}</p><p className="mt-2 text-xs leading-relaxed text-slate-600">{example.detail}</p></div><ul className="mt-5 space-y-2 text-sm text-slate-700">{tool.highlights.map(item=><li key={item} className="flex items-center gap-2"><span aria-hidden="true" className="font-bold text-emerald-700">✓</span>{item}</li>)}</ul><span className="mt-auto pt-5 font-bold text-emerald-800 group-hover:underline">Open tool →</span></Link>;
      })}</div>
      <section className="mt-10 rounded-3xl border border-emerald-200 bg-emerald-50 p-6 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8"><div><h2 className="text-2xl font-extrabold tracking-tight text-emerald-950">Turn the numbers into progress.</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">Track real rounds, build your personal record and earn XP with Ranked Golf.</p></div><Link href="/signup?source=tools" className="mt-5 inline-flex shrink-0 rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white transition hover:bg-emerald-900 sm:mt-0">Create a free account →</Link></section>
      <section className="mt-10"><h2 className="text-2xl font-extrabold">Golf guides</h2><p className="mt-2 text-sm text-slate-600">Understand the numbers and put them to work.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><Link className="rounded-xl border border-slate-200 bg-white p-5 font-semibold text-emerald-900 hover:border-emerald-600" href="/blog/what-is-a-golf-score-differential">What is a golf score differential? →</Link><Link className="rounded-xl border border-slate-200 bg-white p-5 font-semibold text-emerald-900 hover:border-emerald-600" href="/blog/how-to-break-90-in-golf">How to break 90 in golf →</Link></div></section>
    </div>
  </main>;
}
