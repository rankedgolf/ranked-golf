import type { MembershipProgress } from "@/lib/career-staging/progression";

const decimal=(n:number|null)=>n===null?"—":n.toFixed(1);
const signed=(n:number)=>n>0?"+"+n.toFixed(0):n.toFixed(0);

export function CareerCoachOverview({membership}:{membership:MembershipProgress}){
  const pro=membership.plan==="pro";
  const next=membership.coachQuests?.find(q=>!q.earnedRoundId);
  return <section className="rg-stat-card rg-coach-overview">
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div><p className="rg-kicker">Career Coach</p><h2 className="mt-1 text-xl font-extrabold">{pro?"Play with a purpose":"Your next round, with a plan"}</h2></div>
      <span className="rg-coach-chip">{pro?"PRO ACTIVE":"PRO"}</span>
    </div>
    <p className="mt-3 text-sm rg-muted">{pro?(next?next.description:"Your current coaching quests are complete. Explore your performance breakdown for your next target."):"Unlock personal weekly and monthly goals, detailed rating trends, and comparable tee records with Pro."}</p>
    <div className="mt-4 flex flex-wrap gap-2"><a className="rg-primary-button" href="#pro-coach-quests">{pro?"My coaching quests":"Explore Career Coach"} ↗</a><a className="rg-outline-button" href="#pro-coach-analytics">Performance insights ↗</a></div>
  </section>;
}

export function CareerCoachQuests({membership,openResult}:{membership:MembershipProgress;openResult:(id:string)=>void}){
  const quests=membership.coachQuests;
  return <section id="pro-coach-quests" className="rg-stat-card">
    <div className="flex items-start justify-between gap-3"><div><p className="rg-kicker">Career Coach</p><h2 className="mt-1 text-2xl font-extrabold">Your improvement quests</h2><p className="mt-2 text-sm rg-muted">Personal benchmarks based on your previous scorecards — not someone else’s skill level.</p></div><span className="rg-coach-chip">PRO</span></div>
    {quests?<div className="mt-5 grid gap-3 md:grid-cols-2">{quests.map(q=><article key={q.key} className="rg-coach-tile">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="rg-kicker">{q.period==="week"?"Weekly quest":"Monthly quest"}</p><span className="text-xs rg-muted">Through {q.end} UTC</span></div>
      <h3 className="mt-3 text-lg font-extrabold">{q.title}</h3><p className="mt-2 text-sm">{q.description}</p>
      <p className="mt-3 text-xs leading-5 rg-muted">{q.reason}</p>
      <progress aria-label={q.title+" progress"} className="mt-4 h-2 w-full accent-lime-400" max={q.target} value={q.current}/>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm"><strong>{q.earnedRoundId?"Completed ✓":q.current+" / "+q.target+(q.unit==="days"?" days":" rounds")}</strong><span className="rg-coach-accent">✦ {q.reward}</span></div>
      <div className="mt-3 flex flex-wrap gap-3">{q.baselineRoundId&&<button className="rg-text-link text-xs" onClick={()=>openResult(q.baselineRoundId!)} type="button">View baseline</button>}{q.earnedRoundId?<button type="button" className="rg-text-link text-xs" onClick={()=>openResult(q.earnedRoundId!)}>View qualifying round</button>:<a className="rg-text-link text-xs" href="#staging-submit">Log a round ↗</a>}</div>
    </article>)}</div>:<div className="mt-4 rg-coach-tile"><h3 className="font-bold">🔒 Pro coaching</h3><p className="mt-2 text-sm rg-muted">Your next rating target, repeat-tee improvement challenge, and weekly and monthly collectible crests. Regular challenges and XP remain free.</p><a href="#career-membership" className="rg-outline-button mt-4">Explore Pro · $5.99/mo planned</a></div>}
    <p className="mt-4 text-xs rg-muted leading-5">Goals use eligible scorecards before each period. Qualifying cards must be saved with Pro access and played on or after Dec 29, 2026 (UTC). Scorecard corrections or backdating can update results. Rewards are collectible crests, not rating or XP boosts.</p>
  </section>;
}

