// The API exposes ranks and display aliases only; never account IDs or private activity data.
export const XP_PERIODS = ["week","month","season","all"] as const;
export type XPPeriod = typeof XP_PERIODS[number];
export const XP_PERIOD_LABELS:Record<XPPeriod,string>={week:"This week",month:"This month",season:"This season",all:"All time"};
export function xpPeriod(value:unknown):XPPeriod {
  return typeof value==="string" && (XP_PERIODS as readonly string[]).includes(value)?value as XPPeriod:"week";
}
export type XPRank = {position:number|null;alias:string;pioneer:boolean;lifetime_xp:number;xp:number;is_you:boolean};
export type XPStandings = {period:XPPeriod;start:string|null;end:string|null;as_of:string;participants:number;rows:XPRank[];own:XPRank|null};
const nonnegative=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
const date=(d:unknown):d is string=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d));
function rank(v:unknown,allowUnranked=false):v is XPRank{
 if(!v||typeof v!=="object")return false;
 const r=v as XPRank;
 return (allowUnranked&&r.position===null&&r.xp===0||nonnegative(r.position)&&r.position>0&&r.xp>0)&&typeof r.alias==="string"&&r.alias.length>0&&r.alias.length<=80&&typeof r.pioneer==="boolean"&&typeof r.is_you==="boolean"&&nonnegative(r.xp)&&nonnegative(r.lifetime_xp)&&r.lifetime_xp>=r.xp;
}
export function parseXPStandings(value:unknown,period:XPPeriod):XPStandings{
 const s=value as XPStandings|null;
 if(!s||s.period!==period||!date(s.as_of)||!nonnegative(s.participants)||!Array.isArray(s.rows)||s.rows.length!==Math.min(50,s.participants)||s.rows.some(r=>!rank(r))||
  (s.own!==null&&(!rank(s.own,true)||!s.own.is_you))||
  (period==="all"?(s.start!==null||s.end!==null):(!date(s.start)||!date(s.end)||s.start>s.as_of||s.end<=s.as_of)))throw new Error("Invalid XP standings");
 for(let i=0;i<s.rows.length;i++){
  const row=s.rows[i],prev=s.rows[i-1];
  if(row.position!==(prev&&prev.xp===row.xp?prev.position:i+1)||prev&&prev.xp<row.xp||period==="all"&&row.xp!==row.lifetime_xp)throw new Error("Invalid XP rank order");
 }
 if(s.rows.filter(r=>r.is_you).length>1||s.rows.some(r=>r.is_you&&(!s.own||r.xp!==s.own.xp||r.position!==s.own.position)))throw new Error("Invalid personal standing");
 return s;
}
