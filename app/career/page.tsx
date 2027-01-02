import {googleEnabled,emailSignupReady} from "@/lib/career-staging/auth";
import {startGoogle} from "../auth/membership";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getLevelTitle } from "@/lib/campaign/levelTitles";
import { levelThresholds } from "@/lib/campaign/awardXP";
import { careerPublicEnabled, careerSignupRehearsalEnabled } from "@/lib/career-staging/config";
import { verifiedStagingAccount, loadStagingData } from "@/lib/career-staging/data";
import { stagingLogin, stagingLogout, stagingSignUp } from "./staging-actions";
import {careerBillingConfig} from "@/lib/billing/career-config";
import "./career.css";
import { StagingSignIn } from "./StagingSignIn";
import {CareerWordmark} from "./CareerShell";
import CareerExperience, { type CareerProgress } from "./CareerExperience";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Career Mode | Ranked Golf",
  robots: { index: false, follow: false },
};

function progress(name: string, xp: number | null, level: number | null): CareerProgress {
  const validXP = typeof xp === "number" && Number.isFinite(xp) && xp >= 0 ? xp : null;
  const validLevel = typeof level === "number" && Number.isInteger(level) && level >= 1 ? level : null;
  const start = validLevel === null ? null : levelThresholds[validLevel - 1] ?? null;
  const next = validLevel === null ? null : levelThresholds[validLevel] ?? null;
  // Do not silently reconcile legacy saved XP/levels or overstate advancement.
  const consistent = validXP !== null && start !== null && next !== null && validXP >= start && validXP < next;
  return {
    name, xp: validXP, level: validLevel,
    levelTitle: validLevel === null ? null : getLevelTitle(validLevel).title,
    nextXP: consistent ? next : null,
    levelStartXP: consistent ? start : null,
  };
}

