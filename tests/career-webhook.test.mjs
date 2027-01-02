import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import ts from 'typescript';
import Stripe from 'stripe';
import {NextResponse} from 'next/server.js';
import * as projection from '../lib/billing/career-subscription.ts';

// Load the actual route with isolated network boundaries. No Stripe or database credentials.
const source=readFileSync(new URL('../app/api/career/billing/webhook/route.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const secret='whsec_'+randomUUID();
const stripe=new Stripe('sk_test_fixture');
const account='acct_Fixture', user=randomUUID();
function setup(live=false){
 const writes=[];
 const sub={id:'sub_Fixture',customer:'cus_Fixture',status:'active',livemode:live,
   metadata:{rg_scope:'career-v1',user_id:user},trial_end:null,
   items:{data:[{price:{id:'price_Fixture'},current_period_end:1900000000}],has_more:false},
   latest_invoice:{status:'paid'}};
 const cfg={live,secret,account,prices:{price_Fixture:'pro'},stripe:{webhooks:stripe.webhooks,
   accounts:{retrieve:async()=>({id:account})},subscriptions:{retrieve:async id=>{assert.equal(id,sub.id);return sub}}}};
 const db={rpc:async(name,args)=>{assert.equal(name,'rg_release_apply_billing_snapshot');writes.push(args);return {data:'applied'}}};
 const deps={'next/server':{NextResponse},'@/lib/billing/career-config':{careerBillingConfig:()=>cfg},
   '@/lib/billing/career-subscription':projection,'@/lib/supabase/admin':{supabaseAdmin:db}};
 const route={};
 new Function('require','exports','process',js)(id=>deps[id],route,{env:{RANKED_GOLF_STRIPE_TEST_WEBHOOK_SECRET:secret}});
 async function send(patch={},tamper=false){
   const payload=JSON.stringify({id:'evt_Fixture',type:'invoice.paid',livemode:live,
    data:{object:{parent:{subscription_details:{subscription:sub.id}}}},...patch});
   const signature=stripe.webhooks.generateTestHeaderString({payload,secret});
   return route.POST(new Request('https://example.invalid/webhook',{method:'POST',body:payload+(tamper?' ':''),
     headers:{'stripe-signature':signature}}));
 }
 return {send,sub,db,writes};
}
test('signed checkout sends the bound paid player to the entitlement RPC',async()=>{
 const {send,sub,writes}=setup();
 const response=await send({type:'checkout.session.completed',data:{object:{mode:'subscription',metadata:sub.metadata,subscription:sub.id}}});
 assert.equal(response.status,200);assert.equal(writes.length,1);
 assert.equal(writes[0].member,user);assert.equal(writes[0].sub_status,'active');
});
test('changed body, live mode and foreign account never write',async()=>{
 const {send,writes}=setup();
 for(const res of [await send({},true),await send({livemode:true}),await send({account:'acct_Other'})])assert.equal(res.status,400);
 assert.equal(writes.length,0);
});
test('standalone sandbox checkout does not grant Career membership',async()=>{
 const {send,sub,writes}=setup();sub.metadata={rg_scope:'career-checkout-qa'};
 assert.equal((await (await send()).json()).skipped,true);assert.equal(writes.length,0);
});
test('failed invoice, paid recovery, renewal and cancellation follow current provider state',async()=>{
 const {send,sub,writes}=setup();
 sub.latest_invoice.status='open';await send({type:'invoice.payment_failed'});
 sub.latest_invoice.status='paid';await send({id:'evt_Recovery'});
 sub.items.data[0].current_period_end+=2592000;await send({id:'evt_Renewal'});
 sub.status='canceled';await send({id:'evt_Cancel',type:'customer.subscription.deleted',data:{object:sub}});
 assert.deepEqual(writes.map(w=>w.sub_status),['past_due','active','active','canceled']);
 assert.ok(writes[2].ends_at>writes[1].ends_at);
});
test('database failure returns a retryable response',async()=>{
 const {send,db}=setup();db.rpc=async()=>({error:true});assert.equal((await send()).status,503);
});

for (const path of ['checkout','portal','webhook']) {
 test(`legacy ${path} is absent from public release`,async()=>{
  assert.equal(existsSync(new URL('../app/api/stripe/'+path+'/route.ts',import.meta.url)),false);
 });
}

test('live webhook rejects sandbox and records live mode only after payment',async()=>{const {send,writes}=setup(true);assert.equal((await send({livemode:false})).status,400);assert.equal(writes.length,0);assert.equal((await send()).status,200);assert.equal(writes[0].live,true)});
