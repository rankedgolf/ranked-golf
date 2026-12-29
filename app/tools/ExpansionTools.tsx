'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { calculateDifferential, estimateHandicapIndex, calculateClubGaps } from '@/lib/tools/catalog';
import { planSimulatorRoom, simulatorDevices, type SimulatorDeviceId } from '@/lib/tools/simulator';

const fieldClass='mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-semibold text-slate-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100';
const action='rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50';
const link='text-sm font-semibold text-emerald-800 underline underline-offset-4';
const panel='min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7';
const fmt=(v:number, places=1)=>v.toLocaleString('en-US',{minimumFractionDigits:places,maximumFractionDigits:places});
const currency=(v:number)=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const parseNumber=(s:string)=>s.trim()===''?NaN:Number(s);
function parseList(s:string) { const parts=s.trim().split(/[\s,;]+/).filter(Boolean); return parts.map(p=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(p)?Number(p):NaN); }
function emit(event:string,tool:string) { try { track(event,{tool}); } catch { /* optional analytics */ } }
function NumberField({label,value,onChange,min=0,max,step='any',placeholder}:{label:string;value:string;onChange:(v:string)=>void;min?:number;max?:number;step?:number|'any';placeholder?:string}) {
  return <label className="block min-w-0 text-sm font-semibold text-slate-800">{label}<input type="number" inputMode="decimal" required min={min} max={max} step={step} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className={fieldClass}/></label>;
}
function Layout({form,result,title}:{form:ReactNode;result:ReactNode;title:string}){return <section aria-label={title} className="grid items-start gap-5 lg:grid-cols-2"><div className={panel}>{form}</div><div className={panel}><div aria-live="polite" className="space-y-4">{result}</div></div></section>;}
function Result({label,value,detail}:{label:string;value:ReactNode;detail:string}){return <div className="rounded-2xl bg-emerald-950 p-5 text-white"><p className="text-sm font-semibold text-emerald-200">{label}</p><p className="mt-2 break-words text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{value}</p><p className="mt-3 text-sm leading-relaxed text-emerald-100">{detail}</p></div>;}
function Notice({children,error=false}:{children:ReactNode;error?:boolean}){return <div role={error?'alert':undefined} className={`rounded-xl border p-4 text-sm leading-relaxed ${error?'border-red-200 bg-red-50 text-red-800':'border-emerald-100 bg-emerald-50 text-emerald-950'}`}>{children}</div>;}
function Empty({children}:{children:ReactNode}){return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-7 text-center text-sm text-slate-600">{children}</div>;}
function Signup({tool}:{tool:string}){return <div className="print:hidden rounded-xl border border-emerald-100 bg-emerald-50 p-4"><h3 className="font-bold text-emerald-950">Make your progress count.</h3><p className="mt-1 text-sm text-slate-600">Log real rounds, earn XP and follow your progress with a free Ranked Golf account.</p><Link onClick={()=>emit('golf_tool_signup_clicked',tool)} href={`/signup?source=${tool}`} className={`mt-3 inline-block ${link}`}>Start tracking my golf →</Link></div>;}
function Modes<T extends string>({selected,options,change}:{selected:T;options:{value:T;label:string}[];change:(v:T)=>void}){return <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{options.map(o=><button type="button" key={o.value} onClick={()=>change(o.value)} aria-pressed={o.value===selected} className={`rounded-lg px-2 py-2.5 text-sm font-bold ${o.value===selected?'bg-emerald-900 text-white shadow-sm':'text-slate-600 hover:bg-white'}`}>{o.label}</button>)}</div>;}

type RoundFields={score:string;rating:string;slope:string;pcc:string};
const blankRound=():RoundFields=>({score:'',rating:'',slope:'',pcc:'0'});
const sampleRounds=[{score:'85',rating:'72.0',slope:'130',pcc:'0'},{score:'88',rating:'71.2',slope:'125',pcc:'0'},{score:'92',rating:'72.0',slope:'136',pcc:'0'},{score:'83',rating:'70.5',slope:'127',pcc:'0'},{score:'90',rating:'73.0',slope:'132',pcc:'0'}];
export function HandicapIndexTool(){
 const slug='handicap-index-calculator';
 const [mode,setMode]=useState<'differentials'|'rounds'>('differentials');
 const [list,setList]=useState('');
 const [rounds,setRounds]=useState<RoundFields[]>([blankRound(),blankRound(),blankRound()]);
 const [result,setResult]=useState<{estimate:NonNullable<ReturnType<typeof estimateHandicapIndex>>;values:number[];preliminary:boolean}|null>(null);
 const [error,setError]=useState('');
 function clear(){setResult(null);setError('');}
 function updateRound(i:number,key:keyof RoundFields,value:string){setRounds(old=>old.map((r,j)=>i===j?{...r,[key]:value}:r));clear();}
 function example(){if(mode==='differentials')setList('12.0, 15.2, 16.4, 18.1, 21.0');else setRounds(sampleRounds.map(r=>({...r})));clear();}
 function calculate(e:FormEvent){e.preventDefault();let values:number[];
   if(mode==='differentials') values=parseList(list);
   else {const data=rounds.map(r=>calculateDifferential(parseNumber(r.score),parseNumber(r.rating),parseNumber(r.slope),parseNumber(r.pcc),18));
     if(data.some(d=>d===null)){setError('Complete every round with an adjusted gross score, 18-hole course rating, valid slope and PCC.');setResult(null);return;}
     values=data.map(d=>d!.differential);}
   const estimate=estimateHandicapIndex(values);
   if(!estimate){setError('Enter 3–20 finalized differentials to one decimal place, or complete 3–20 valid 18-hole rounds. Use negative numbers for better-than-scratch differentials.');setResult(null);return;}
   setError('');setResult({estimate,values,preliminary:mode==='rounds'});emit('golf_tool_calculated',slug);
 }
 return <Layout title="Golf Handicap Index estimator" form={<form onSubmit={calculate} className="space-y-5">
   <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">Your scoring record</h2><button type="button" className={link} onClick={example}>Try an example</button></div>
   <Modes selected={mode} options={[{value:'differentials',label:'Score Differentials'},{value:'rounds',label:'18-hole rounds'}]} change={v=>{setMode(v);clear();}}/>
   {mode==='differentials'?<label className="block text-sm font-semibold">Most recent finalized differentials<textarea value={list} onChange={e=>{setList(e.target.value);clear();}} placeholder="12.0, 15.2, 16.4" rows={5} className={fieldClass}/><span className="mt-2 block text-xs font-normal text-slate-500">Enter 3–20 values separated by commas, spaces or new lines. Use finalized 18-hole-equivalent differentials (including finalized nine-hole postings); not partial nine-hole values.</span><span className="mt-2 block text-xs font-semibold text-emerald-800">{parseList(list).length} entries</span></label>:<div className="space-y-3">
     <p className="text-sm text-slate-600">Use your latest 18-hole adjusted gross scores. Enter actual tee ratings and the published PCC (0 if unknown).</p>
     {rounds.map((row,i)=><fieldset key={i} className="space-y-2 rounded-xl border border-slate-200 p-3"><legend className="px-1 text-sm font-bold">Round {i+1}</legend><div className="grid grid-cols-2 gap-2">
       <NumberField label="Adjusted score" value={row.score} min={18} max={360} step={1} onChange={v=>updateRound(i,'score',v)} placeholder="85"/>
       <NumberField label="Course rating" value={row.rating} min={45} max={90} step={0.1} onChange={v=>updateRound(i,'rating',v)} placeholder="72.0"/>
       <NumberField label="Slope" value={row.slope} min={55} max={155} step={1} onChange={v=>updateRound(i,'slope',v)} placeholder="130"/>
       <label className="text-sm font-semibold">PCC<select className={fieldClass} value={row.pcc} onChange={e=>updateRound(i,'pcc',e.target.value)}>{[-1,0,1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
     </div>{rounds.length>3&&<button type="button" className={link} onClick={()=>{setRounds(old=>old.filter((_,j)=>j!==i));clear();}}>Remove round {i+1}</button>}</fieldset>)}
     <button type="button" disabled={rounds.length>=20} onClick={()=>{setRounds(old=>[...old,blankRound()]);clear();}} className="w-full rounded-xl border border-emerald-300 px-4 py-2.5 font-bold text-emerald-800 disabled:opacity-40">+ Add round ({rounds.length}/20)</button>
   </div>}
   <Notice>Use the most recent records, not just your best scores. Nine-hole scores require the authorized expected-score calculation, so this tool cannot convert a raw nine-hole score into a finalized differential.</Notice>
   {error&&<Notice error>{error}</Notice>}<button type="submit" className={`${action} w-full`}>Calculate my golf handicap</button>
 </form>} result={<><h2 className="text-xl font-extrabold">Your Handicap Index estimate</h2>{result?<><Result label={result.preliminary?'Preliminary Index estimate':'Baseline Index estimate'} value={result.estimate.index<0?`+${Math.abs(result.estimate.index).toFixed(1)}`:result.estimate.index.toFixed(1)} detail={`${result.estimate.count} of ${result.estimate.total} differentials count toward this estimate.`}/>
   <div className="grid grid-cols-2 gap-3">{[['Counting average',fmt(result.estimate.average)],['Small-record adjustment',fmt(result.estimate.adjustment)]].map(([l,v])=><div key={l} className="rounded-xl border border-slate-200 p-3"><p className="text-xs text-slate-500">{l}</p><strong className="mt-1 block text-2xl">{v}</strong></div>)}</div>
   {result.estimate.capped&&<Notice>The baseline exceeds 54.0, so the estimate is limited to the maximum Handicap Index.</Notice>}
   <h3 className="font-bold">Which rounds count?</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{result.values.map((v,i)=>{const count=result.estimate.counting.some(c=>c.index===i);return <div key={i} className={`rounded-lg border p-2.5 ${count?'border-emerald-300 bg-emerald-50':'border-slate-200 bg-slate-50'}`}><div className="text-xs text-slate-600">Round {i+1}</div><strong className="text-lg tabular-nums">{fmt(v)}</strong><p className="text-xs font-semibold">{count?'✓ Counts':'Not counted'}</p></div>;})}</div>
   <Link className={link} href="/tools/course-handicap-calculator">Calculate your Course Handicap for specific tees →</Link><Signup tool={slug}/>
 </>:<Empty>Enter at least three recent records or try our worked example. Your estimate and counting rounds will appear here.</Empty>}<p className="text-xs leading-relaxed text-slate-500">Independent baseline, not an official Handicap Index. Excludes caps, exceptional-score reductions, committee adjustments and official nine-hole expected scores. A negative numeric estimate is displayed as a plus Handicap Index.</p></>}/>;
}

const clubs=['Driver','3 wood','5 wood','7 wood','2 hybrid','3 hybrid','4 hybrid','5 hybrid','2 iron','3 iron','4 iron','5 iron','6 iron','7 iron','8 iron','9 iron','PW','GW','SW','LW'];
const demo=[{club:'Driver',shots:'205, 215, 220, 225, 230'},{club:'5 iron',shots:'165, 173, 175, 177, 184'},{club:'6 iron',shots:'160, 165, 168, 172, 180'},{club:'7 iron',shots:'145, 150, 155, 155, 160'},{club:'8 iron',shots:'132, 140, 143, 145, 152'},{club:'PW',shots:'102, 110, 114, 116, 122'}];
type ClubInput={club:string;shots:string};
export function ClubDistanceTool(){
 const slug='golf-club-distance-calculator';
 const [unit,setUnit]=useState<'yd'|'m'>('yd');
 const [rows,setRows]=useState<ClubInput[]>([{club:'7 iron',shots:''},{club:'8 iron',shots:''}]);
 const [result,setResult]=useState<ReturnType<typeof calculateClubGaps>>(null);const [error,setError]=useState('');
 const reset=()=>{setResult(null);setError('');};
 function update(i:number,key:keyof ClubInput,val:string){setRows(old=>old.map((r,j)=>j===i?{...r,[key]:val}:r));reset();}
 function changeUnit(next:'yd'|'m'){if(next===unit)return;const factor=next==='m'?0.9144:1/0.9144;setRows(old=>old.map(r=>({...r,shots:r.shots.trim()?parseList(r.shots).map(n=>Number.isFinite(n)?String(Math.round(n*factor*10)/10):'invalid').join(', '):''})));setUnit(next);reset();}
 function load(){setRows(demo.map(r=>({...r,shots:unit==='yd'?r.shots:parseList(r.shots).map(n=>(n*.9144).toFixed(1)).join(', ')})));reset();}
 function calculate(e:FormEvent){e.preventDefault();const data=calculateClubGaps(rows.map(r=>({club:r.club,shots:parseList(r.shots)})));setResult(data);setError(data?'':'Use 1–50 positive carry distances for each unique club. Remove any unused club rows.');if(data)emit('golf_tool_calculated',slug);}
 function exportCsv(){if(!result)return;const escape=(v:string)=>'"'+v.replaceAll('"','""')+'"';const csv=[`Club,Typical carry (${unit}),Average,Min,Max,Shots`,...result.clubs.map(c=>[escape(c.club),c.median.toFixed(1),c.average.toFixed(1),c.min.toFixed(1),c.max.toFixed(1),c.count].join(','))].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='ranked-golf-club-distances.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 return <Layout title="Golf club distances and gapping" form={<form onSubmit={calculate} className="space-y-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-extrabold">Build your distance chart</h2><button type="button" className={link} onClick={load}>Load illustrative example</button></div>
 <Modes selected={unit} options={[{value:'yd',label:'Yards'},{value:'m',label:'Metres'}]} change={changeUnit}/>
 <p className="text-sm text-slate-600">Enter a known carry distance or a list of measured carries. Use comparable shots rather than only your longest shots. At least three shots per club is recommended.</p>
 {rows.map((r,i)=><div key={i} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center gap-2"><label className="min-w-0 flex-1 text-sm font-semibold">Club {i+1}<select value={r.club} onChange={e=>update(i,'club',e.target.value)} className={fieldClass}>{clubs.map(c=><option key={c} value={c} disabled={rows.some((o,j)=>j!==i&&o.club===c)}>{c}</option>)}</select></label>{rows.length>1&&<button type="button" className="mt-5 shrink-0 p-2 text-sm text-slate-600 underline" onClick={()=>{setRows(old=>old.filter((_,j)=>j!==i));reset();}} aria-label={`Remove ${r.club}`}>Remove</button>}</div>
 <label className="mt-3 block text-sm font-semibold">Carry distances ({unit})<input className={fieldClass} value={r.shots} onChange={e=>update(i,'shots',e.target.value)} placeholder="145, 150, 155" required/></label></div>)}
 <button type="button" className="w-full rounded-xl border border-emerald-300 px-4 py-2.5 font-bold text-emerald-800 disabled:opacity-40" disabled={rows.length>=14} onClick={()=>{const club=clubs.find(c=>!rows.some(r=>r.club===c));if(club)setRows(old=>[...old,{club,shots:''}]);reset();}}>+ Add club ({rows.length}/14)</button>
 {error&&<Notice error>{error}</Notice>}<button type="submit" className={`${action} w-full`}>Build my distance chart</button></form>} result={<><h2 className="text-xl font-extrabold">Your personal golf club distances</h2>{result?<><Result label="Clubs measured" value={result.clubs.length} detail={`${result.shots} entered measurement${result.shots===1?'':'s'} · distances shown in ${unit}`}/>
 <div id="rg-print-chart" className="space-y-4"><h3 className="font-bold">Ranked Golf · Carry distance chart ({unit})</h3>{result.clubs.map(c=><div key={c.club}><div className="flex justify-between gap-2 text-sm"><strong>{c.club}</strong><strong className="tabular-nums">{fmt(c.median)} {unit}</strong></div><div className="mt-1 h-3 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-700" style={{width:`${c.median/result.clubs[0].median*100}%`}}/></div><p className="mt-1 text-xs text-slate-600">Avg {fmt(c.average)} · {c.count>1?`range ${fmt(c.min)}–${fmt(c.max)}`:'single known carry'} · {c.count} shot{c.count===1?'':'s'}</p></div>)}
 {result.gaps.length>0&&<div><h3 className="font-bold">Gaps between clubs</h3><div className="mt-2 divide-y rounded-xl border border-slate-200">{result.gaps.map(g=><div key={g.longer} className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>{g.longer} → {g.shorter}</span><strong>{fmt(g.gap)} {unit} {g.overlap&&<span className="text-amber-800">· overlap</span>}</strong></div>)}</div></div>}</div>
 <div className="flex flex-wrap gap-2 print:hidden"><button type="button" onClick={exportCsv} className={action}>Download CSV</button><button type="button" onClick={()=>window.print()} className="rounded-xl border px-4 py-3 text-sm font-bold">Print chart</button></div>
 <Notice>Gaps are sorted by your measured median carries, not assumed club order. Ranges can overlap; a single measurement does not establish repeatability.</Notice><Signup tool={slug}/></>:<Empty>Build your personal club distance chart or load a clearly labeled example to see the comparison.</Empty>}<p className="text-xs text-slate-500">A descriptive chart, not a promise of how far a club will fly. Weather, turf, strike and elevation affect actual carry.</p></>}/>;
}

const costs=['Launch monitor','Screen / enclosure','Mat & turf','Projector / display','Computer / software','Other equipment'];
const dimensions=[['width','Clear room width'],['depth','Clear room depth'],['height','Clear ceiling height'],['screenWidth','Screen / enclosure width'],['screenHeight','Screen / enclosure height'],['setback','Screen-to-wall setback'],['ballGap','Ball-to-screen / net'],['deviceGap','Monitor behind ball'],['matThickness','Mat thickness']] as const;
type DimensionKey=typeof dimensions[number][0];
const initial={width:'14',depth:'18',height:'10',screenWidth:'12',screenHeight:'8',setback:'1.5',ballGap:'8',deviceGap:'7.5',matThickness:'0.15'};
export function SimulatorRoomTool(){
 const slug='golf-simulator-room-planner';const [unit,setUnit]=useState<'ft'|'m'>('ft');const [device,setDevice]=useState<SimulatorDeviceId>('rapsodo-mlm2pro');const [values,setValues]=useState(initial);const [budget,setBudget]=useState('5000');const [items,setItems]=useState(['','','','','','']);const [result,setResult]=useState<ReturnType<typeof planSimulatorRoom>>(null);const [error,setError]=useState('');
 const current=simulatorDevices.find(d=>d.id===device)!;
 function reset(){setResult(null);setError('');}
 function change(key:DimensionKey,value:string){setValues(s=>({...s,[key]:value}));reset();}
 function changeUnit(next:'ft'|'m'){if(next===unit)return;const factor=next==='m'?0.3048:1/0.3048;setValues(old=>Object.fromEntries(Object.entries(old).map(([k,v])=>[k,v===''?'':String(Math.round(Number(v)*factor*1000)/1000)])) as typeof initial);setUnit(next);reset();}
 function example(){setValues(Object.fromEntries(Object.entries(initial).map(([k,v])=>[k,unit==='ft'?v:String(Math.round(Number(v)*.3048*1000)/1000)])) as typeof initial);setDevice('rapsodo-mlm2pro');setBudget('5000');setItems(['1000','1500','500','600','600','300']);reset();}
 function calculate(e:FormEvent){e.preventDefault();const f=unit==='m'?1/0.3048:1;const input=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,parseNumber(v)*f])) as Record<DimensionKey,number>;const data=planSimulatorRoom({...input,budget:parseNumber(budget),costs:items.map(v=>v.trim()===''?0:parseNumber(v))},device);setResult(data);setError(data?'':'Check that room and screen dimensions are positive, clearances and costs are nonnegative, and all dimensions are entered.');if(data)emit('golf_tool_calculated',slug);}
 const length=(n:number)=>`${fmt(unit==='m'?n*.3048:n,2)} ${unit}`;
 return <Layout title="Home golf simulator room planner" form={<form onSubmit={calculate} className="space-y-5"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-extrabold">Plan your space</h2><button type="button" className={link} onClick={example}>Try example room</button></div>
 <Modes selected={unit} options={[{value:'ft',label:'Feet'},{value:'m',label:'Metres'}]} change={changeUnit}/>
 <label className="block text-sm font-semibold">Launch monitor<select className={fieldClass} value={device} onChange={e=>{setDevice(e.target.value as SimulatorDeviceId);reset();}}>{simulatorDevices.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 <Notice>{current.basis} {current.source&&<a target="_blank" rel="noreferrer" href={current.source} className={link}>Manufacturer guidance ↗</a>}</Notice>
 <div className="grid grid-cols-2 gap-3">{dimensions.map(([key,label])=><NumberField key={key} label={`${label} (${unit})`} value={values[key]} onChange={v=>change(key,v)} min={['setback','deviceGap','matThickness'].includes(key)?0:.01}/>)}</div>
 <p className="text-xs text-slate-600">Use decimal feet or metres. Include enclosure frame, ceiling obstructions and screen movement in your measurements. For side-mounted devices, enter 0 rear device spacing.</p>
 <div className="border-t border-slate-200 pt-4"><h3 className="mb-3 font-extrabold">Budget worksheet (USD)</h3><NumberField label="Target budget" value={budget} onChange={v=>{setBudget(v);reset();}} min={0}/><div className="mt-3 grid grid-cols-2 gap-3">{costs.map((label,i)=><label key={label} className="text-sm font-semibold">{label}<input type="number" min={0} step="any" inputMode="decimal" className={fieldClass} value={items[i]} placeholder="0" onChange={e=>{setItems(old=>old.map((v,j)=>j===i?e.target.value:v));reset();}}/></label>)}</div></div>
 {error&&<Notice error>{error}</Notice>}<button type="submit" className={`${action} w-full`}>Review my simulator layout</button></form>} result={<><h2 className="text-xl font-extrabold">Your room-fit review</h2>{result?<><Result label="Preliminary dimension check" value={result.conflict?'Review conflicts':'No listed conflicts'} detail="A planning check, not a safety or equipment compatibility guarantee."/>
 <div className="grid grid-cols-2 gap-3">{[['Remaining depth',length(result.remainingDepth)],['Height above mat',length(result.effectiveHeight)],['Side room (centred)',length(result.sideSpace)],['Budget difference',currency(result.budgetRemaining)]].map(([name,value])=><div className="rounded-xl border border-slate-200 p-3" key={name}><p className="text-xs text-slate-500">{name}</p><strong className="mt-1 block break-words text-xl">{value}</strong></div>)}</div>
 <div className="rounded-xl border border-slate-200 p-4"><h3 className="font-bold">Golf simulator room layout</h3><p className="mt-1 text-xs text-slate-500">Wall → screen → ball → device → back of room (schematic)</p>
 <div className="mt-3 flex h-8 overflow-hidden rounded-md bg-slate-100" aria-hidden="true">{[['Screen setback',Number(values.setback),'bg-slate-400'],['Ball gap',Number(values.ballGap),'bg-emerald-600'],['Monitor gap',Number(values.deviceGap),'bg-sky-700'],['Remaining',Math.max(0,result.remainingDepth*(unit==='m'?.3048:1)),'bg-slate-200']].map(([label,value,color])=><div key={String(label)} title={String(label)} className={String(color)} style={{flex:Number(value)}}/>)}</div><div className="mt-3 grid grid-cols-2 gap-2 text-xs">{[['Screen setback','bg-slate-400'],['Ball gap','bg-emerald-600'],['Monitor gap','bg-sky-700'],['Remaining','bg-slate-200']].map(([label,color])=><span key={label} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${color}`}/>{label}</span>)}</div>{result.remainingDepth<=0&&<p className="mt-2 text-xs font-bold text-red-800">Depth requirement exceeds the available room; diagram shows relative requested segments, not a fit.</p>}</div>
 <div className="space-y-2">{result.checks.map(c=><div key={c.label} className={`rounded-lg border p-3 text-sm ${c.pass?'border-emerald-100 bg-emerald-50':'border-red-200 bg-red-50'}`}><strong>{c.pass?'✓':'!'} {c.label}</strong><p className="mt-1 text-xs text-slate-700">{c.detail}</p></div>)}</div>
 <div className="rounded-xl border p-4"><h3 className="font-bold">Budget summary</h3><p className="mt-2 text-2xl font-extrabold">{currency(result.cost)}</p><p className="mt-1 text-sm text-slate-600">{result.budgetRemaining>=0?`${currency(result.budgetRemaining)} remaining`:`${currency(Math.abs(result.budgetRemaining))} over budget`} · Your estimates only, excluding unentered costs.</p></div>
 <Notice><strong>Before purchasing or swinging:</strong> follow every device, enclosure and net manual; account for frame and screen deflection, ceilings, each user’s full swing arc, lighting, mounting hardware and protection. Confirm clearance without hitting balls; if uncertain, consult an installer. Do not assume any passing measurement means safe operation.</Notice><Link href="/blog" className={link}>Explore Ranked Golf simulator guides →</Link>
 </>:<Empty>Choose your monitor and enter room dimensions to see your room layout, manufacturer checks and budget summary.</Empty>}<p className="text-xs leading-relaxed text-slate-500">No live equipment prices or affiliate offers used. Manufacturer guidance may vary by model and change over time.</p></>}/>;
}
