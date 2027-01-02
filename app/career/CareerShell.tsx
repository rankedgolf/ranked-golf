"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { stagingLogout } from "./staging-actions";
import type { CareerDestination } from "@/lib/career-preview/navigation";

type Mode="sample"|"history"|"staging";
type Surface="home"|"profile"|"community"|"result";
type NavItem={label:string;symbol:string;destination:CareerDestination;anchor:string};
export function CareerWordmark(){
  return <span className="rg-brand"><span className="rg-brand-mark" aria-hidden="true"><span>R</span><i/></span><span>RANKED<span className="rg-brand-golf">GOLF</span></span></span>;
}

export default function CareerShell({mode,plan,name,level,xp,unread,destination,surface,goHome,onProfile,onCommunity,children}:{mode:Mode;plan?:"free"|"pro";name:string;level:number;xp:number;unread:number;destination:CareerDestination;surface:Surface;goHome:()=>void;onProfile:()=>void;onCommunity:()=>void;children:ReactNode}){
  const menu=useRef<HTMLDetailsElement>(null);
  const main:NavItem[]=[
    {label:"Home",symbol:"⌂",destination:"overview",anchor:"career-heading"},
    {label:"Play",symbol:"⚑",destination:"play",anchor:mode==="staging"?"staging-submit":"round-lab"},
    {label:"Season",symbol:"✦",destination:"season",anchor:mode==="staging"?"road-to-spring":"season-campaign"},
    mode==="staging"?{label:"Training",symbol:"◎",destination:"training",anchor:"training-hub"}:{label:"Records",symbol:"↗",destination:"records",anchor:"personal-records"},
  ];
  const additional:NavItem[]=[
    ...(mode==="staging"?[{label:"Simulator",symbol:"▣",destination:"simulator" as const,anchor:"simulator-competition"},{label:"Records",symbol:"↗",destination:"records" as const,anchor:"personal-records"}]:[]),
    {label:"Challenges",symbol:"◎",destination:"challenges",anchor:"career-challenges"},
    {label:"Collection",symbol:"◇",destination:"collection",anchor:"career-achievements"},
    ...(mode==="staging"?[{label:"Course catalog",symbol:"⊕",destination:"catalog" as const,anchor:"course-catalog"}]:[]),
    {label:"Progress inbox",symbol:"◉",destination:"inbox",anchor:"progress-notifications"},
    ...(mode==="staging"?[{label:"Membership",symbol:"✦",destination:"membership" as const,anchor:"career-membership"}]:[]),
  ];
  const all=[...main,...additional];
  const initial=(Array.from(name.trim())[0]||"G").toUpperCase();
  const active=(item:NavItem)=>surface==="home"&&destination===item.destination;
  const moreActive=surface==="profile"||surface==="community"||additional.some(active);
  const close=()=>{if(menu.current)menu.current.open=false;};
  const home=()=>{close();goHome();};
  const profile=()=>{close();onProfile();};
  const community=()=>{close();onCommunity();};
  function navLink(item:NavItem){return <a key={item.destination} href={"#"+item.anchor} onClick={home} aria-current={active(item)?"page":undefined} className={"rg-nav-item"+(active(item)?" rg-nav-active":"")}><span className="rg-nav-icon" aria-hidden="true">{item.symbol}</span><span>{item.label}</span>{item.destination==="inbox"&&unread>0&&<small className="rg-unread">{unread}</small>}</a>;}
  function accountLinks(){return <>
    <button type="button" onClick={profile} aria-current={surface==="profile"?"page":undefined} className={"rg-nav-item"+(surface==="profile"?" rg-nav-active":"")}><span className="rg-nav-icon" aria-hidden="true">◉</span><span>My profile</span></button>
    {mode==="staging"&&<a href="#career-setup" onClick={home} className="rg-nav-item"><span className="rg-nav-icon" aria-hidden="true">✎</span><span>Player identity</span></a>}
    {mode==="sample"&&<button type="button" onClick={community} aria-current={surface==="community"?"page":undefined} className={"rg-nav-item"+(surface==="community"?" rg-nav-active":"")}><span className="rg-nav-icon" aria-hidden="true">◈</span><span>Demo community</span></button>}
  </>;}
  const modeLabel=mode==="sample"?"Fictional preview":mode==="staging"?"Career Mode":"Read-only test history";
  return <div className="rg-career rg-career-shell">
    <a className="rg-skip-link" href="#career-main">Skip to content</a>
    <aside className="rg-sidebar">
      <a href="#career-heading" onClick={home} aria-label="Ranked Golf career home"><CareerWordmark/></a>
      <div className="rg-sidebar-mode">CAREER</div>
      <nav aria-label="Career navigation" className="rg-sidebar-nav">
        {main.map(navLink)}
        <p className="rg-nav-group">EXPLORE</p>
        {mode==="staging"&&<Link href="/career/leaderboard" onClick={close} className="rg-nav-item"><span className="rg-nav-icon" aria-hidden="true">♜</span><span>XP Leaderboard</span></Link>}
        {additional.map(navLink)}
        <p className="rg-nav-group">ACCOUNT</p>
        {accountLinks()}
      </nav>
      <div className="rg-sidebar-bottom">
        <div className="rg-mini-player"><span className="rg-avatar">{initial}</span><div className="min-w-0"><p className="truncate font-bold">{name}</p><p className="text-xs rg-muted">Level {level} · {xp.toLocaleString("en-US")} XP</p>{plan&&<span className={"rg-plan-badge "+(plan==="pro"?"rg-plan-pro":"")}>{plan==="pro"?"PRO":"FREE"}</span>}</div></div>
        <p className="rg-mode-status"><span/> {modeLabel}</p>
        {mode==="staging"&&<form action={stagingLogout}><button className="rg-signout" type="submit">Sign out</button></form>}
      </div>
    </aside>
    <div className="rg-workspace">
      <header className="rg-topbar">
        <a href="#career-heading" onClick={home} className="rg-mobile-brand" aria-label="Ranked Golf career home"><CareerWordmark/></a>
        <div className="rg-topbar-section"><span className="rg-muted">Career Mode</span><span className="rg-topbar-slash">/</span><strong>{surface==="profile"?"Player profile":surface==="community"?"Community":surface==="result"?"Round results":all.find(n=>n.destination===destination)?.label??"Home"}</strong></div>
        <div className="rg-topbar-actions">
          {plan&&<span className={"rg-plan-badge rg-top-plan "+(plan==="pro"?"rg-plan-pro":"")}>{plan==="pro"?"PRO":"FREE"}</span>}
          {mode!=="staging"&&<details className="rg-mode-menu"><summary>Preview options</summary><div><Link href="/career">Example career</Link><Link href="/career?mode=empty">Start from zero</Link><Link href="/career?mode=history">My test history</Link><Link href="/career/launch">Career overview</Link></div></details>}
          <a href="#progress-notifications" onClick={home} className="rg-icon-button" aria-label={"Progress inbox"+(unread?" ("+unread+" unread)":"")} title="Progress inbox"><span aria-hidden="true">◉</span>{unread>0&&<small className="rg-notice-dot">{unread}</small>}</a>
          <button type="button" onClick={profile} className="rg-avatar rg-profile-button" aria-label="My career profile" title="My career profile">{initial}</button>
        </div>
      </header>
      {children}
      <nav className="rg-mobile-nav" aria-label="Mobile career navigation">
        {main.map(navLink)}
        <details ref={menu} className="rg-mobile-more" onKeyDown={event=>{if(event.key==="Escape"){close();menu.current?.querySelector("summary")?.focus();}}}>
          <summary className={"rg-nav-item"+(moreActive?" rg-nav-active":"")}><span className="rg-nav-icon" aria-hidden="true">•••</span><span>More</span></summary>
          <div className="rg-more-panel">
            <div className="rg-more-header"><strong>Career menu</strong><button type="button" className="rg-icon-button" aria-label="Close career menu" onClick={()=>{close();menu.current?.querySelector("summary")?.focus();}}>×</button></div>
            {mode==="staging"&&<Link href="/career/leaderboard" onClick={close} className="rg-nav-item"><span className="rg-nav-icon" aria-hidden="true">♜</span><span>XP Leaderboard</span></Link>}
        {additional.map(navLink)}
            {accountLinks()}
            <p className="rg-mode-status"><span/> {modeLabel}</p>
            {mode==="staging"&&<form action={stagingLogout}><button className="rg-signout" type="submit">Sign out</button></form>}
          </div>
        </details>
      </nav>
    </div>
  </div>;
}
