import test from "node:test";
import assert from "node:assert/strict";
import {subscriptionSnapshot,verifiedPaymentStatus} from "../lib/billing/career-subscription.ts";
const prices={price_RGTest:"pro"};
const base={id:"sub_RGTest",customer:"cus_RGTest",livemode:false,status:"active",
 metadata:{rg_scope:"career-v1",user_id:"6073ae0c-eb98-46fe-8284-76a2e00c5c29",tier:"competitive"},
 items:{data:[{price:{id:"price_RGTest"},current_period_end:1800000000}],has_more:false},trial_end:null};
const snapshot=(patch={})=>subscriptionSnapshot({...base,...patch},prices,"acct_RGTest","evt_RGTest","2026-12-30T00:00:00Z");
test("accept exactly the known price and stable account identity; client tier is ignored",()=>{
 const record=snapshot();assert.equal(record.price,"price_RGTest");assert.equal(record.member,base.metadata.user_id);
 assert.equal(record.sub_status,"active");assert.equal(record.live,false);assert.ok(!("tier" in record));
});
test("reject wrong target, foreign subscription, invalid identity, price, or partial/mixed items",()=>{
 for(const patch of [{livemode:true},{metadata:{rg_scope:"foreign",user_id:base.metadata.user_id}},{metadata:{...base.metadata,user_id:"not-a-uuid"}},
 {items:{data:[{price:{id:"price_UNKNOWN"},current_period_end:1800000000}],has_more:false}},{items:{...base.items,has_more:true}},
 {items:{data:[...base.items.data,...base.items.data],has_more:false}},{status:"mystery"},{customer:"unbound"}]){
  assert.throws(()=>snapshot(patch));
 }
});
test("trial ends at the earlier trusted boundary, cancelled state is preserved for reconciliation",()=>{
 assert.equal(snapshot({status:"trialing",trial_end:1790000000}).ends_at,new Date(1790000000000).toISOString());
 assert.equal(snapshot({status:"canceled"}).sub_status,"canceled");
});

test("active without a paid invoice cannot provision access; cancellation remains cancellation",()=>{
 assert.equal(verifiedPaymentStatus("active","open"),"past_due");
 assert.equal(verifiedPaymentStatus("active",null),"past_due");
 assert.equal(verifiedPaymentStatus("active","paid"),"active");
 assert.equal(verifiedPaymentStatus("canceled","paid"),"canceled");
 assert.equal(verifiedPaymentStatus("past_due","paid"),"past_due");
});

import {CAREER_PRO_TAX_CODE,CAREER_TAX_CHECKOUT_OPTIONS,verifiedCareerTaxCatalog} from "../lib/billing/career-tax.ts";
test("tax-exclusive, address-collecting checkout options require a bound customer",()=>{
 assert.deepEqual(CAREER_TAX_CHECKOUT_OPTIONS,{automatic_tax:{enabled:true},billing_address_collection:"required",customer_update:{address:"auto"}});
 assert.ok(!("payment_method_types" in CAREER_TAX_CHECKOUT_OPTIONS));
});
test("checkout rejects unverified tax code, price behavior, pending settings, and live settings",()=>{
 const price={tax_behavior:"exclusive",product:{id:"prod_Test",tax_code:CAREER_PRO_TAX_CODE,livemode:false}};
 const settings={livemode:false,status:"active"};
 assert.equal(verifiedCareerTaxCatalog(price,settings),true);
 assert.equal(verifiedCareerTaxCatalog({...price,product:{...price.product,tax_code:{id:CAREER_PRO_TAX_CODE}}},settings),true);
 for(const bad of [{...price,tax_behavior:"unspecified"},{...price,tax_behavior:"inclusive"},{...price,product:"prod_Test"},
  {...price,product:{...price.product,deleted:true}},{...price,product:{...price.product,livemode:true}},{...price,product:{...price.product,tax_code:null}}])
  assert.equal(verifiedCareerTaxCatalog(bad,settings),false);
 assert.equal(verifiedCareerTaxCatalog(price,{livemode:false,status:"pending"}),false);
 assert.equal(verifiedCareerTaxCatalog(price,{livemode:true,status:"active"}),false);
});