export function CareerCoachAnalytics({membership,openResult}:{membership:MembershipProgress;openResult:(id:string)=>void}){
  const a=membership.coachAnalytics;
  return <section id="pro-coach-analytics" className="rg-stat-card">
    <div className="flex items-start justify-between gap-3"><div><p className="rg-kicker">Career Coach</p><h2 className="mt-1 text-2xl font-extrabold">Performance analytics</h2><p className="mt-2 text-sm rg-muted">Make each round count with insights drawn from your own eligible scorecards.</p></div><span className="rg-coach-chip">PRO</span></div>
    {a?<div className="mt-5 space-y-5">
      <div className="rg-coach-tile"><p className="rg-kicker">Next rating target</p>{a.nextTarget?<><p className="mt-2 text-3xl font-extrabold rg-coach-accent">{a.nextTarget.score} or better</p><p className="mt-1 text-sm">{a.nextTarget.course} · {a.nextTarget.tee} · 18 holes</p><p className="mt-2 text-xs rg-muted">Unrounded Round Rating {a.nextTarget.rating}+ on this saved tee. Suggested from your recent three rated rounds; independent of your weekly quest.</p><button onClick={()=>openResult(a.nextTarget!.roundId)} type="button" className="rg-text-link mt-3 text-xs">View previous round</button></>:<p className="mt-2 text-sm rg-muted">Log three rated 18-hole rounds to generate a score target for your most recent rated tee.</p>}</div>
      <div className="grid gap-3 lg:grid-cols-2">{a.windows.map(w=><article key={w.days} className="rg-coach-tile"><p className="rg-kicker">Last {w.days} days</p><div className="mt-3 grid grid-cols-2 gap-3">{[["Rounds",w.rounds],["Playing days",w.playingDays],["Rated rounds",w.rated],["9-hole rounds",w.nine],["Average rating",decimal(w.average)],["Rating spread",decimal(w.spread)]].map(([label,count])=><div key={label}><p className="text-xs rg-muted">{label}</p><p className="mt-1 text-xl font-extrabold tabular-nums">{count}</p></div>)}</div></article>)}</div>
      <article className="rg-coach-tile"><h3 className="font-extrabold">Round rating trend</h3><p className="mt-1 text-xs rg-muted">Latest 12 rated 18-hole rounds · rolling five-round average</p>
        {!a.trend.length?<p className="mt-4 text-sm rg-muted">Your first rated round will start the trend.</p>:<>
          <div className="mt-4 space-y-2">{a.trend.map(t=>{
            const vals=a.trend.map(v=>v.rating);const lo=Math.floor(Math.min(...vals)/5)*5-5;const hi=Math.ceil(Math.max(...vals)/5)*5+5;
            return <div key={t.id} className="rg-coach-trend-row"><button className="text-left min-w-0" type="button" onClick={()=>openResult(t.id)}><span className="block truncate text-sm font-bold">{t.course}</span><span className="text-xs rg-muted">{t.date}</span></button><div className="rg-coach-track" aria-hidden="true"><span style={{width:((t.rating-lo)/(hi-lo)*100)+"%"}}/></div><div className="text-right tabular-nums"><strong>{decimal(t.rating)}</strong><span className="block text-xs rg-muted">Avg {decimal(t.rollingFive)}</span></div></div>
          })}</div><p className="mt-3 text-xs rg-muted">Bar scale: {Math.floor(Math.min(...a.trend.map(t=>t.rating))/5)*5-5}–{Math.ceil(Math.max(...a.trend.map(t=>t.rating))/5)*5+5}. “Avg” needs five ratings.</p></>}
      </article>
      <article className="rg-coach-tile"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Course performance</h3><span className="text-xs rg-muted">{a.courseCount} courses</span></div><p className="mt-2 text-xs rg-muted">Up to 12 most recently played courses. Gross scores are not mixed across tees or lengths.</p>
        {!a.courses.length?<p className="mt-4 text-sm rg-muted">No courses played yet.</p>:<div className="mt-4 grid gap-3 sm:grid-cols-2">{a.courses.map(c=><div key={c.id} className="rg-coach-detail"><h4 className="font-bold">{c.name}</h4><p className="text-xs rg-muted mt-1">{c.rounds} rounds · {c.nine} nine-hole · {c.rated} rated</p><p className="mt-2 text-sm">Avg <strong>{decimal(c.average)}</strong> · Best <strong>{decimal(c.best)}</strong> · Spread <strong>{decimal(c.spread)}</strong></p><button type="button" className="rg-text-link mt-2 text-xs" onClick={()=>openResult(c.latestId)}>View latest round</button></div>)}</div>}
      </article>
      <article className="rg-coach-tile"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Repeat-tee comparison</h3><span className="text-xs rg-muted">{a.repeatCount} comparable setups</span></div><p className="mt-2 text-xs rg-muted">Same approved tee, holes, par, rating and slope. Change is latest score minus previous score; lower is better. Same-day cards use stable ID order, not tee time.</p>
        {!a.repeats.length?<p className="mt-4 text-sm rg-muted">Play the same tee twice to compare your scores.</p>:<div className="mt-4 grid gap-3 sm:grid-cols-2">{a.repeats.map(t=><div key={t.key} className="rg-coach-detail"><h4 className="font-bold">{t.course} · {t.tee}</h4><p className="mt-1 text-xs rg-muted">{t.holes} holes · {t.courseRating} / {t.slope} · {t.rounds} rounds</p><p className="mt-2 text-sm">Latest <strong>{t.latestScore}</strong> · Best <strong>{t.best}</strong> · Change <strong>{signed(t.change)}</strong></p><button className="rg-text-link mt-2 text-xs" type="button" onClick={()=>openResult(t.latestId)}>View latest round</button></div>)}</div>}
      </article><p className="text-xs leading-5 rg-muted">Rating spread is standard deviation (three rated rounds minimum). Nine-hole scores contribute to participation and comparable tee records, never an estimated 18-hole rating. No analytics change your actual rating.</p>
    </div>:<div className="mt-4 rg-coach-tile"><h3 className="font-bold">🔒 Pro analytics</h3><p className="mt-2 text-sm rg-muted">Unlock 30 and 90-day form, 12-round rating trends, course-by-course insights and comparable tee performance. Your personal records and core ratings stay free.</p><a href="#career-membership" className="rg-outline-button mt-4">Explore Pro</a></div>}
  </section>;
}
