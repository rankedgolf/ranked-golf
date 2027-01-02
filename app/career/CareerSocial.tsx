"use client";

import { RATING_NOTICE } from "@/lib/rating-research/rating-notice";
import { useLayoutEffect, useRef, useState } from "react";
import { comparisonRows, ratingLabel, scoreToPar, type CareerIdentity, type DemoPost, type PreviewMode, type SampleFriend } from "@/lib/career-preview/social";

const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const button = "rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 transition hover:border-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-700";
const primary = "rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const dateText = (date: string) => new Intl.DateTimeFormat("en-US", { month:"short", day:"numeric", year:"numeric",timeZone:"UTC" }).format(new Date(date+"T00:00:00Z"));
const initials = (name:string) => name.trim().split(/\s+/).slice(0,2).map(p=>Array.from(p)[0]??"").join("").toUpperCase() || "G";
const rarityStyle: Record<string,string> = {
  Common: "bg-slate-100 text-slate-700", Rare: "bg-sky-100 text-sky-900",
  Epic: "bg-violet-100 text-violet-900", Legendary: "bg-amber-100 text-amber-900",
};
const rarityOrder: Record<string,number> = { Common:0, Rare:1, Epic:2, Legendary:3 };
function useScreenHeading(key: string) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({preventScroll:true});
    window.scrollTo({top:0,left:0,behavior:"instant"});
  }, [key]);
  return heading;
}
function Avatar({ name, large = false }: { name:string; large?:boolean }) {
  return <div aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-100 font-extrabold text-emerald-900 ${large?"size-20 text-2xl sm:size-24 sm:text-3xl":"size-11 text-sm"}`}>{initials(name)}</div>;
}

function ProfileChart({ profile }: { profile:CareerIdentity }) {
  const [windowSize,setWindowSize]=useState(6);
  const data=profile.history.slice(-windowSize);
  const values=data.flatMap(r=>[r.roundRating,r.careerRating]);
  const low=values.length?Math.floor((Math.min(...values)-1)/5)*5:0;
  const high=values.length?Math.max(low+5,Math.ceil((Math.max(...values)+1)/5)*5):100;
  const height=(v:number)=>((v-low)/(high-low))*100+"%";
  return <section className={panel} aria-label="Career rating history">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-xl font-extrabold">Rating history</h2><p className="mt-1 text-sm text-slate-600">Round-by-round performance and rolling Career Rating.</p></div>
      <label className="text-sm font-semibold text-slate-700">Show <select value={windowSize} onChange={e=>setWindowSize(Number(e.target.value))} className="ml-1 rounded-lg border border-slate-300 bg-white p-2"><option value={6}>Last 6</option><option value={12}>Last 12</option><option value={24}>Last 24</option></select></label>
    </div>
    {data.length===0 ? <div className="mt-5 rounded-xl bg-slate-50 p-6 text-sm leading-6 text-slate-600">No eligible 18-hole rating yet. Nine-hole scores still build your playing history and records.</div> : <>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600"><span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-emerald-800"/>Career Rating</span><span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-emerald-300"/>Round Rating</span><span>Truncated scale {low}–{high}</span></div>
      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} aria-label="Scrollable rating chart">
        <div className="min-w-full p-3" style={{width:Math.max(0,data.length*64+40)}}>
          <div className="flex gap-2">
            <div className="flex h-40 w-8 shrink-0 flex-col justify-between text-[11px] text-slate-500"><span>{high}</span><span>{(high+low)/2}</span><span>{low}</span></div>
            <div className="flex min-w-0 flex-1 gap-2" role="img" aria-label={data.map(r=>r.date+": Round Rating "+r.roundRating.toFixed(1)+", Career Rating "+r.careerRating.toFixed(1)).join("; ")}>
              {data.map(r=><div className="min-w-0 flex-1 text-center" key={r.id}>
                <div className="relative flex h-40 items-end justify-center gap-[3px] border-b border-slate-300 bg-slate-50" aria-hidden="true">
                  <div className="w-1/3 max-w-7 rounded-t bg-emerald-300" style={{height:height(r.roundRating)}} title={"Round Rating "+r.roundRating.toFixed(1)}/>
                  <div className="w-1/3 max-w-7 rounded-t bg-emerald-800" style={{height:height(r.careerRating)}} title={"Career Rating "+r.careerRating.toFixed(1)}/>
                </div>
                <p className="mt-1 whitespace-nowrap text-[10px] font-semibold tabular-nums sm:text-xs">{r.careerRating.toFixed(1)}</p>
                <p className="text-[10px] text-slate-500">{r.date.slice(5)}</p>
              </div>)}
            </div>
          </div>
        </div>
      </div>
      <details className="mt-4 text-sm"><summary className="cursor-pointer font-bold text-emerald-800">View exact ratings and scores</summary>
        <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[460px] text-left text-sm"><thead className="bg-slate-50"><tr>{["Date / course","Gross score","Round Rating","Career Rating"].map(h=><th key={h} className="p-2" scope="col">{h}</th>)}</tr></thead>
          <tbody>{data.map(r=><tr className="border-t border-slate-100" key={r.id}><td className="p-2">{r.date}<span className="block text-xs text-slate-600">{r.course}</span></td><td className="p-2">{r.score}</td><td className="p-2">{r.roundRating.toFixed(1)}</td><td className="p-2">{r.careerRating.toFixed(1)}</td></tr>)}</tbody></table></div>
      </details>
    </>}
    <p className="mt-3 text-xs leading-5 text-slate-500">Only eligible 18-hole cards are rated. Career Rating averages the latest ten eligible rated rounds. One to four rounds are provisional.</p>
  </section>;
}

export function CareerProfile({ name, profile, own, mode, friend, onHome, onCommunity, onShowcase, openResult, seasonalTitle, onSeasonTitle }: {
  name:string; profile:CareerIdentity; own:boolean; mode:PreviewMode; friend?:SampleFriend; seasonalTitle?:{title:string;emblem:string;season:string}|null; onSeasonTitle?:()=>void;
  onHome:()=>void; onCommunity:()=>void; onShowcase:()=>void; openResult:(id:string)=>void;
}) {
  const heading=useScreenHeading(name);
  const [allBadges,setAllBadges]=useState(false);
  const sortedBadges=[...profile.achievements].sort((a,b)=>(rarityOrder[b.rarity]??0)-(rarityOrder[a.rarity]??0)||(b.unlocked?.date??"").localeCompare(a.unlocked?.date??"")||a.key.localeCompare(b.key));
  const status=profile.status==="established"?"Established estimate":profile.status==="provisional"?"Provisional estimate":"Not rated yet";
  return <main id="career-main" tabIndex={-1} className="rg-subpage">
    <div className="mx-auto max-w-5xl">
      <nav className="flex flex-wrap items-center gap-2" aria-label="Career profile navigation">
        <button type="button" onClick={onHome} className={button}>← Career Home</button>
        {mode==="sample"&&<button type="button" onClick={onCommunity} className={button}>Demo community</button>}
      </nav>
      <p className="mt-5 text-sm font-semibold text-emerald-800">{mode==="staging"?"Career Mode career profile":mode==="history"?"Private local history · read only":"Public profile design · fictional preview"}</p>
      <section className="rg-profile-hero mt-3 p-5 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={name} large/>
            <div className="min-w-0">
              <h1 ref={heading} tabIndex={-1} className="break-words text-3xl font-extrabold tracking-tight outline-none sm:text-4xl">{name}</h1>
              <p className="mt-1 text-sm text-emerald-100">{friend?friend.location+" · Fictional golfer":mode==="sample"?"Your demo career":"Your private replay"}</p>
              <span className="mt-2 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-bold">{profile.emblem} Level {profile.level} · {profile.title}</span>
              {own&&seasonalTitle&&<p className="mt-2 font-bold rg-coach-accent">{seasonalTitle.emblem} {seasonalTitle.title} · {seasonalTitle.season}</p>}
              {own&&onSeasonTitle&&<button type="button" onClick={onSeasonTitle} className="mt-2 text-sm underline text-emerald-100">Choose seasonal title</button>}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-sm font-semibold text-emerald-100">Career Rating</p>
            <p className="mt-1 text-6xl font-black tabular-nums tracking-tight">{ratingLabel(profile.careerRating)}</p>
            <p className="mt-1 text-sm text-emerald-100">{status} · {profile.ratedRounds} rated rounds</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/20 pt-5 sm:grid-cols-4">
          {[
            [mode==="staging"?"Lifetime Career XP":"Lifetime preview XP",profile.xp.toLocaleString("en-US")],["Achievements",profile.achievements.length],["Season collectibles",profile.earnedCollectionCount],["First round",profile.joinedOn?dateText(profile.joinedOn):"—"],
          ].map(([label,value])=><div key={label}><p className="text-xs text-emerald-100">{label}</p><p className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</p></div>)}
        </div>
      </section>
      <p className="mt-3 text-xs leading-5 text-slate-600">{mode==="sample"?"This is a local representation of a future public profile; it is not published or accessible by a real public link.":"Only your authenticated private history is used. This page cannot be published or exported."} {RATING_NOTICE}</p>

      <section className="mt-5" aria-label="Career highlights">
        <h2 className="mb-3 text-xl font-extrabold">Career highlights</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Best Round Rating",ratingLabel(profile.bestRating)],["Highest Career Rating",ratingLabel(profile.highestCareerRating)],
            ["Best 18-hole score",profile.best18??"—"],["Best 9-hole score",profile.best9??"—"],
            ["Rounds submitted",profile.totalRounds],["Nine-hole rounds",profile.nineHoleRounds],
            ["Distinct playing days",profile.days],["Courses played",profile.courses],
          ].map(([label,value])=><div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4" key={label}><p className="text-sm font-semibold text-slate-600">{label}</p><p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">{value}</p></div>)}
        </div>
      </section>
      <div className="mt-5"><ProfileChart profile={profile}/></div>

      <section className={"mt-5 "+panel} aria-label="Trophy showcase">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">Trophy showcase</h2>{own&&<button type="button" onClick={onShowcase} className={button}>Manage showcase</button>}</div>
        {profile.collectibles.length ? <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {profile.collectibles.map(c=><article key={c.key} className="rounded-xl border border-amber-200 bg-amber-50 p-4"><span className="text-3xl" aria-hidden="true">{c.icon}</span><h3 className="mt-2 font-extrabold">{c.name}</h3><p className="mt-1 text-xs text-amber-900">{c.seasonName} · Tier {c.tier}</p></article>)}
        </div> : <p className="mt-3 text-sm leading-6 text-slate-600">{own?"Showcase up to three earned season collectibles from Career Home.":"This golfer hasn't chosen any trophies yet."}</p>}
      </section>
      <section className={"mt-5 "+panel} aria-label="Profile achievements">
        <h2 className="text-xl font-extrabold">Achievement cabinet <span className="text-base font-semibold text-slate-500">({sortedBadges.length})</span></h2>
        <p className="mt-1 text-sm text-slate-600">Earned achievements, with rarer badges featured first.</p>
        {sortedBadges.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{sortedBadges.slice(0,allBadges?undefined:6).map(a=><article key={a.key} className="min-w-0 rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2"><span className="text-2xl" aria-hidden="true">{a.icon}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${rarityStyle[a.rarity]}`}>{a.rarity}</span></div>
          <h3 className="mt-2 font-bold">{a.name}</h3><p className="mt-1 text-xs text-slate-500">Earned {a.unlocked?.date}</p>
        </article>)}</div> : <p className="mt-3 text-sm text-slate-600">No achievements yet. Every career starts with a first round.</p>}
        {sortedBadges.length>6&&<button type="button" onClick={()=>setAllBadges(v=>!v)} className={button+" mt-4"}>{allBadges?"Show featured achievements":"View all earned achievements"}</button>}
      </section>
      {own&&profile.history.length>0&&<section className={"mt-5 "+panel}><h2 className="text-xl font-extrabold">Recent rated rounds</h2>
        <div className="mt-3 divide-y divide-slate-100">{profile.history.slice(-5).reverse().map(r=><div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-words font-bold">{r.course}</p><p className="text-sm text-slate-600">{r.date} · {r.score} strokes · 18 holes</p></div><button type="button" onClick={()=>openResult(r.id)} className={button}>{r.roundRating.toFixed(1)} · View result</button></div>)}</div>
      </section>}
    </div>
  </main>;
}

export function CareerCommunity({ profile, friends, posts, props, onProps, onRemove, onHome, onProfile, openResult }: {
  profile:CareerIdentity; friends:readonly SampleFriend[]; posts:readonly DemoPost[]; props:ReadonlySet<string>;
  onProps:(key:string)=>void; onRemove:(id:string)=>void; onHome:()=>void; onProfile:(id:string|null)=>void; openResult:(id:string)=>void;
}) {
  const heading=useScreenHeading("community");
  const [filter,setFilter]=useState("all");
  const [friendId,setFriendId]=useState<string>(friends[0]?.id??"");
  const compare= friends.find(f=>f.id===friendId);
  const visible=posts.filter(p=>filter==="all"||filter==="best"&&p.card.personalBest||filter==="mine"&&p.owner==="self"||filter==="friends"&&p.owner==="friend");
  return <main id="career-main" tabIndex={-1} className="rg-subpage">
    <div className="mx-auto max-w-6xl">
      <nav className="flex flex-wrap gap-2" aria-label="Community navigation"><button type="button" onClick={onHome} className={button}>← Career Home</button><button type="button" onClick={()=>onProfile(null)} className={button}>My career profile</button></nav>
      <header className="mt-5">
        <p className="text-sm font-semibold text-emerald-800">Fictional golfers · local preview</p>
        <h1 ref={heading} tabIndex={-1} className="mt-1 text-4xl font-extrabold tracking-tight outline-none sm:text-5xl">Career community</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Celebrate progress, give props and compare careers. Your simulated rounds appear here only when you share them. Nothing goes to the live activity feed.</p>
      </header>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-label="Career community feed" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-extrabold">Activity feed</h2><label className="text-sm font-semibold">Filter <select className="ml-1 rounded-lg border border-slate-300 bg-white p-2" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All activity</option><option value="mine">My shared rounds</option><option value="friends">Demo friends</option><option value="best">Personal bests</option></select></label></div>
          {visible.length===0?<div className={"mt-3 "+panel}><p className="text-sm leading-6 text-slate-600">{filter==="mine"?"No shared rounds yet. Open a round result and choose Share round to demo feed.":"No matching activity yet."}</p></div>:<div className="mt-3 space-y-4">
            {visible.map(post=><article className={panel} key={post.key}>
              <div className="flex items-center gap-3"><Avatar name={post.card.golfer}/><div className="min-w-0 flex-1"><button type="button" onClick={()=>onProfile(post.personId)} className="break-words text-left font-extrabold text-emerald-900 hover:underline">{post.card.golfer}</button><p className="text-xs text-slate-500">{post.card.date} · {post.owner==="self"?"Your shared round":"Fictional friend"}</p></div>{post.card.personalBest&&<span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">🏆 Personal best</span>}</div>
              <div className="rg-profile-hero mt-4 p-4 sm:p-5">
                <p className="break-words text-lg font-bold">{post.card.course}</p><p className="mt-1 text-xs text-emerald-100">{post.card.tee} · {post.card.holes} holes</p>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-4">
                  <div><p className="text-xs text-emerald-100">{post.card.roundRating===null?"9-hole score":"Round Rating"}</p><p className="mt-1 text-4xl font-black tabular-nums">{post.card.roundRating===null?post.card.score:ratingLabel(post.card.roundRating)}</p></div>
                  <div><p className="text-xs text-emerald-100">{post.card.roundRating===null?"Score to par":"Gross score"}</p><p className="mt-1 text-3xl font-bold tabular-nums">{post.card.roundRating===null?scoreToPar(post.card.toPar):post.card.score}</p><p className="mt-1 text-xs text-emerald-100">{post.card.roundRating===null?"No 18-hole rating":scoreToPar(post.card.toPar)+" to par"}</p></div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" aria-pressed={props.has(post.key)} onClick={()=>onProps(post.key)} className={props.has(post.key)?primary:button}>{props.has(post.key)?"👏 Props given":"👏 Give props"} · {props.has(post.key)?1:0}</button>
                {post.cardId&&<><button type="button" onClick={()=>openResult(post.cardId!)} className={button}>View result</button><button type="button" onClick={()=>onRemove(post.cardId!)} className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 underline hover:text-red-700">Remove post</button></>}
                {post.owner==="friend"&&<button type="button" onClick={()=>{setFriendId(post.personId!);document.getElementById("friend-comparison")?.scrollIntoView({block:"start",behavior:"instant"});}} className={button}>Compare careers</button>}
              </div>
            </article>)}
          </div>}
        </section>
        <aside className="min-w-0 space-y-5">
          <section className={panel} aria-label="Demo friends">
            <h2 className="text-xl font-extrabold">Demo friends</h2>
            <div className="mt-3 divide-y divide-slate-100">{friends.map(f=><div key={f.id} className="flex items-center gap-3 py-3"><Avatar name={f.name}/><div className="min-w-0 flex-1"><button type="button" onClick={()=>onProfile(f.id)} className="break-words text-left font-bold text-emerald-900 hover:underline">{f.name}</button><p className="text-xs text-slate-600">{f.location} · Level {f.profile.level}</p></div><p className="font-extrabold tabular-nums">{ratingLabel(f.profile.careerRating)}</p></div>)}</div>
          </section>
          {compare&&<section id="friend-comparison" className={"scroll-mt-6 "+panel} aria-label="Compare careers">
            <h2 className="text-xl font-extrabold">Compare careers</h2>
            <label className="mt-3 block text-sm font-semibold">Compare with<select value={friendId} onChange={e=>setFriendId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5">{friends.map(f=><option value={f.id} key={f.id}>{f.name}</option>)}</select></label>
            <div className="mt-4 overflow-x-auto"><table className="w-full table-fixed text-sm" aria-label="Side-by-side career statistics"><thead><tr className="border-b border-slate-200 text-slate-600"><th className="w-[44%] py-2 text-left" scope="col">Career stat</th><th className="break-words px-1 py-2 text-right" scope="col">You</th><th className="break-words px-1 py-2 text-right" scope="col">{compare.name.split(" ")[0]}</th></tr></thead>
              <tbody>{comparisonRows(profile,compare.profile).map(row=><tr className="border-b border-slate-100" key={row.label}><th scope="row" className="break-words py-3 pr-1 text-left text-xs font-semibold text-slate-600 sm:text-sm">{row.label}</th><td className="break-words px-1 py-3 text-right font-bold tabular-nums">{row.own}</td><td className="break-words px-1 py-3 text-right font-bold tabular-nums">{row.friend}</td></tr>)}</tbody></table></div>
            <p className="mt-3 text-xs leading-5 text-slate-500">Compare like-for-like stats. Gross scores depend on tee difficulty; provisional and unrated profiles are not equivalent to established ratings. This is not a competitive leaderboard.</p>
            <button type="button" onClick={()=>onProfile(compare.id)} className={button+" mt-3 w-full"}>View {compare.name.split(" ")[0]}’s career profile</button>
          </section>}
        </aside>
      </div>
    </div>
  </main>;
}
