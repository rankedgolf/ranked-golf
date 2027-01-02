import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import {NextResponse} from "next/server.js";
import * as tax from "../lib/billing/career-tax.ts";

const src=readFileSync(new URL("../app/api/career/billing/checkout/route.ts",import.meta.url),"utf8");
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const origin="https://ranked-golf-career-staging.vercel.app";
const user={id:"qa",email_confirmed_at:"2026-12-31"};
const price={id:"price_test",active:true,livemode:false,currency:"usd",unit_amount:599,
  recurring:{interval:"month",interval_count:1,usage_type:"licensed"},tax_behavior:"exclusive",
  product:{id:"prod_UaviDS3rkrDDXM",livemode:false,tax_code:tax.CAREER_PRO_TAX_CODE}};
const open={id:"cs_new",mode:"subscription",livemode:false,status:"open",url:"https://checkout.stripe.com/test",
  automatic_tax:{enabled:true},billing_address_collection:"required",metadata:{rg_scope:"career-v1",user_id:user.id,rg_tax_policy:"exclusive-v1"}};
function fixture(latest,subs=[],result=open,live=false,origin="https://ranked-golf-career-staging.vercel.app"){
 const keys=[];
 const stripe={prices:{retrieve:async()=>({...price,livemode:live,product:{...price.product,livemode:live}})},tax:{settings:{retrieve:async()=>({livemode:live,status:"active"})}},
  subscriptions:{list:async()=>({data:subs})},checkout:{sessions:{
   list:async({status})=>({data:latest&&(!status||latest.status===status)?[latest]:[]}),
   create:async(_,opts)=>{keys.push(opts.idempotencyKey);return result}
  }}};
 const deps={"next/server":{NextResponse},"@/lib/billing/career-config":{careerBillingConfig:()=>({live,origin,stripe,price:price.id})},
  "@/lib/billing/career-tax":tax,"@/lib/billing/career-customer":{boundCustomer:async()=>"cus_test"},
  "@/lib/career-staging/data":{verifiedStagingAccount:async()=>({user,profile:{},db:{rpc:async()=>({data:"free"})}})}};
 const route={};
 new Function("require","exports","process",js)(id=>deps[id],route,{env:{RANKED_GOLF_CAREER_TEST_CHECKOUT_ORIGIN:origin}});
 return {keys,run:(caller=origin)=>route.POST(new Request(origin,{method:"POST",headers:{origin:caller}}))};
}
test("retries converge but a canceled membership or expired checkout gets a fresh key",async()=>{
 const keys=[];
 for(const last of [null,{id:"cs_paid",status:"complete"},{id:"cs_timeout",status:"expired"}]){
  const f=fixture(last,[{status:"canceled"}]);
  const responses=await Promise.all([f.run(),f.run()]);
  assert.ok(responses.every(r=>r.status===200));assert.equal(f.keys.length,2);assert.equal(f.keys[0],f.keys[1]);keys.push(f.keys[0]);
 }
 assert.equal(new Set(keys).size,3);
});
test("reuse only a valid open Career session and block mismatched ownership",async()=>{
 const f=fixture(open);assert.equal((await f.run()).status,200);assert.equal(f.keys.length,0);
 assert.equal((await fixture({...open,metadata:{}}).run()).status,409);
});
test("do not sell a duplicate to an active, pending or recoverable subscriber",async()=>{
 for(const status of ["active","trialing","past_due","unpaid","incomplete","paused"]){
  const f=fixture(null,[{status}]);assert.equal((await f.run()).status,409);assert.equal(f.keys.length,0);
 }
});
test("never return a completed or stale Stripe response",async()=>{
 const last={...open,id:"cs_previous",status:"complete"};
 assert.equal((await fixture(last,[],last).run()).status,503);
 assert.equal((await fixture(last,[],{...open,id:last.id}).run()).status,503);
});

test("live checkout accepts only the configured caller and live session",async()=>{
 const site="https://www.playrankedgolf.com";
 const f=fixture(null,[],{...open,livemode:true},true,site);
 assert.equal((await f.run(origin)).status,403);assert.equal(f.keys.length,0);
 assert.equal((await f.run()).status,200);
 assert.equal((await fixture(null,[],open,true,site).run()).status,503);
});
