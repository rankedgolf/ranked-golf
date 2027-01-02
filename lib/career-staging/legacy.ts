import { buildCareerSnapshot, type PreviewRound } from "../career-preview/snapshot";
import { levelForXP } from "../career-preview/economy";

export const LEGACY_VERSION = "career-pioneer-v1";
export const PIONEER_XP = 500;
export type LegacyRound = PreviewRound & { points?:number|null;trust_level?:number|null;is_public?:boolean|null };
export type LegacyBadge = {key:string;name:string;icon?:string|null;rarity?:string|null;unlocked_at?:string|null};
export type LegacyProgress = {
  proofIds?:string[]; legacyXP:number; pioneerXP:number; openingXP:number; importedAt:string; previousLevel:number|null;
  legacyIndex:number|null; legacyDivision:string|null; founding:boolean; tier:string;
  rounds:LegacyRound[]; achievements:LegacyBadge[]; badges:LegacyBadge[];
  practiceCount:number; referralCount:number; challengeCount:number; missionCount:number; playedCourseCount:number;
};
type Snapshot = {xp:number; level:number|null; index:number|null;division:string|null; founding:boolean;tier:string;
 rounds:LegacyRound[];achievements:LegacyBadge[];badges:LegacyBadge[];practice:unknown[];referrals:unknown[];
 challenges:unknown[];missions:unknown[];played_courses:unknown[]};
export function parseLegacyBaseline(row:{version:string;legacy_xp:number;pioneer_xp:number;snapshot:unknown;imported_at:string},today:string):LegacyProgress {
  const s=row.snapshot as Snapshot|null;
  if(row.version!==LEGACY_VERSION||!Number.isSafeInteger(row.legacy_xp)||row.legacy_xp<0||row.pioneer_xp!==PIONEER_XP||
    !s||s.xp!==row.legacy_xp||typeof s.founding!=="boolean"||typeof s.tier!=="string"||
    ![s.rounds,s.achievements,s.badges,s.practice,s.referrals,s.challenges,s.missions,s.played_courses].every(Array.isArray)||
    ![...s.achievements,...s.badges].every(b=>b&&typeof b.key==="string"&&typeof b.name==="string")||
    !s.rounds.every(r=>r&&typeof r.id==="string"&&r.id.length>0)) throw new Error("Invalid legacy baseline");
  // Never silently grant or repair credits on read. Reject duplicate IDs, keep invalid scorecards archived.
  buildCareerSnapshot(s.rounds,today);
  const openingXP=row.legacy_xp+row.pioneer_xp;
  levelForXP(openingXP);
  return {legacyXP:row.legacy_xp,pioneerXP:row.pioneer_xp,openingXP,importedAt:row.imported_at,
    previousLevel:s.level,legacyIndex:s.index,legacyDivision:s.division,founding:s.founding,tier:s.tier,
    rounds:s.rounds,achievements:s.achievements,badges:s.badges,practiceCount:s.practice.length,
    referralCount:s.referrals.length,challengeCount:s.challenges.length,missionCount:s.missions.length,playedCourseCount:s.played_courses.length};
}
export function combinedCareer(rounds:readonly PreviewRound[], legacy:LegacyProgress|null|undefined,today:string) {
  return buildCareerSnapshot([...(legacy?.rounds??[]),...rounds],today);
}
