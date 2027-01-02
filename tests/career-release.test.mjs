import test from "node:test";
import assert from "node:assert/strict";
import {careerStagingEnabled,careerProductionTarget} from "../lib/career-staging/config.ts";
import {founderGrantStatus,parseFounderGrant} from "../lib/career-staging/founder-grant.ts";

test("isolated rehearsal can never activate on live or an unrelated database",()=>{
 for(const url of ["https://cptkvdprrlagwzamfvlj.supabase.co","https://example.supabase.co",undefined]){
  assert.equal(careerStagingEnabled({NEXT_PUBLIC_SUPABASE_URL:url,RANKED_GOLF_CAREER_RELEASE:"rehearsal-v1"}),false);
 }
 assert.equal(careerStagingEnabled({NEXT_PUBLIC_SUPABASE_URL:"https://ubjdyyxgqklgekprwzqq.supabase.co",RANKED_GOLF_CAREER_RELEASE:"rehearsal-v1"}),true);
 assert.equal(careerStagingEnabled({NEXT_PUBLIC_SUPABASE_URL:"https://ubjdyyxgqklgekprwzqq.supabase.co"}),false);
 assert.equal(careerProductionTarget({NEXT_PUBLIC_SUPABASE_URL:"https://cptkvdprrlagwzamfvlj.supabase.co"}),true);
});
test("founder benefit uses inclusive first and last day and exclusive expiry",()=>{
 const g=parseFounderGrant({grant_key:"founding-career-launch-2027",starts_on:"2027-01-01",ends_before:"2027-04-01"});
 assert.equal(founderGrantStatus(g,"2026-12-31"),"scheduled");
 assert.equal(founderGrantStatus(g,"2027-01-01"),"active");
 assert.equal(founderGrantStatus(g,"2027-03-31"),"active");
 assert.equal(founderGrantStatus(g,"2027-04-01"),"expired");
 assert.throws(()=>parseFounderGrant({...g,ends_before:"2028-04-01"}));
});
