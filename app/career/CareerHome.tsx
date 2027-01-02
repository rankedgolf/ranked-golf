"use client";

import { useState } from "react";
import Link from "next/link";
import { achievementProgress, seasonTheme, type Achievement, type Engagement, type NoticeKind, type ProgressNotice, type Quest } from "@/lib/career-preview/engagement";
import { SEASON_TIERS, type RewardEconomy } from "@/lib/career-preview/economy";
import { rewardBar } from "./CareerRewards";

const fmt = (n:number) => n.toLocaleString("en-US");
const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const button = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
const primary = "inline-flex items-center justify-center rounded-lg bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const link = "text-sm font-bold text-emerald-800 underline underline-offset-2";
const rarityStyle = { Common:"bg-slate-100 text-slate-700", Rare:"bg-blue-100 text-blue-800", Epic:"bg-purple-100 text-purple-800", Legendary:"bg-amber-100 text-amber-900" };

function GoalProgress({ label, current, target }: {label:string;current:number;target:number}) {
  return <progress className={`mt-3 ${rewardBar}`} aria-label={label+" progress"} value={Math.min(current,target)} max={target}/>;
}
function QuestCard({q, today, openResult}:{q:Quest;today:string;openResult:(id:string)=>void}) {
  const finished=q.unlocked!==null;
  return <article className={`rg-quest-card min-w-0 rounded-xl border p-4 ${finished?"border-emerald-200 bg-emerald-50":"border-slate-200 bg-white"}`}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{q.period==="week"?"Weekly":"Monthly"} quest</span>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${finished?"bg-emerald-100 text-emerald-900":"bg-slate-100 text-slate-600"}`}>{finished?"✓ Stamp earned":q.end<today?"Period ended":"Quest stamp"}</span>
    </div>
    <h3 className="mt-2 text-lg font-bold">{q.title}</h3>
    <p className="mt-1 text-sm leading-6 text-slate-700">{q.description}</p>
    <GoalProgress label={q.title} current={q.current} target={q.target}/>
    <p className="mt-2 text-xs font-semibold text-slate-600">{q.current}/{q.target} {q.unit} · ends {q.end} UTC</p>
    <p className="mt-3 text-xs leading-5 text-slate-500">{q.reason}</p>
    {q.unlocked&&<button type="button" className={`mt-3 ${link}`} onClick={()=>openResult(q.unlocked!.roundId)}>View completing round</button>}
  </article>;
}

export function CareerHome({ engagement, economy, unread, featured, mode, openResult, markRead, notices }: {
  engagement:Engagement; economy:RewardEconomy; unread:ReadonlySet<string>; featured:readonly string[];
  mode:"sample"|"history"|"staging";openResult:(id:string)=>void;markRead:(key:string)=>void;notices?:readonly ProgressNotice[];
}) {
  const quest=engagement.activeQuests.find(q=>!q.unlocked);
  const challenge=engagement.nextChallenge;
  const tier=engagement.nextTier;
  const selected=featured.map(key=>engagement.collectibles.find(c=>c.key===key)).filter(c=>c!==undefined);
  const recent=(notices??engagement.notices)[0];
  return <section id="career-home" className="mt-6 scroll-mt-6" aria-label="Career Home">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-2xl font-extrabold tracking-tight">Next up</h2></div>
      {mode==="history"&&<Link href="/submit-round" className={primary}>Submit your next round</Link>}
    </div>
    <div className="rg-next-grid mt-4 grid gap-4 lg:grid-cols-3">
      <div className={panel}>
        <p className="text-sm font-semibold text-emerald-800">🎯 Next personal quest</p>
        <h3 className="mt-2 text-xl font-extrabold">{quest?.title??"Personal quests complete"}</h3>
        {quest?<><p className="mt-2 text-sm text-slate-600">{quest.description}</p><GoalProgress label="Next quest" current={quest.current} target={quest.target}/><p className="mt-2 text-xs font-semibold text-slate-600">{quest.current}/{quest.target} · ends {quest.end} UTC</p></>:<p className="mt-2 text-sm text-slate-600">You earned all current quest stamps. New goals arrive next period.</p>}
        <a href="#personal-quests" className={`mt-4 inline-block ${link}`}>View personal quests</a>
      </div>
      <div className={panel}>
        <p className="text-sm font-semibold text-emerald-800">⚡ Next challenge reward</p>
        <h3 className="mt-2 text-xl font-extrabold">{challenge?.title??"Challenges complete"}</h3>
        {challenge?<><p className="mt-2 text-sm font-bold text-emerald-800">+{fmt(engagement.nextChallengeXP)} XP · {challenge.period}</p><GoalProgress label="Next challenge" current={challenge.current} target={challenge.target}/><p className="mt-2 text-xs font-semibold text-slate-600">{Math.min(challenge.current,challenge.target)}/{challenge.target} {challenge.unit}</p></>:<p className="mt-2 text-sm text-slate-600">All current weekly and monthly challenges are complete.</p>}
        <a href="#career-challenges" className={`mt-4 inline-block ${link}`}>View challenges</a>
      </div>
      <div className="rg-next-season rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
        <p className="text-sm font-semibold text-emerald-800">{seasonTheme(economy.currentSeason.start).icon} {economy.currentSeason.name} round XP</p>
        <h3 className="mt-2 text-xl font-extrabold">{tier?`${tier.icon} ${tier.name}`:"🏆 Season complete"}</h3>
        {tier?<><p className="mt-2 text-sm font-bold text-emerald-800">{fmt(tier.xp-economy.currentSeason.xp)} season XP to unlock</p><GoalProgress label="Next collectible" current={economy.currentSeason.xp} target={tier.xp}/><p className="mt-2 text-xs font-semibold text-slate-600">{economy.currentSeason.unlocked.length}/10 tiers earned</p></>:<p className="mt-2 text-sm text-slate-600">You collected every tier this season.</p>}
        <a href="#season-campaign" className={`mt-4 inline-block ${link}`}>View round XP rewards</a>
      </div>
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">🏅 Achievement collection</h3><a className={link} href="#career-achievements">View achievements</a></div>
        <p className="mt-2 text-2xl font-black tabular-nums">{engagement.completedAchievements} <span className="text-sm font-semibold text-slate-500">unlocked</span></p>
        <GoalProgress label="Visible achievements" current={engagement.completedAchievements} target={engagement.visibleAchievements.length}/>
        <p className="mt-2 text-xs text-slate-500">{engagement.completedAchievements}/{engagement.visibleAchievements.length} visible achievements</p>
        {engagement.nextAchievement&&<p className="mt-3 text-sm font-semibold text-emerald-800">Next badge: {engagement.nextAchievement.icon} {engagement.nextAchievement.name} · {achievementProgress(engagement.nextAchievement).label}</p>}
        <p className="mt-4 text-sm font-semibold text-slate-700">Season showcase</p>
        {selected.length?<div className="mt-2 flex flex-wrap gap-2">{selected.map(c=><span key={c.key} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${seasonTheme(c.seasonKey.slice(7)).style}`}>{seasonTheme(c.seasonKey.slice(7)).icon} {c.icon} {c.name} · {c.seasonName}</span>)}</div>:<p className="mt-2 text-sm text-slate-500">Choose up to three earned collectibles to display here.</p>}
        <a href="#season-collection" className={`mt-3 inline-block ${link}`}>Customize showcase</a>
      </div>
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">🔔 Progress notifications</h3><a href="#progress-notifications" className={link} aria-label={`Open progress inbox, ${unread.size} unread`}>{unread.size?unread.size+" unread · ":""}Open inbox</a></div>
        {(recent?.kind==="training"||recent?.kind==="campaign"||recent?.kind==="simulator"||recent?.kind==="momentum")?<a href={recent.kind==="momentum"?"#career-momentum":recent.kind==="campaign"?"#road-to-spring":recent.kind==="simulator"?"#simulator-history":"#training-history"} onClick={()=>markRead(recent.key)} className="mt-4 flex w-full items-center gap-3 rounded-xl bg-slate-50 p-3 text-left"><span aria-hidden="true" className="text-3xl">{recent.icon}</span><span className="min-w-0"><span className="block font-bold">{recent.title}</span><span className="block text-xs rg-muted mt-1">{recent.detail}</span></span></a>:recent?<button type="button" onClick={()=>{markRead(recent.key);openResult(recent.roundId)}} className="mt-4 flex w-full items-center gap-3 rounded-xl bg-slate-50 p-3 text-left hover:bg-slate-100">
          <span className="text-3xl" aria-hidden="true">{recent.icon}</span><span className="min-w-0"><span className="block font-bold">{recent.title}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{recent.detail}</span><span className="mt-1 block text-xs text-slate-500">{recent.date}</span></span>
        </button>:<p className="mt-4 text-sm text-slate-600">Your first round or training session will start your progress history.</p>}
      </div>
    </div>
  </section>;
}

