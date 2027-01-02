export const FOUNDER_GRANT_KEY="founding-career-launch-2027";
export type FounderGrant={grant_key:typeof FOUNDER_GRANT_KEY;starts_on:"2027-01-01";ends_before:"2027-04-01"};
export function parseFounderGrant(row:unknown):FounderGrant|null{
 if(row==null)return null;
 const g=row as FounderGrant;
 if(g.grant_key!==FOUNDER_GRANT_KEY||g.starts_on!=="2027-01-01"||g.ends_before!=="2027-04-01")throw new Error("Invalid founding grant");
 return g;
}
export function founderGrantStatus(grant:FounderGrant,today:string):"scheduled"|"active"|"expired"{
 return today<grant.starts_on?"scheduled":today<grant.ends_before?"active":"expired";
}
