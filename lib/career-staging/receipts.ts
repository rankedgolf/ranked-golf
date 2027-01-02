// Pure contract shared by staging reads and fixture parity tests.
// A missing or divergent database receipt fails closed, rather than showing estimated XP as saved.
import type { RewardEconomy } from "../career-preview/economy";
import type { Engagement } from "../career-preview/engagement";

export type CareerReceipt = {
  receipt_key: string; kind: "xp" | "achievement" | "collection"; xp: number;
  source_round_id: string; played_at: string; season_key: string | null;
};
export type RewardSummary = { xp: number; xpReceipts: number; achievements: number; collections: number };

export function expectedCareerReceipts(economy: RewardEconomy, engagement: Engagement): CareerReceipt[] {
  return [
    ...economy.ledger.map(r => ({receipt_key:r.key,kind:"xp" as const,xp:r.xp,source_round_id:r.roundId,played_at:r.playedAt,season_key:r.seasonKey})),
    ...engagement.achievements.flatMap(a=>a.unlocked?[{receipt_key:"career-engagement-preview-v1:achievement:"+a.key,kind:"achievement" as const,xp:0,source_round_id:a.unlocked.roundId,played_at:a.unlocked.date,season_key:null}]:[]),
    ...engagement.collectibles.map(c=>({receipt_key:"career-engagement-preview-v1:collection:"+c.key,kind:"collection" as const,xp:0,source_round_id:c.roundId,played_at:c.date,season_key:c.seasonKey})),
  ];
}

export function verifyCareerReceipts(actual: readonly CareerReceipt[], expected: readonly CareerReceipt[]): RewardSummary {
  const byKey=new Map(actual.map(r=>[r.receipt_key,r]));
  if(byKey.size!==actual.length || actual.length!==expected.length) throw new Error("Career receipt count mismatch");
  for(const receipt of expected){
    const row=byKey.get(receipt.receipt_key);
    if(!row||row.kind!==receipt.kind||row.xp!==receipt.xp||row.source_round_id!==receipt.source_round_id||
       row.played_at!==receipt.played_at||row.season_key!==receipt.season_key) throw new Error("Career receipt mismatch");
  }
  return {xp:actual.reduce((sum,r)=>sum+r.xp,0),xpReceipts:actual.filter(r=>r.kind==="xp").length,
    achievements:actual.filter(r=>r.kind==="achievement").length,collections:actual.filter(r=>r.kind==="collection").length};
}