export function PersonalQuests({engagement,today,openResult}:{engagement:Engagement;today:string;openResult:(id:string)=>void}) {
  const [archive,setArchive]=useState(false);
  const [limit,setLimit]=useState(9);
  const older=engagement.quests.filter(q=>q.end<today);
  const earned=engagement.quests.filter(q=>q.unlocked).length;
  return <section id="personal-quests" className="mt-8 scroll-mt-6" aria-label="Personal quests">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Personal quests</h2><p className="mt-1 text-sm text-slate-600">Goals matched to your history, set at the start of each period.</p></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-900">{earned} career quest stamps</span></div>
    <div className="mt-4 grid gap-3 md:grid-cols-3">{engagement.activeQuests.map(q=><QuestCard key={q.key} q={q} today={today} openResult={openResult}/>)}</div>
    <p className="mt-3 text-xs leading-5 text-slate-500">Quests award dated cosmetic stamps, not extra XP. No missed-day penalties. Historical corrections may recompute targets and completions.</p>
    {older.length>0&&<div className="mt-4">
      <button type="button" className={button} aria-expanded={archive} onClick={()=>setArchive(v=>!v)}>{archive?"Hide quest archive":"View quest archive"} ({older.length})</button>
      {archive&&<><div className="mt-3 grid gap-3 md:grid-cols-3">{older.slice(0,limit).map(q=><QuestCard key={q.key} q={q} today={today} openResult={openResult}/>)}</div>{older.length>limit&&<button className={`mt-3 ${button}`} onClick={()=>setLimit(n=>n+9)}>Show more quests</button>}</>}
    </div>}
  </section>;
}

