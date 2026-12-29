import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { golfTools } from '@/lib/tools/catalog';
import Calculator from '../Calculator';

export function generateStaticParams() { return golfTools.map(tool => ({ slug: tool.slug })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = golfTools.find(t => t.slug === slug);
  if (!tool) return {};
  return {
    title: `${tool.title} | Ranked Golf`,
    description: tool.description,
    alternates: { canonical: `/tools/${slug}` },
    openGraph: { title: tool.title, description: tool.description, url: `/tools/${slug}`, type: 'website' },
  };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = golfTools.find(t => t.slug === slug);
  if (!tool) notFound();
  const isHandicap = slug === 'course-handicap-calculator';
  const isDifferential = slug === 'score-differential-calculator';
  const isPlanner = slug === 'break-90-score-planner';
  const extraInstructions: Record<string,string[]> = {
    'handicap-index-calculator': ['Collect up to 20 of your most recent finalized 18-hole-equivalent Score Differentials. Do not use a partial nine-hole differential.', 'Enter values separated by commas, spaces or new lines. Alternatively, enter adjusted scores and actual tee ratings for 18-hole rounds only. Use negative numbers for better-than-scratch differentials.', 'Calculate your estimate and review the rounds selected. Compare with your authorized handicap record.'],
    'golf-club-distance-calculator': ['Select yards or metres, then add the clubs you want to measure.', 'Enter one known carry or several comparable measured carry distances per club, separated by commas or new lines. Three or more gives a spread; five or more is better.', 'Calculate the typical carry and compare gaps, ranges and overlapping clubs.'],
    'golf-simulator-room-planner': ['Measure unobstructed room width, depth and ceiling height, including beams, lights and door tracks.', 'Select your device or custom setup. Enter the actual screen dimensions, setback, mat height, ball and monitor distances. Add your budget and estimated equipment costs.', 'Review each dimension check, the layout and remaining budget. Confirm all manufacturer manuals and safe swing clearance before buying.'],
  };
  const instructions = extraInstructions[slug];
  return (
    <main className="min-h-screen bg-slate-50 pb-16 text-slate-900">
      <header className="border-b border-emerald-900 bg-emerald-950 text-white">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-9 sm:px-8 sm:pt-12">
          <Link href="/tools" className="inline-flex text-sm font-semibold text-emerald-200 transition hover:text-white">← All free golf tools</Link>
          <div className="mt-7 max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{tool.title}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-100 sm:text-lg">{tool.intro}</p>
            <p className="mt-4 text-sm text-emerald-200">Free to use · No account required</p>
          </div>
        </div>
      </header>
      <div className="mx-auto -mt-6 max-w-6xl px-4 sm:px-8">
        <Calculator slug={tool.slug}/>
        <article className="mt-12 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <section>
              <h2 className="text-2xl font-extrabold tracking-tight">{slug==='handicap-index-calculator'?'How to calculate your golf handicap':slug==='golf-simulator-room-planner'?'How to plan your golf simulator room size':'How to use this calculator'}</h2>
              {instructions ? <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">{instructions.map(step=><li key={step}>{step}</li>)}</ol> : isPlanner ? <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700"><li>Choose nine or 18 holes, your course par and the score you want to beat.</li><li>Use the suggested plan, or enter your own scoring mix. All unallocated holes are treated as bogeys.</li><li>Check the projected score and how many strokes you can save. Adjust the plan before your next round.</li></ol> : <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700"><li>Choose the length of the round.</li><li>{isHandicap?'Enter your existing Handicap Index.':'Enter your adjusted gross score.'}</li><li>Find the actual Course Rating and Slope Rating for your selected tees on the scorecard or course rating information. {isHandicap?'Enter course par too.':'Enter the published PCC, if known.'}</li><li>Calculate and review the breakdown. You can compare other tees or round conditions by changing your inputs.</li></ol>}
            </section>
            <section className="border-t border-slate-100 pt-6">
              <h2 className="text-xl font-extrabold tracking-tight">The calculation</h2>
              <p className="mt-3 break-words rounded-xl bg-slate-100 p-4 font-mono text-sm leading-relaxed">{tool.formula}</p>
              {isHandicap && <p className="mt-3 text-sm leading-relaxed text-slate-600">For nine holes, halve the Handicap Index and round to the nearest tenth; then use the actual nine-hole ratings and par. Playing Handicap applies the competition allowance before rounding the result.</p>}
              {isDifferential && <p className="mt-3 text-sm leading-relaxed text-slate-600">For the played-nine calculation, use the nine-hole adjusted gross score, nine-hole Course Rating, nine-hole Slope Rating and half the published PCC. The official 18-hole result needs the additional expected-nine value from an authorized system.</p>}
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950"><strong>Worked example</strong><p className="mt-2">{tool.example}</p></div>
            </section>
            <section className="border-t border-slate-100 pt-6">
              <h2 className="text-xl font-extrabold tracking-tight">{tool.question}</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{tool.answer}</p>
              {isHandicap && <p className="mt-4 text-sm leading-relaxed text-slate-600">References: <a className="font-semibold text-emerald-800 underline" href="https://www.usga.org/content/usga/home-page/handicapping/world-handicap-system/world-handicap-system-usga-golf-faqs/faqs---calculate-course-handicap-and-playing-handicap.html">USGA Course and Playing Handicap guidance</a> · <a className="font-semibold text-emerald-800 underline" href={tool.source!}>Nine-hole Course Handicap rule</a>.</p>}
              {isDifferential && <p className="mt-4 text-sm leading-relaxed text-slate-600">References: <a className="font-semibold text-emerald-800 underline" href={tool.source!}>USGA nine-hole differential rule</a> · <a className="font-semibold text-emerald-800 underline" href="https://www.usga.org/content/usga/home-page/handicapping/world-handicap-system/topics/net-double-bogey.html">Net double bogey guidance</a>.</p>}
            {instructions && tool.source && <p className="mt-4 text-sm text-slate-600">Reference: <a className="font-semibold text-emerald-800 underline" href={tool.source}>Source guidance</a>.</p>}
            </section>
          </div>
          <aside className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-extrabold">Keep improving</h2><p className="mt-3 text-sm leading-relaxed text-slate-600">Save the results that matter by logging your real rounds in Ranked Golf. Build a personal record, earn XP and follow your progress over time.</p><Link className="mt-5 inline-flex w-full justify-center rounded-xl bg-emerald-800 px-4 py-3 font-bold text-white transition hover:bg-emerald-900" href={`/signup?source=${slug}`}>Create a free account</Link><Link className="mt-3 block text-center text-sm font-semibold text-emerald-800 underline" href="/how-it-works">See how Ranked Golf works</Link><p className="mt-4 text-xs leading-relaxed text-slate-500">Calculator inputs are not saved to your account.</p></div>
            {slug==='handicap-index-calculator' && <Link href="/tools/course-handicap-calculator" className="block rounded-3xl border border-slate-200 bg-white p-6 font-bold text-emerald-900">Already have an Index? Calculate your Course Handicap →</Link>}
            {slug==='golf-simulator-room-planner' && <Link href="/blog" className="block rounded-3xl border border-slate-200 bg-white p-6 font-bold text-emerald-900">Explore our home golf simulator guides →</Link>}
            {(isDifferential || isPlanner || slug==='handicap-index-calculator') && <Link href={isPlanner?'/blog/how-to-break-90-in-golf':'/blog/what-is-a-golf-score-differential'} className="block rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-emerald-700"><p className="text-sm text-slate-600">Related guide</p><h2 className="mt-2 text-lg font-bold text-emerald-900">{isPlanner?'How to break 90 in golf':'What is a golf score differential?'} →</h2></Link>}
          </aside>
        </article>
        <section className="mt-10">
          <h2 className="text-2xl font-extrabold tracking-tight">More free golf tools</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{golfTools.filter(t=>t.slug!==slug).map(t=><Link key={t.slug} href={`/tools/${t.slug}`} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-600"><h3 className="font-bold text-emerald-900">{t.title} →</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{t.description}</p></Link>)}</div>
        </section>
      </div>
    </main>
  );
}