export default async function CareerPage({ searchParams }: { searchParams: Promise<{ mode?: string; error?: string; result?: string; catalog?: string; sim?: string; sim_id?: string; comp?: string; training?:string; training_id?:string; billing?:string }> }) {
  const params = await searchParams;
  const { mode } = params;
  const today = new Date().toISOString().slice(0, 10);
  if(!careerPublicEnabled())notFound();
  {
    const {db,user,profile}=await verifiedStagingAccount();
    const open=!user&&careerSignupRehearsalEnabled()&&await emailSignupReady();
    const signup=mode==="signup"&&open;
    if(!user) return <main className="rg-career rg-login">
      <div className="rg-login-art"><CareerWordmark/><div><p className="rg-kicker">Career Mode</p><h2 className="rg-login-copy mt-3">Golf is a career. Make it yours.</h2><p className="mt-4 max-w-sm text-sm text-emerald-100">Play outside. Compete indoors. Practice with purpose. Build ratings, personal records, levels and seasonal rewards.</p></div></div>
      <div className="rg-login-form"><div className="rg-login-panel">
        <div className="rg-login-art-mobile"><CareerWordmark/></div>
        <p className="rg-kicker">Ranked Golf · Career Mode</p>
        <h1 className="rg-page-title mt-2">{signup?"Create a Free Career account":"Welcome to Career Mode"}</h1>
        <p className="mt-3 text-sm rg-muted">{signup?"Create your golfer profile and start tracking your game.":"Sign in with your Ranked Golf account to continue your career."}</p>
        {params.error==="busy"&&<p role="alert">Too many sign-in attempts. Wait a few minutes and try again.</p>}
        {params.error==="service"&&<p role="alert">The sign-in service is temporarily unavailable. Try again shortly.</p>}
        {params.error==="login"&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">Unable to sign in with those credentials.</p>}
        {signup&&params.error==="signup"&&<p role="alert" className="mt-3 text-sm text-red-800">Use a valid email and a password of at least 12 characters.</p>}
        {signup&&params.error==="confirmation"&&<p role="status" className="mt-3 text-sm text-emerald-900">Account requested. Email confirmation must be completed before enrollment. Open the email link in this browser.</p>}
        {["google","callback"].includes(params.error??"")&&<p role="alert">Sign-in could not be completed. Try again or request a fresh link.</p>}
        {params.result==="password"&&<p role="status">Password changed. Sign in with your new password.</p>}
        {await googleEnabled()&&<form action={startGoogle}><button className="my-4 w-full rounded-lg border p-3 font-semibold">Continue with Google</button></form>}
        <StagingSignIn signup={signup} action={signup?stagingSignUp:stagingLogin}>
          {signup&&<><p className="text-xs rg-muted">Use 12 or more characters for your password.</p><label className="block text-sm font-semibold">Display name<input required name="display_name" maxLength={40} className="mt-2 w-full rounded-lg border p-3"/></label></>}
          <label className="block text-sm font-semibold">Email<input required name="email" type="email" autoComplete="username" className="mt-2 w-full rounded-lg border p-3"/></label>
          <label className="block text-sm font-semibold">Password<input required name="password" type="password" autoComplete={signup?"new-password":"current-password"} minLength={signup?12:undefined} className="mt-2 w-full rounded-lg border p-3"/></label>
          <button className="rg-primary-button w-full" type="submit">{signup?"Create Free account ↗":"Sign in ↗"}</button>
        </StagingSignIn>
        {!signup&&<Link href="/forgot-password" className="mt-4 block underline">Forgot password?</Link>}
        {open&&<Link href={signup?"/career":"/career?mode=signup"} className="mt-4 block text-sm font-semibold underline">{signup?"Already registered? Sign in":"Create a Free account"}</Link>}
        <Link href="/career/launch" className="mt-4 inline-block text-sm font-semibold underline">Explore Career Mode and compare membership plans</Link>
      </div></div>
    </main>;
    if(!profile) return <main className="rg-career rg-access-screen"><div className="rg-stat-card"><CareerWordmark/><h1 className="mt-6 text-2xl font-bold">Career enrollment required</h1><p className="mt-3 rg-muted">Your account needs review before you can save scorecards. Please contact Ranked Golf support.</p><form action={stagingLogout}><button className="mt-5 rg-primary-button">Sign out</button></form></div></main>;
    let loaded: Awaited<ReturnType<typeof loadStagingData>> | null = null;
    try { loaded=await loadStagingData(db,user.id,today,profile.is_admin===true); } catch { /* Fail closed on incomplete data. */ }
    if(!loaded) return <main className="rg-career rg-access-screen"><div className="rg-stat-card"><CareerWordmark/><h1 className="mt-6 text-2xl font-bold">Career history unavailable</h1><p className="mt-3 rg-muted">No partial rating or XP total is displayed. Try again.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/career" className="rg-primary-button">Reload</Link><form action={stagingLogout}><button className="rg-outline-button">Sign out</button></form></div></div></main>;
    const resultId=loaded.rounds.some(r=>r.id===params.result)?params.result!:null;
    return <CareerExperience key={user.id+":"+loaded.rounds.length+":"+resultId+":"+params.error+":"+params.catalog+":"+loaded.catalog.rewards.xp+":"+loaded.membership.plan+":"+loaded.simulator.count+":"+params.sim+":"+params.sim_id+":"+params.comp+":"+loaded.competition.entries.map(e=>e.status).join(",")+":"+loaded.seasonPass.equipped?.key+":"+loaded.training.count+":"+params.training+":"+params.training_id}
      mode="staging" today={today} initialRounds={loaded.rounds} progress={progress(loaded.setup?.display_name||profile.display_name||"Golfer",null,null)}
      staging={{needsBillingAccess:loaded.needsBillingAccess,hasPaidSubscription:loaded.hasPaidSubscription,founderToday:new Intl.DateTimeFormat("sv-SE",{timeZone:"America/New_York"}).format(new Date()),billingEnabled:!!careerBillingConfig(),billingNotice:params.billing??null,legacy:loaded.legacy,founderGrant:loaded.founderGrant,simulatorProgression:loaded.simulatorProgression,starterJourney:loaded.starterJourney,momentum:loaded.momentum,roadToSpring:loaded.roadToSpring,training:loaded.training,trainingRequestId:crypto.randomUUID(),trainingNotice:params.training??null,trainingResultId:loaded.training.recent.some(r=>r.id===params.training_id)?params.training_id!:null,competition:loaded.competition,competitionNotice:params.comp??null,seasonPass:loaded.seasonPass,simulator:loaded.simulator,simulatorNotice:params.sim??null,simulatorResultId:loaded.simulator.recent.some(r=>r.id===params.sim_id)?params.sim_id!:null,simulatorRequestId:crypto.randomUUID(),membership:loaded.membership,setup:loaded.setup,tees:loaded.tees,requestId:crypto.randomUUID(),resultId,error:params.error??null,preferences:loaded.preferences,rewardSummary:loaded.rewardSummary,catalog:{...loaded.catalog,notice:params.catalog??null}}}/>;
  }
}
