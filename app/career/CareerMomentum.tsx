import type { CareerMomentumState } from "@/lib/career-staging/momentum";

type Day = CareerMomentumState["weekly"]["dates"][number];
const fmt = (date: string) => new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
const weekday = (date: string) => new Intl.DateTimeFormat("en-US",{weekday:"short",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));

function DateTrack({dates,label}:{dates:Day[];label:string}){
  return <ol className="rg-momentum-days" aria-label={label}>{dates.map(day=><li key={day.date} data-complete={day.active} data-future={day.future} data-today={day.today}>
    <span>{weekday(day.date)}</span>
    <strong>{day.active?<span aria-hidden="true">✓</span>:Number(day.date.slice(-2))}</strong>
    <span className="sr-only">{fmt(day.date)}: {day.active?"activity recorded":day.future?"upcoming":"no activity recorded"}</span>
  </li>)}</ol>;
}

export default function CareerMomentum({ progress }: { progress: CareerMomentumState }) {
  const {firstThree,firstWeek,weekly,recommendation,recentWeeks}=progress;
  const showStarter=!firstThree.complete||!!firstWeek?.active;
  return <section id="career-momentum" className="rg-stat-card rg-momentum" aria-label="Your career momentum">
    <header className="rg-momentum-header">
      <div><p className="rg-kicker">Your next golf day</p><h2>{weekly.complete?"You've built your weekly rhythm":firstThree.current>0?"Keep your momentum going":"Build your golf habit"}</h2><p className="rg-muted">Every distinct outdoor, simulator or practice date moves you forward.</p></div>
      <div className="rg-momentum-next"><span className="rg-kicker">Recommended</span><h3>{recommendation.title}</h3><p>{recommendation.detail}</p><a className="rg-primary-button" href={"#"+recommendation.anchor}>{recommendation.label} ↗</a></div>
    </header>
    <div className="rg-momentum-grid">
      {showStarter&&<article aria-label="First three activity days" className="rg-momentum-panel">
        <div className="rg-momentum-heading"><div><p className="rg-kicker">Starter journey</p><h3>{firstThree.complete?"Momentum unlocked":"First three golf days"}</h3></div><strong>{firstThree.current} / {firstThree.target} days</strong></div>
        <progress value={firstThree.current} max={firstThree.target} aria-label="First three distinct activity days"/>
        {firstWeek?.active?<><p className="rg-muted">Your first week · {fmt(firstWeek.start)}–{fmt(firstWeek.end)} · {firstWeek.count} active {firstWeek.count===1?"day":"days"}</p><DateTrack dates={firstWeek.dates} label="First seven activity calendar dates"/></>:<ol className="rg-momentum-steps">{[1,2,3].map((step)=><li key={step} data-complete={firstThree.current>=step}><span aria-hidden="true">{firstThree.current>=step?"✓":step}</span>{["First activity","Return another day","Build momentum"][step-1]}</li>)}</ol>}
        <p className="rg-muted">Aim for three different dates in your first week. No deadline or lost rewards if you need longer.</p>
      </article>}
      <article aria-label="Weekly activity rhythm" className="rg-momentum-panel">
        <div className="rg-momentum-heading"><div><p className="rg-kicker">Weekly objective</p><h3>{weekly.complete?"Weekly goal achieved":"Two-day rhythm"}</h3></div><strong>{weekly.current} / {weekly.target} days</strong></div>
        <progress value={weekly.current} max={weekly.target} aria-label="Weekly activity dates"/>
        <p className="rg-muted">{fmt(weekly.start)}–{fmt(weekly.end)} · Monday–Sunday</p>
        <DateTrack dates={weekly.dates} label="Current week activity dates"/>
        <p className="rg-muted">{recentWeeks.filter(w=>w.complete).length} of the last 12 weekly goals completed. A new goal begins each Monday.</p>
      </article>
    </div>
    <footer className="rg-momentum-foot"><span>Same-day activities count once toward these goals. Usual eligible XP still applies; no extra XP or penalties.</span><a className="rg-text-link" href="#progress-notifications">Progress inbox ↗</a></footer>
  </section>;
}
