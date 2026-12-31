import assert from "node:assert/strict";
import test from "node:test";
import ts from "typescript";
import fs from "node:fs";
const load = (path,imports={})=>{
 const result={};
 const js=ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function("exports","require",js)(result,k=>imports[k]);
 return result;
};
const helper=load("lib/supabase/proof-path.ts");
const base="https://project.supabase.co";
const owner="00000000-0000-0000-0000-000000000001";
const key=owner+"/proof.jpg";
const prefix=base+"/storage/v1/object/public/round-proofs/";
test("owner proof keys support existing URLs and private uploads only",()=>{
 for(const value of [prefix+key,key])assert.equal(helper.proofPath(value,owner,base),key);
 for(const value of [null, "other/proof.jpg",prefix+"other/proof.jpg","https://example.com/"+key,owner+"/../proof.jpg",key+"?token=x",owner+"/%2e%2e/x"])assert.equal(helper.proofPath(value,owner,base),null);
});
test("proof route requires a verified owner and never caches private bytes",async()=>{
 process.env.NEXT_PUBLIC_SUPABASE_URL=base;
 let user=null,reads=0,downloaded=0,lookup={},proof_url=prefix+key;
 const route=load("app/api/round-proof/route.ts",{
  "@/lib/supabase/proof-path":helper,
  "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user}})},storage:{from(bucket){assert.equal(bucket,"round-proofs");return {download:async path=>{assert.equal(path,key);downloaded++;return {data:new Blob(["fixture"],{type:"image/jpeg"})}}}}}})},
  "@/lib/supabase/admin":{supabaseAdmin:{from(table){assert.equal(table,"rounds");reads++;return this},select(){return this},eq(k,v){lookup[k]=v;return this},async maybeSingle(){return {data:{proof_url}}}}}
 });
 const get=()=>route.GET(new Request(base+"/api/round-proof?id="+owner));
 assert.equal((await get()).status,404);assert.equal(reads,0);
 user={id:"unrelated"};assert.equal((await get()).status,404);assert.equal(downloaded,0);
 user={id:owner};const ok=await get();assert.deepEqual(lookup,{id:owner,user_id:owner});assert.equal(ok.status,200);assert.equal(ok.headers.get("cache-control"),"private, no-store");assert.equal(downloaded,1);
});
test("public projections exclude privileged columns",()=>{
 const {profileFields,roundFields}=load("lib/supabase/columns.ts");
 assert.doesNotMatch(profileFields,/email|referral_code|referred_by|is_admin/);
 assert.doesNotMatch(roundFields,/playing_partner_emails|proof_url|flag_reason/);
});