function BadgeCard({a,openResult}:{a:Achievement;openResult:(id:string)=>void}) {
  const progress=achievementProgress(a);
  return <article className={`rg-achievement-card flex min-w-0 flex-col rounded-xl border p-4 ${a.unlocked?"border-emerald-200 bg-emerald-50":"border-slate-200 bg-white"}`}>
    <div className="flex items-center justify-between gap-2">
      <span className={`rg-achievement-emblem flex shrink-0 items-center justify-center ${a.unlocked?"":"grayscale"}`} aria-hidden="true">{a.icon}</span>
      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${rarityStyle[a.rarity]}`}>{a.rarity}</span>
    </div>
    <h3 className="mt-3 text-base font-extrabold">{a.name}</h3><p className="mt-1 text-xs text-slate-500">{a.category}{a.secret?" · Secret discovered":""}</p>
    <p className="mt-2 text-sm leading-5 text-slate-600">{a.description}</p>
    <div className="mt-auto pt-3">
      {a.unlocked?<><p className="text-xs font-bold text-emerald-800">✓ Unlocked · {a.unlocked.date}</p>{a.xp>0&&<p className="mt-1 text-xs font-semibold text-emerald-800">+{a.xp} XP already included</p>}<button type="button" onClick={()=>openResult(a.unlocked!.roundId)} className={`mt-2 text-left text-xs ${link}`}>View earning round</button></>:
      <><GoalProgress label={a.name} current={progress.value} target={progress.max}/><p className="mt-2 text-xs text-slate-600">{progress.label}</p></>}
    </div>
  </article>;
}

export function AchievementGallery({engagement,openResult}:{engagement:Engagement;openResult:(id:string)=>void}) {
  const [status,setStatus]=useState("all");
  const [category,setCategory]=useState("all");
  const [limit,setLimit]=useState(12);
  const visible=engagement.visibleAchievements.filter(a=>(status==="all"||(status==="earned"?!!a.unlocked:!a.unlocked))&&(category==="all"||category===a.category)).sort((a,b)=>Number(!!b.unlocked)-Number(!!a.unlocked)||(b.unlocked?.date??"").localeCompare(a.unlocked?.date??""));
  return <section id="career-achievements" className="mt-8 scroll-mt-6" aria-label="Career achievements">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Career achievements</h2><p className="mt-1 text-sm text-slate-600">Collect milestones in scoring, consistency, travel and career progression.</p></div><span className="text-sm font-bold text-emerald-800">{engagement.completedAchievements}/{engagement.visibleAchievements.length} visible unlocked</span></div>
    <div className="mt-4 flex flex-wrap gap-3">
      <label className="text-sm font-semibold">Status <select value={status} className={`ml-1 ${button}`} onChange={e=>{setStatus(e.target.value);setLimit(12)}}><option value="all">All achievements</option><option value="earned">Unlocked</option><option value="locked">Locked</option></select></label>
      <label className="text-sm font-semibold">Category <select value={category} className={`ml-1 ${button}`} onChange={e=>{setCategory(e.target.value);setLimit(12)}}><option value="all">All categories</option>{["Career","Performance","Exploration","Consistency","Special"].map(c=><option key={c}>{c}</option>)}</select></label>
    </div>
    {visible.length?<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{visible.slice(0,limit).map(a=><BadgeCard key={a.key} a={a} openResult={openResult}/>)}</div>:<div className={`mt-4 ${panel}`}><p className="text-sm text-slate-600">No visible achievements match these filters.</p></div>}
    {visible.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+12)} className={`mt-4 ${button}`}>Show more achievements ({visible.length-limit})</button>}
    <p className="mt-3 text-xs leading-5 text-slate-500">Secret achievements appear when discovered. Existing preview milestone XP is shown once; the new collectibles do not create extra XP or change saved achievements.</p>
  </section>;
}

export function SeasonalCollection({engagement,economy,featured,onToggle,openResult}:{engagement:Engagement;economy:RewardEconomy;featured:readonly string[];onToggle:(key:string)=>void;openResult:(id:string)=>void}) {
  const [seasonKey,setSeasonKey]=useState("all");
  const seasons=economy.seasons.filter(s=>s.key===seasonKey||seasonKey==="all");
  return <section id="season-collection" className="mt-8 scroll-mt-6" aria-label="Seasonal collections">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Seasonal trophy case</h2><p className="mt-1 text-sm text-slate-600">Collect dated crests and tees from each season.</p></div><label className="text-sm font-semibold">Collection <select value={seasonKey} className={`ml-1 ${button}`} onChange={e=>setSeasonKey(e.target.value)}><option value="all">All seasons</option>{economy.seasons.map(s=><option key={s.key} value={s.key}>{s.name}</option>)}</select></label></div>
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><strong>{engagement.collectibles.length} collectible{engagement.collectibles.length===1?"":"s"} earned · {featured.length}/3 showcased.</strong> Select earned items to feature on Career Home. Showcase choices persist in staging; the fictional preview remains session-only.</div>
    <div className="mt-4 space-y-4">{seasons.map(s=>{
      const theme=seasonTheme(s.start);
      const items=engagement.collectibles.filter(c=>c.seasonKey===s.key);
      return <div key={s.key} className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-extrabold">{theme.icon} {s.name}</h3><span className="text-xs font-semibold text-slate-600">{items.length}/10 collected · {fmt(s.xp)} season XP</span></div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">{SEASON_TIERS.map(tier=>{
          const item=items.find(c=>c.tier===tier.tier);
          const showing=!!item&&featured.includes(item.key);
          return <div key={tier.tier} className={`flex min-w-0 flex-col items-center rounded-xl border p-3 text-center ${item?theme.style:"border-slate-200 bg-slate-50 text-slate-500"}`}>
            <span className="text-xs font-semibold">Tier {tier.tier}</span><span className={`mt-2 text-3xl ${item?"":"grayscale opacity-60"}`} aria-hidden="true">{tier.icon}</span>
            <p className="mt-2 text-sm font-bold">{tier.name}</p><p className="mt-1 text-xs">{item?item.date:fmt(tier.xp)+" XP"}</p>
            {item?<><button type="button" aria-pressed={showing} aria-label={`${showing?"Remove":"Showcase"} ${s.name} ${item.name}`} className={`mt-auto pt-3 text-xs font-bold underline disabled:opacity-50 disabled:no-underline`} disabled={!showing&&featured.length>=3} onClick={()=>onToggle(item.key)}>{showing?"✓ Showcased":"Showcase"}</button><button type="button" onClick={()=>openResult(item.roundId)} className="mt-2 text-xs font-semibold underline">View round</button></>:<span className="mt-auto pt-3 text-xs">Not earned</span>}
          </div>;
        })}</div>
      </div>
    })}</div>
  </section>;
}

const labels:Record<NoticeKind,string>={level:"Level",achievement:"Achievement",quest:"Quest",challenge:"Challenge",season:"Season collectible",record:"Personal best",training:"Training",campaign:"Road to Spring",simulator:"Simulator",momentum:"Career momentum"};
export function ProgressInbox({notices,unread,markRead,markAll,openResult}:{
  notices:readonly ProgressNotice[];unread:ReadonlySet<string>;markRead:(key:string)=>void;markAll:()=>void;openResult:(id:string)=>void;
}) {
  const [filter,setFilter]=useState("all");
  const [limit,setLimit]=useState(12);
  const filtered=notices.filter(n=>filter==="all"||(filter==="unread"?unread.has(n.key):n.kind===filter));
  return <section id="progress-notifications" className="mt-8 scroll-mt-6" aria-label="Progress notifications inbox">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Progress inbox</h2><p className="mt-1 text-sm text-slate-600">Revisit the rounds, training milestones and seasonal achievements that moved your career forward.</p></div><button className={button} type="button" disabled={!unread.size} onClick={markAll}>Mark all read{unread.size?` (${unread.size})`:""}</button></div>
    <div className={`mt-4 ${panel}`}>
      <label className="text-sm font-semibold">Show <select className={`ml-1 ${button}`} value={filter} onChange={e=>{setFilter(e.target.value);setLimit(12)}}><option value="all">All notifications</option><option value="unread">Unread ({unread.size})</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <div className="mt-3 divide-y divide-slate-100">
        {filtered.slice(0,limit).map(n=><article key={n.key} className={`flex flex-wrap items-start gap-3 p-3 ${unread.has(n.key)?"rounded-lg bg-emerald-50":""}`}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xl" aria-hidden="true">{n.icon}</span>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-bold">{n.title}</p>{unread.has(n.key)&&<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">New</span>}</div><p className="mt-1 text-sm text-slate-600">{n.detail}</p><p className="mt-1 text-xs text-slate-500">{n.date} · {labels[n.kind]}</p>
            <div className="mt-2 flex flex-wrap gap-3">{(n.kind==="training"||n.kind==="campaign"||n.kind==="simulator"||n.kind==="momentum")?<a href={n.kind==="momentum"?"#career-momentum":n.kind==="campaign"?"#road-to-spring":n.kind==="simulator"?"#simulator-history":"#training-history"} className={link} onClick={()=>markRead(n.key)}>{n.kind==="momentum"?"View momentum":n.kind==="campaign"?"View season":n.kind==="simulator"?"View simulator":"View training"}</a>:<button type="button" className={link} onClick={()=>{markRead(n.key);openResult(n.roundId)}}>View round</button>}{unread.has(n.key)&&<button type="button" className="text-sm font-semibold text-slate-600 underline" onClick={()=>markRead(n.key)}>Mark read</button>}</div>
          </div>
        </article>)}
      </div>
      {!filtered.length&&<p className="mt-4 text-sm text-slate-600">{filter==="unread"?"You are all caught up.":"No progress notifications in this view yet."}</p>}
      {filtered.length>limit&&<button type="button" className={`mt-3 ${button}`} onClick={()=>setLimit(n=>n+12)}>Show more notifications</button>}
      <p className="mt-4 text-xs leading-5 text-slate-500">Notifications reflect eligible history. Read status is saved; corrections may change milestones. No emails or push notifications are sent.</p>
    </div>
  </section>;
}
