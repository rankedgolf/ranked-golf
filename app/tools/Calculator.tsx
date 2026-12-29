'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { HandicapIndexTool, ClubDistanceTool, SimulatorRoomTool } from './ExpansionTools';
import { calculateHandicap, calculateDifferential, planScore, suggestedMix, scoreCategories, type Holes, type ScoreMix, type ToolSlug } from '@/lib/tools/catalog';

const inputClass = 'mt-2 block w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-semibold text-slate-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100';
const panelClass = 'rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7';
const actionClass = 'rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const zeroMix: ScoreMix = { eagles: 0, birdies: 0, pars: 0, doubles: 0, triples: 0, quadruples: 0 };
const numeric = (value: string) => value.trim() === '' ? NaN : Number(value);
const formatSigned = (value: number, decimals = 0) => `${value > 0 ? '+' : ''}${value.toFixed(decimals)}`;
const formatHandicap = (value: number) => value < 0 ? `+${Math.abs(value)}` : String(value);

function emit(event: string, slug: ToolSlug, holes: Holes) {
  try { track(event, { tool: slug, holes, ...(event === 'golf_tool_signup_clicked' ? { placement: 'result' } : {}) }); } catch { /* Analytics must never prevent a result. */ }
}

function HoleSelector({ holes, onChange }: { holes: Holes; onChange: (holes: Holes) => void }) {
  return <fieldset>
    <legend className="text-sm font-bold text-slate-800">Round length</legend>
    <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
      {([18, 9] as const).map(length => <button key={length} type="button" onClick={() => onChange(length)} aria-pressed={holes === length} className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${holes === length ? 'bg-emerald-900 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}>{length} holes</button>)}
    </div>
  </fieldset>;
}

function Field({ label, value, change, min, max, step = 1, placeholder, hint, optional }: { label: string; value: string; change: (value: string) => void; min?: number; max?: number; step?: number; placeholder?: string; hint?: string; optional?: boolean }) {
  return <label className="block min-w-0 text-sm font-semibold text-slate-800">
    {label}{optional && <span className="ml-1 font-normal text-slate-500">(optional)</span>}
    <input className={inputClass} type="number" inputMode="decimal" value={value} onChange={e => change(e.target.value)} min={min} max={max} step={step} placeholder={placeholder} required={!optional} />
    {hint && <span className="mt-1.5 block text-xs font-normal leading-relaxed text-slate-500">{hint}</span>}
  </label>;
}

function Help({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-xs leading-relaxed text-emerald-950">{children}</div>;
}
function ErrorNotice({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{children}</p>;
}
function Metric({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 break-words text-2xl font-bold tabular-nums text-slate-950">{children}</p>{hint && <p className="mt-1 text-xs leading-relaxed text-slate-500">{hint}</p>}</div>;
}
function ResultHero({ label, value, subtitle }: { label: string; value: ReactNode; subtitle: string }) {
  return <div className="rounded-2xl bg-emerald-950 p-6 text-white"><p className="text-sm font-medium text-emerald-200">{label}</p><p className="mt-2 text-5xl font-extrabold tabular-nums tracking-tight sm:text-6xl">{value}</p><p className="mt-3 text-sm leading-relaxed text-emerald-100">{subtitle}</p></div>;
}
function EmptyResult({ children }: { children: ReactNode }) {
  return <div className="flex min-h-44 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm leading-relaxed text-slate-600">{children}</div>;
}
function ResultCTA({ slug, holes }: { slug: ToolSlug; holes: Holes }) {
  return <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-4"><p className="font-bold text-emerald-950">Make your next round count.</p><p className="mt-1 text-sm leading-relaxed text-slate-600">Log your rounds, earn XP and track your progress with a free Ranked Golf account.</p><Link onClick={() => emit('golf_tool_signup_clicked', slug, holes)} href={`/signup?source=${slug}`} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-emerald-800 underline underline-offset-4">Start tracking my rounds →</Link></div>;
}
function CalculatorLayout({ title, form, result }: { title: string; form: ReactNode; result: ReactNode }) {
  return <section aria-label={title} className="grid items-start gap-5 lg:grid-cols-2">
    <div className={panelClass}>{form}</div>
    <div className={panelClass}><div aria-live="polite" aria-atomic="true" className="space-y-4">{result}</div></div>
  </section>;
}

function HandicapCalculator() {
  const slug = 'course-handicap-calculator';
  const [holes, setHoles] = useState<Holes>(18);
  const [values, setValues] = useState({ index: '', rating: '', slope: '', par: '', allowance: '100' });
  const [result, setResult] = useState<ReturnType<typeof calculateHandicap>>(null);
  const [error, setError] = useState('');
  function set(key: keyof typeof values, value: string) { setValues(old => ({ ...old, [key]: value })); setResult(null); setError(''); }
  function changeHoles(length: Holes) { if(length === holes) return; setHoles(length); setValues(old => ({ ...old, rating: '', slope: '', par: '' })); setResult(null); setError(''); }
  function loadExample() { setValues({ index: '12.0', rating: holes === 18 ? '72.0' : '34.7', slope: holes === 18 ? '130' : '118', par: holes === 18 ? '72' : '36', allowance: '95' }); setResult(null); setError(''); }
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = calculateHandicap(numeric(values.index), numeric(values.rating), numeric(values.slope), numeric(values.par), holes, numeric(values.allowance));
    setResult(data); setError(data ? '' : `Check your inputs. Use the actual ${holes}-hole rating, slope and par for the tees you play.`);
    if (data) emit('golf_tool_calculated', slug, holes);
  }
  return <CalculatorLayout title="Course handicap calculator" form={<form onSubmit={calculate} className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold tracking-tight">Your round details</h2><button type="button" onClick={loadExample} className="text-sm font-semibold text-emerald-800 underline underline-offset-4">Try an example</button></div>
    <HoleSelector holes={holes} onChange={changeHoles}/>
    <Field label="Handicap Index" value={values.index} change={v=>set('index',v)} min={-54} max={54} step={0.1} placeholder="e.g. 12.0" hint="Enter your regular 18-hole Handicap Index. For a plus handicap of +2.0, enter −2.0." />
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={`${holes}-hole Course Rating`} value={values.rating} change={v=>set('rating',v)} min={holes===9?20:45} max={holes===9?45:90} step={0.1} placeholder={holes===9?'e.g. 34.7':'e.g. 72.0'} />
      <Field label="Slope Rating" value={values.slope} change={v=>set('slope',v)} min={55} max={155} placeholder="e.g. 130" />
      <Field label={`${holes}-hole par`} value={values.par} change={v=>set('par',v)} min={holes*3} max={holes*5} placeholder={holes===9?'e.g. 36':'e.g. 72'} />
      <Field label="Handicap allowance (%)" value={values.allowance} change={v=>set('allowance',v)} min={0} max={100} step={1} hint="100% = full handicap. Use the allowance specified by your competition (e.g. 95%)." />
    </div>
    <Help><strong>Where to find the ratings:</strong> Look at the scorecard or the course’s rating information. Use the correct tee set and rating category, including the correct front or back nine for a nine-hole round.</Help>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    <button type="submit" className={`${actionClass} w-full`}>Calculate my handicap</button>
  </form>} result={<><h2 className="text-xl font-extrabold tracking-tight">Your handicap breakdown</h2>{result ? <>
    <ResultHero label={`${holes}-hole Course Handicap`} value={formatHandicap(result.course)} subtitle={result.course < 0 ? `You give back ${Math.abs(result.course)} stroke${result.course===-1?'':'s'} for handicap purposes.` : result.course === 0 ? 'You play to scratch from these tees.' : `You receive ${result.course} stroke${result.course===1?'':'s'} for handicap purposes.`}/>
    <div className="grid gap-3 sm:grid-cols-2"><Metric label="Playing Handicap" hint={`${values.allowance}% handicap allowance`}>{formatHandicap(result.playing)}</Metric><Metric label="Gross net-par target" hint="Par plus Course Handicap">{result.netParTarget}</Metric></div>
    <Metric label="Competition net-par target" hint="Par plus Playing Handicap, before any additional event adjustments">{result.competitionNetParTarget}</Metric>
    <details className="rounded-xl border border-slate-200 p-4 text-sm"><summary className="cursor-pointer font-semibold text-slate-800">See the calculation</summary><p className="mt-3 break-words font-mono text-xs leading-relaxed text-slate-600">{result.appliedIndex.toFixed(1)} × ({values.slope} ÷ 113) + ({values.rating} − {values.par}) = {result.unrounded.toFixed(3)}</p><p className="mt-2 leading-relaxed text-slate-600">{holes===9?'The Handicap Index is halved and rounded to one decimal before the other steps. ':''}The competition allowance is applied before rounding the Playing Handicap.</p></details>
    <ResultCTA slug={slug} holes={holes}/>
  </> : <EmptyResult>Enter your Handicap Index and actual tee information to see your strokes, playing allowance and target score here.</EmptyResult>}<p className="text-xs leading-relaxed text-slate-500">Independent calculator. No official handicap is issued or changed. Check competition rules for any additional adjustments.</p></>}/>;
}

function DifferentialCalculator() {
  const slug = 'score-differential-calculator';
  const [holes, setHoles] = useState<Holes>(18);
  const [values, setValues] = useState({score:'',rating:'',slope:'',pcc:'0',index:''});
  const [result, setResult] = useState<ReturnType<typeof calculateDifferential>>(null);
  const [error, setError] = useState('');
  function set(key:keyof typeof values, value:string) { setValues(old => ({...old,[key]:value})); setResult(null); setError(''); }
  function changeHoles(length:Holes) { if(length===holes)return; setHoles(length); setValues(old => ({...old,score:'',rating:'',slope:'',pcc:'0'})); setResult(null); setError(''); }
  function loadExample() { setValues({score:holes===18?'85':'42',rating:holes===18?'72.0':'34.7',slope:holes===18?'130':'118',pcc:'0',index:'12.0'}); setResult(null); setError(''); }
  function calculate(event:FormEvent<HTMLFormElement>) { event.preventDefault(); const data=calculateDifferential(numeric(values.score),numeric(values.rating),numeric(values.slope),numeric(values.pcc),holes);setResult(data);setError(data?'':`Check your score and use the actual ${holes}-hole tee ratings.`);if(data)emit('golf_tool_calculated',slug,holes); }
  const index=numeric(values.index);
  const compare=result && holes===18 && Number.isFinite(index) ? Math.round((result.differential-index)*10)/10 : null;
  return <CalculatorLayout title="Score differential calculator" form={<form onSubmit={calculate} className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold tracking-tight">Your round details</h2><button type="button" onClick={loadExample} className="text-sm font-semibold text-emerald-800 underline underline-offset-4">Try an example</button></div>
    <HoleSelector holes={holes} onChange={changeHoles}/>
    <Field label="Adjusted gross score" value={values.score} change={v=>set('score',v)} min={holes} max={holes*20} placeholder={holes===18?'e.g. 85':'e.g. 42'} hint="Use your actual score after any maximum-hole-score adjustments required for handicap posting." />
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={`${holes}-hole Course Rating`} value={values.rating} change={v=>set('rating',v)} min={holes===9?20:45} max={holes===9?45:90} step={.1} placeholder={holes===9?'e.g. 34.7':'e.g. 72.0'} />
      <Field label="Slope Rating" value={values.slope} change={v=>set('slope',v)} min={55} max={155} placeholder="e.g. 130" />
      <label className="text-sm font-semibold text-slate-800">Published PCC<select className={inputClass} value={values.pcc} onChange={e=>set('pcc',e.target.value)}>{[-1,0,1,2,3].map(n=><option key={n} value={n}>{formatSigned(n)}{n===0?' · No adjustment':''}</option>)}</select><span className="mt-1.5 block text-xs font-normal text-slate-500">Playing Conditions Calculation. Leave at 0 if unknown; result is preliminary.</span></label>
      {holes===18 && <Field label="Your Handicap Index" value={values.index} change={v=>set('index',v)} min={-54} max={54} step={.1} placeholder="e.g. 12.0" optional hint="For comparison with your current index. Enter a negative value for a plus index."/>}
    </div>
    <Help>{holes===9?<><strong>Important:</strong> Use the specific nine-hole rating and slope, not the full 18-hole values. This calculates the played-nine component only.</>:<><strong>Adjusted vs. actual score:</strong> If you have an established index, handicap posting generally limits each hole to net double bogey. If you’re establishing an index, the limit is par + 5. Use the adjusted total from your scorecard or posting service.</>}</Help>
    {error && <ErrorNotice>{error}</ErrorNotice>}<button type="submit" className={`${actionClass} w-full`}>Calculate my differential</button>
  </form>} result={<><h2 className="text-xl font-extrabold tracking-tight">Your performance breakdown</h2>{result ? <>
    <ResultHero label={holes===9?'Played-nine differential (component)':'Estimated Score Differential'} value={result.differential.toFixed(1)} subtitle={holes===9?'A partial result for the holes played, not a finalized 18-hole WHS differential.':result.differential<0?'A negative differential indicates a strong round relative to the rated tees.':'Lower is better. It adjusts the score for the difficulty of the tees played.'}/>
    <div className="grid gap-3 sm:grid-cols-2"><Metric label="Score vs. Course Rating" hint="Before slope or PCC">{formatSigned(result.ratingGap,1)}</Metric><Metric label="PCC applied" hint={holes===9?'Half of the published adjustment':'Published playing conditions'}>{formatSigned(result.appliedPcc,1)}</Metric></div>
    {compare!==null && <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700"><p className="font-bold text-slate-950">Compared with your index</p><p className="mt-1">{compare===0?'This differential matches your Handicap Index.':`${Math.abs(compare).toFixed(1)} ${compare<0?'lower':'higher'} than your current index of ${index.toFixed(1)}.`} One round does not automatically change your Handicap Index.</p></div>}
    {holes===9 && <Help>The full unrounded played-nine value is {result.raw.toFixed(4)}. An authorized handicap system adds a player-specific expected-nine differential, then rounds the combined result. Do not double this number.</Help>}
    <details className="rounded-xl border border-slate-200 p-4 text-sm"><summary className="cursor-pointer font-semibold text-slate-800">See the calculation</summary><p className="mt-3 break-words font-mono text-xs leading-relaxed text-slate-600">({values.score} − {values.rating} − {result.appliedPcc}) × 113 ÷ {values.slope} = {result.raw.toFixed(4)}</p></details>
    <ResultCTA slug={slug} holes={holes}/>
  </> : <EmptyResult>Enter your adjusted gross score and actual tee ratings to see how the round compares with the course difficulty.</EmptyResult>}<p className="text-xs leading-relaxed text-slate-500">Independent estimate only; does not post a score or issue an official Handicap Index.</p></>}/>;
}

function ScorePlanner() {
  const slug='break-90-score-planner';
  const [holes,setHoles]=useState<Holes>(18);
  const [par,setPar]=useState('72');
  const [target,setTarget]=useState('90');
  const [mix,setMix]=useState<ScoreMix>({...zeroMix,pars:5,doubles:4});
  const [error,setError]=useState('');
  const [hasCalculated,setHasCalculated]=useState(false);
  const plan=planScore(holes,numeric(par),numeric(target),mix);
  const allocated=Object.values(mix).reduce((sum,count)=>sum+count,0);
  function updatePlan(length:Holes, newPar:string, goal:string) {
    setHoles(length);setPar(newPar);setTarget(goal);setError('');setHasCalculated(false);
    setMix(suggestedMix(length,numeric(newPar),numeric(goal))??{...zeroMix});
  }
  function changeCount(key: keyof ScoreMix,value:string) { setMix(old=>({...old,[key]:value===''?0:Number(value)}));setError('');setHasCalculated(false); }
  function suggest() { const next=suggestedMix(holes,numeric(par),numeric(target)); if(next) {setMix(next);setError('');setHasCalculated(false);}else setError('Enter a valid course par and achievable scoring target first.'); }
  function calculate(event:FormEvent<HTMLFormElement>) {event.preventDefault(); if(!plan){setError('Check the scoring mix and goal. Your allocated holes cannot exceed the round length.');return;}setHasCalculated(true);emit('golf_tool_calculated',slug,holes);}
  const goals=holes===18?[100,90,80,70]:[50,45,40,35];
  return <CalculatorLayout title="Golf score planner" form={<form onSubmit={calculate} className="space-y-5">
    <h2 className="text-xl font-extrabold tracking-tight">Build your scoring plan</h2>
    <HoleSelector holes={holes} onChange={h=>{if(h!==holes)updatePlan(h,String(h*4),String(h===18?90:45));}}/>
    <div><p className="text-sm font-bold text-slate-800">Choose a scoring milestone</p><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{goals.map(goal=><button type="button" key={goal} onClick={()=>updatePlan(holes,par,String(goal))} aria-pressed={target===String(goal)} className={`rounded-lg border px-2 py-2.5 text-sm font-bold ${target===String(goal)?'border-emerald-800 bg-emerald-800 text-white':'border-slate-200 text-slate-700 hover:border-emerald-700'}`}>Break {goal}</button>)}</div></div>
    <div className="grid grid-cols-2 gap-3"><Field label="Course par" value={par} change={v=>{setPar(v);setHasCalculated(false);}} min={holes*3} max={holes*5}/><Field label="Score to break" value={target} change={v=>{setTarget(v);setHasCalculated(false);}} min={holes+1} max={holes*12}/></div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4"><h3 className="font-bold text-slate-900">Plan your hole outcomes</h3><button type="button" onClick={suggest} className="text-sm font-bold text-emerald-800 underline underline-offset-4">Suggest a plan</button></div>
    <p className="text-xs text-slate-500">Unallocated holes become bogeys. Edit the mix to fit your game; the score updates as you go.</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{scoreCategories.filter(c=>c.key!=='bogeys').map(category=><Field key={category.key} label={category.label} value={String(mix[category.key as keyof ScoreMix])} change={v=>changeCount(category.key as keyof ScoreMix,v)} min={0} max={holes}/>)}</div>
    <div className={`rounded-xl p-3 text-sm font-bold ${allocated>holes?'bg-red-50 text-red-800':'bg-slate-100 text-slate-700'}`}>{allocated>holes?`${allocated-holes} too many holes allocated`: `${holes-allocated} remaining hole${holes-allocated===1?'':'s'} assigned as bogeys`}</div>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    <button type="submit" disabled={!plan} className={`${actionClass} w-full disabled:cursor-not-allowed disabled:opacity-50`}>Review my scoring plan</button>
  </form>} result={<><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold tracking-tight">Your scoring plan</h2>{hasCalculated && <span className="text-xs font-semibold text-emerald-800">Plan reviewed</span>}</div>{plan ? <>
    <ResultHero label={`Projected ${holes}-hole score`} value={plan.score} subtitle={plan.strokesToSave>0?`Save ${plan.strokesToSave} more stroke${plan.strokesToSave===1?'':'s'} to break ${target}.`:`On target to break ${target}${plan.cushion>0?` with ${plan.cushion} stroke${plan.cushion===1?'':'s'} to spare`:''}.`}/>
    <div className="grid gap-3 sm:grid-cols-2"><Metric label="Maximum target score">{plan.maxScore}</Metric><Metric label="Projected relative to par">{formatSigned(plan.relativeToPar)}</Metric><Metric label="Target stroke budget" hint="Relative to par">{formatSigned(plan.budget)}</Metric><Metric label="Target average per hole" hint="For reference only">{(plan.maxScore/holes).toFixed(2)}</Metric></div>
    <div className="rounded-xl border border-slate-200 p-4"><h3 className="text-sm font-bold text-slate-800">Hole distribution</h3><div className="mt-3 flex h-4 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">{scoreCategories.map(c=>plan.distribution[c.key]>0&&<div key={c.key} className={c.color} style={{width:`${plan.distribution[c.key]/holes*100}%`}}/>)}</div><div className="mt-3 grid grid-cols-2 gap-2 text-xs">{scoreCategories.filter(c=>plan.distribution[c.key]>0).map(c=><div key={c.key} className="flex items-center gap-2"><span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-sm ${c.color}`}/><span className="text-slate-600">{c.label}</span><strong className="ml-auto tabular-nums text-slate-900">{plan.distribution[c.key]}</strong></div>)}</div></div>
    <Help>{plan.strokesToSave>0?`Every bogey turned into a par, or double turned into a bogey, saves one stroke. Look for ${plan.strokesToSave} realistic improvement${plan.strokesToSave===1?'':'s'} across the round.`:'This mix is within your target. Use the budget to avoid chasing risky shots after one bad hole.'}</Help>
    {hasCalculated && <ResultCTA slug={slug} holes={holes}/>}
  </> : <EmptyResult>Choose a valid goal, par and scoring mix. No more than {holes} holes can be assigned, and all values must be whole numbers.</EmptyResult>}<p className="text-xs leading-relaxed text-slate-500">A scoring model, not a prediction. The planner supports eagles through quadruple bogeys; other outcomes are not modeled.</p></>}/>;
}

export default function Calculator({ slug }: { slug: ToolSlug }) {
  if (slug==='course-handicap-calculator') return <HandicapCalculator/>;
  if (slug==='score-differential-calculator') return <DifferentialCalculator/>;
  if (slug==='handicap-index-calculator') return <HandicapIndexTool/>;
  if (slug==='golf-club-distance-calculator') return <ClubDistanceTool/>;
  if (slug==='golf-simulator-room-planner') return <SimulatorRoomTool/>;
  return <ScorePlanner/>;
}
