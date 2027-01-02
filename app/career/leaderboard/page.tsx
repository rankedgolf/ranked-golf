import type {Metadata} from "next";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {careerPublicEnabled} from "@/lib/career-staging/config";
import {verifiedStagingAccount} from "@/lib/career-staging/data";
import {parseXPStandings,xpPeriod,XP_PERIODS,XP_PERIOD_LABELS,type XPStandings,type XPRank} from "@/lib/career-staging/leaderboard";
import {levelForXP} from "@/lib/career-preview/economy";
import {CareerWordmark} from "../CareerShell";
import "../career.css";
import "./leaderboard.css";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Career XP Leaderboard | Ranked Golf",robots:{index:false,follow:false}};
const number=(n:number)=>n.toLocaleString("en-US");
const fmt=(s:string)=>new Date(s+"T00:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
function endInclusive(s:string){return new Date(Date.parse(s+"T00:00:00Z")-86400000).toISOString().slice(0,10);}
function Player({row}:{row:XPRank}){
 return <div className="rg-xp-player"><span className="rg-xp-avatar" aria-hidden="true">{row.alias.slice(0,2).toUpperCase()}</span><div className="min-w-0"><p className="rg-xp-name">{row.alias}{row.is_you&&<span className="rg-xp-you">You</span>}</p><p className="text-xs rg-muted">Level {levelForXP(row.lifetime_xp).level}{row.pioneer&&<> · <span className="rg-xp-pioneer">Career Pioneer</span></>}</p></div></div>;
}
export default async function CareerXPLeaderboard({searchParams}:{searchParams:Promise<{period?:string}>}){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user)redirect("/career");
 if(!profile)notFound();
 const period=xpPeriod((await searchParams).period);
 let standings:XPStandings|null=null;
 try{const {data,error}=await db.rpc("rg_release_xp_standings",{p_period:period});if(!error)standings=parseXPStandings(data,period);}catch{/* No invented or partial ranking data. */}
 const href=(p:string)=>"/career/leaderboard?period="+p;
 const own=standings?.own;
 return <main className="rg-career rg-xp-page">
   <header className="rg-xp-header"><Link href="/career" aria-label="Ranked Golf Career Home"><CareerWordmark/></Link><Link href="/career" className="rg-outline-button">← Career Home</Link></header>
   <div className="rg-xp-content">
    <div className="rg-xp-title"><div><p className="rg-kicker">Career Mode · Career Mode</p><h1 className="rg-page-title">XP Leaderboard</h1><p className="rg-muted mt-2">Every round and every practice session counts.</p></div><span className="rg-xp-live"><i/> Saved XP standings</span></div>
    <nav className="rg-xp-tabs" aria-label="XP leaderboard period">{XP_PERIODS.map(p=><Link key={p} href={href(p)} aria-current={p===period?"page":undefined} className={p===period?"rg-xp-selected":""}>{XP_PERIOD_LABELS[p]}</Link>)}</nav>
    {!standings?<section className="rg-stat-card mt-4" role="alert"><h2 className="text-xl font-bold">Standings unavailable</h2><p className="rg-muted mt-2">No estimated ranks are displayed. Please try again.</p><Link href={href(period)} className="rg-outline-button mt-4">Reload leaderboard</Link></section>:<>
    <section className="rg-xp-overview">
     <div className="rg-xp-own"><p className="rg-kicker">Your {period==="all"?"lifetime":"current period"} standing</p><div className="rg-xp-own-metrics"><div><p className="rg-xp-big">{own?.position!=null?"#"+own.position:"—"}</p><p className="text-sm rg-muted">Rank</p></div><div><p className="rg-xp-big">{number(own?.xp??0)}</p><p className="text-sm rg-muted">XP</p></div></div><p className="rg-muted mt-3 text-sm">{own?.position!=null?`Among ${number(standings.participants)} active golfers`:"Earn eligible XP to enter the standings."}</p></div>
     <div className="rg-xp-period-info"><p className="rg-kicker">{XP_PERIOD_LABELS[period]}</p><h2 className="text-xl font-extrabold mt-2">{standings.start&&standings.end?`${fmt(standings.start)} – ${fmt(endInclusive(standings.end))}`:"Your full Career legacy"}</h2><p className="rg-muted mt-2 text-sm">{period==="all"?"Includes carried-over XP, the 500 XP Pioneer bonus and new earned XP.":"Newly earned XP only. Previous-system XP and the Pioneer bonus do not count."}</p>{period!=="all"&&<p className="rg-muted text-xs mt-3">Period resets at 00:00 UTC. Season = calendar quarter.</p>}</div>
    </section>
    <section className="rg-xp-table-card" aria-label="XP standings"><header className="rg-xp-table-header"><div><h2 className="text-xl font-bold">Standings</h2><p className="rg-muted text-sm mt-1">{number(standings.participants)} ranked {standings.participants===1?"golfer":"golfers"} · ties share rank</p></div><span className="rg-kicker">XP</span></header>
    {standings.rows.length?<><ol className="rg-xp-list">{standings.rows.map((row,i)=><li className={"rg-xp-row"+(row.is_you?" rg-xp-row-you":"")} key={i}><span className={"rg-xp-position"+(row.position===1?" rg-xp-first":"")}>{row.position===1?"♛":`#${row.position}`}<span className="sr-only">{row.position===1?"Rank 1":""}</span></span><Player row={row}/><span className="rg-xp-amount">{number(row.xp)}</span></li>)}</ol>{standings.participants>50&&<p className="rg-muted p-4 text-sm">Showing the leading 50 golfers; your rank above includes the entire field.</p>}</>:<div className="rg-xp-empty"><h3 className="text-lg font-bold">A fresh leaderboard</h3><p className="rg-muted mt-2">No qualifying XP in this period yet. Be the first to earn your place.</p><Link href="/career#staging-submit" className="rg-primary-button mt-4">Play a round ↗</Link></div>}
    </section>
    <p className="rg-muted mt-5 text-sm">Provisional, disputed and retired tees are excluded. Standings reflect trusted outdoor rewards, settled simulator XP, eligible training XP and approved catalog contributions. Corrected or voided activity is reflected in the totals. Career Rating and sanctioned competition standings are separate.</p>
    </>}
   </div>
 </main>;
}
