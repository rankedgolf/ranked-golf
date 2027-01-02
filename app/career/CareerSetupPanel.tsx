"use client";
import { useActionState, useState, type FormEvent } from "react";
import { careerFocuses, careerStarter, nextCareerObjective, parseCareerSetup, type CareerFocus, type CareerSetup, type CareerActivityCounts } from "@/lib/career-preview/onboarding";
import type { buildCareerSnapshot } from "@/lib/career-preview/snapshot";
import CareerActivityChoices from "./CareerActivityChoices";
import { saveStagingSetup } from "./staging-actions";

type Snapshot = ReturnType<typeof buildCareerSnapshot>;
export function NextCareerObjective({career,focus,today,mode,onPlay,onChallenges}:{career:Snapshot;focus:CareerFocus;today:string;mode:"staging"|"sample";onPlay?:()=>void;onChallenges?:()=>void}) {
  const objective = nextCareerObjective(career,focus,today);
  const href=objective.action==="play"?(mode==="staging"?"#staging-submit":"#round-lab"):"#personal-quests";
  const handler=objective.action==="play"?onPlay:onChallenges;
  return <section className="rg-objective">
    <span className="rg-objective-mark" aria-hidden="true">◎</span>
    <div className="min-w-0 flex-1"><p className="rg-kicker">Your next objective</p><h2 className="mt-1 text-xl font-extrabold">{objective.title}</h2><p className="mt-2 text-sm rg-muted leading-6">{objective.detail}</p><p className="mt-2 font-bold rg-objective-target">{objective.target}</p></div>
    {handler?<button type="button" className="rg-primary-button" onClick={handler}>{objective.action==="play"?"Play another round":"View challenges"} ↗</button>:<a className="rg-primary-button" href={href}>{objective.action==="play"?(career.totalRounds?"Play another round":"Submit first round"):"View challenges"} ↗</a>}
  </section>;
}
export default function CareerSetupPanel({setup,career,counts,name,mode,onSampleSave}:{setup:CareerSetup|null;career:Snapshot;counts:CareerActivityCounts;name:string;mode:"sample"|"staging";onSampleSave:(setup:CareerSetup)=>void}) {
  const [editing,setEditing]=useState(!setup);
  const [displayName,setDisplayName]=useState(setup?.display_name??name.slice(0,32));
  const [focus,setFocus]=useState<CareerFocus>(setup?.focus??"improve");
  const [sampleError,setSampleError]=useState("");
  const [state,action,pending]=useActionState(saveStagingSetup,{error:null});
  const starter=careerStarter(setup,counts,mode);
  const complete=starter.stage==="active";
  const focusLabel=careerFocuses.find(item=>item.key===setup?.focus)?.label;
  function handleSample(event:FormEvent<HTMLFormElement>) {
    if(mode!=="sample")return;
    event.preventDefault();
    const next=parseCareerSetup(displayName,focus);
    if(!next){setSampleError("Choose a display name of 2–32 characters and a career goal.");return;}
    setSampleError("");onSampleSave(next);setEditing(false);
    window.location.hash="career-setup";
  }
  return <section id="career-setup" className={"rg-setup rounded-2xl border "+(complete&&!editing?"rg-setup-compact":"p-5 sm:p-6")}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><p className="rg-kicker">{complete?"Your player identity":setup?"Step 2 of 2":"Step 1 of 2"}</p><h2 className="mt-1 text-2xl font-extrabold">{complete?setup!.display_name:setup?"Ready when you are.":"Start your golf career."}</h2><p className="mt-2 text-sm rg-muted leading-6">{complete?focusLabel:setup?"Your player identity is saved. Choose one activity below to start earning progress.":"Choose a display name and a goal. You can change both anytime. No paid membership required."}</p></div>
      {setup&&!editing&&<button type="button" className="rg-outline-button" onClick={()=>setEditing(true)}>Edit identity &amp; goal</button>}
    </div>
    {!complete&&<ol aria-label="Getting started" className="rg-setup-steps">{starter.steps.map((step,i)=><li key={step.label} className={step.done?"rg-step-done":""}><span className="rg-step-number" aria-hidden="true">{step.done?"✓":i+1}</span><div><p className="text-sm font-bold">{step.label}</p><p className="mt-1 text-xs rg-muted">{step.done?"Complete":step.detail}</p></div></li>)}</ol>}
    {editing?<form action={mode==="staging"?action:undefined} onSubmit={handleSample} className="mt-5 space-y-4">
      <label className="block text-sm font-semibold">Player display name<input autoComplete="off" name="display_name" type="text" minLength={2} maxLength={32} required className="mt-2 w-full rounded-lg border px-3 py-3 sm:max-w-md" value={displayName} onChange={event=>setDisplayName(event.target.value)} /></label>
      <fieldset><legend className="text-sm font-bold">What do you want to achieve?</legend><div className="rg-focus-grid mt-2">{careerFocuses.map(item=><label key={item.key} className={"rg-focus-choice"+(focus===item.key?" rg-focus-selected":"")}><input type="radio" name="focus" value={item.key} checked={focus===item.key} onChange={()=>setFocus(item.key)}/><span><strong className="block text-sm">{item.label}</strong><span className="mt-1 block text-xs rg-muted leading-5">{item.description}</span></span></label>)}</div></fieldset>
      {(state.error||sampleError)&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error||sampleError}</p>}
      <div className="flex flex-wrap gap-2"><button type="submit" disabled={pending} className="rg-primary-button disabled:opacity-50">{pending?"Saving…":setup?"Save identity & goal":"Save & choose an activity"} ↗</button>{setup&&<button type="button" className="rg-outline-button" onClick={()=>setEditing(false)}>Cancel</button>}</div>
      <p className="text-xs rg-muted">{mode==="staging"?"Career Mode identity. This does not change your login, membership or rewards.":"Fictional preview; no account or password is collected. Changes reset on reload."}</p>
    </form>:!complete?<><CareerActivityChoices mode={mode} counts={counts} first/><p className="mt-4 text-xs rg-muted">An eligible 18-hole outdoor round starts your separate Career Rating. You do not need one to begin.</p></>:<p className="text-xs rg-muted">{career.ratedRounds>0?"Outdoor rating started.":career.totalRounds>0?"Outdoor records started. An eligible 18-hole card starts your rating.":"Your first activity is saved. Outdoor ratings are optional until you play."}</p>}
  </section>;
}
