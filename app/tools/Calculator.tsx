'use client';
import { useState } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { courseHandicap, scoreDifferential, type ToolSlug } from '@/lib/tools/catalog';
export default function Calculator({ slug }: { slug: ToolSlug }) {
 const [values,setValues]=useState<Record<string,string>>({index:'12',rating:'72',slope:'130',par:'72',score:'85',pcc:'0',target:'90',pars:'1',doubles:'0'});
 const [result,setResult]=useState<string|null>(null);
 const [error,setError]=useState(false);
 const fields: [string,string,number,number,number][] = slug==='course-handicap-calculator' ? [['index','Handicap Index (use a negative value for a plus index)',-10,54,.1],['rating','18-hole Course Rating',40,90,.1],['slope','Slope Rating',55,155,1],['par','Course par',54,80,1]] : slug==='score-differential-calculator' ? [['score','Adjusted gross score (18 holes)',18,360,1],['rating','18-hole Course Rating',40,90,.1],['slope','Slope Rating',55,155,1],['pcc','Published PCC adjustment (0 if none)',-1,3,1]] : [['target','Score to break',60,150,1],['par','Course par',54,80,1],['pars','Planned pars',0,18,1],['doubles','Planned double bogeys',0,18,1]];
 function calculate(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault(); const n=(key:string)=>values[key]?.trim() ? Number(values[key]) : NaN;
  let text: string|null=null;
  if(slug==='course-handicap-calculator') {const h=courseHandicap(n('index'),n('rating'),n('slope'),n('par'));if(h!==null)text=`${h<0?`+${Math.abs(h)}`:h} Course Handicap · target score ${n('par')+h}`;}
  else if(slug==='score-differential-calculator') {const d=scoreDifferential(n('score'),n('rating'),n('slope'),n('pcc'));if(d!==null)text=`${d.toFixed(1)} estimated Score Differential`;}
  else if(fields.every(([key,,min,max])=>Number.isInteger(n(key))&&n(key)>=min&&n(key)<=max)&&n('pars')+n('doubles')<=18) {
   const bogeys=18-n('pars')-n('doubles'), score=n('par')+bogeys+2*n('doubles');
   text=`${n('target')-1} or better is your target. ${n('pars')} pars, ${bogeys} bogeys and ${n('doubles')} doubles total ${score}: ${score<n('target')?'inside your scoring budget':`${score-n('target')+1} stroke(s) to save to reach your target`}.`;
  }
  setError(text===null);setResult(text);if(text)track('golf_tool_calculated',{tool:slug});
 }
 return <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xl sm:p-8" aria-label="Calculator">
 <form onSubmit={calculate} className="grid gap-5 sm:grid-cols-2">
 {fields.map(([key,label,min,max,step])=><label key={key} className="text-sm font-semibold text-slate-700">{label}<input required type="number" min={min} max={max} step={step} value={values[key]} onChange={e=>{setValues({...values,[key]:e.target.value});setResult(null);setError(false);}} className="mt-2 block w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-lg text-slate-950" /></label>)}
 <button className="rounded-xl bg-emerald-800 px-6 py-4 font-semibold text-white hover:bg-emerald-900 sm:col-span-2">Calculate my result</button>
 </form>
 {error&&<p role="alert" className="mt-4 text-red-700">{slug==='break-90-score-planner'?'Check your inputs. Planned pars and doubles cannot total more than 18 holes.':'Check your inputs and use the 18-hole rating and slope for the exact tees you play.'}</p>}
 {result&&<div aria-live="polite" className="mt-6 rounded-2xl bg-emerald-50 p-5"><p className="text-xl font-bold text-emerald-950">{result}</p><p className="mt-3 text-slate-700">Put the next round in perspective. Create an account to log rounds and follow your Ranked Golf progress.</p><Link onClick={()=>track('golf_tool_signup_clicked',{tool:slug,placement:'result'})} href={`/signup?source=${slug}`} className="mt-4 inline-block rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white">Start tracking my rounds →</Link><p className="mt-2 text-xs text-slate-600">Your calculator inputs are not saved to your account.</p></div>}
 <p className="mt-4 text-xs text-slate-500">Free to use. No signup required for a calculation. Estimates do not create an official Handicap Index or post a score.</p>
 </section>;
}
