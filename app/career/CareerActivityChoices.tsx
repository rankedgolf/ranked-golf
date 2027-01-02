import type { CareerActivityCounts } from "@/lib/career-preview/onboarding";

/** Deliberately original typographic action cards; activities lead to the actual existing forms. */
export default function CareerActivityChoices({mode,counts,first=false}:{mode:"staging"|"sample"|"history";counts:CareerActivityCounts;first?:boolean}) {
  const cards=[
    {key:"outdoor",title:mode==="sample"?"Try a scorecard":mode==="history"?"Rating lab":"Outdoor golf",detail:mode==="sample"?"Experiment with a fictional course and see a result.":mode==="history"?"Explore hypothetical ratings without changing your saved rounds.":"Log 9 or 18 holes and earn rewards. An eligible 18-hole round starts your rating.",href:mode==="staging"?"#staging-submit":"#round-lab",count:counts.outdoor,action:mode==="history"?"Explore rating lab":"Record a round"},
    {key:"simulator",title:"Simulator golf",detail:"Log 9 or 18 holes indoors and earn separate Simulator XP.",href:"#simulator-submit",count:counts.simulator,action:"Log simulator round"},
    {key:"training",title:"Training & drills",detail:"Log a drill or focused practice session, even without a scorecard.",href:"#training-log",count:counts.training,action:"Log training"},
  ].slice(0,mode==="staging"?3:1);
  return <section className="rg-activity-section" aria-label={first?"Choose your first activity":"Choose an activity"}>
    <div className="rg-section-heading"><h2>{first?"Choose how to start":"What are you playing today?"}</h2>{!first&&<span className="rg-muted text-xs">Your golf, your way</span>}</div>
    <div className={"rg-activity-grid"+(cards.length===1?" rg-activity-single":"")}>
      {cards.map(card=><a href={card.href} key={card.key} className={"rg-activity-card rg-activity-"+card.key}>
        <div className="rg-activity-top"><span className="rg-activity-icon" aria-hidden="true">{card.key==="outdoor"?"⚑":card.key==="simulator"?"▣":"◎"}</span><span className="rg-activity-count">{card.count>0?card.count+" logged":first?"Start here":mode==="history"?"Read-only":"Ready to log"}</span></div>
        <h3>{card.title}</h3><p>{card.detail}</p><span className="rg-activity-action">{card.action}<span aria-hidden="true">↗</span></span>
      </a>)}
    </div>
  </section>;
}
