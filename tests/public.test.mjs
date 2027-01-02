
import test from 'node:test';
import assert from 'node:assert/strict';
import {careerPublicEnabled,PRODUCTION_ORIGIN,CAREER_STAGING_ORIGIN} from '../lib/career-staging/config.ts';
import {verifiedCareerTaxCatalog} from '../lib/billing/career-tax.ts';
test('public build requires production, archive lock and release flag together',()=>{
 const env={RANKED_GOLF_CAREER_RELEASE:'public-v1',NEXT_PUBLIC_SUPABASE_URL:PRODUCTION_ORIGIN};
 assert.ok(careerPublicEnabled(env,'read-only-v1'));
 assert.ok(!careerPublicEnabled(env,'off'));
 assert.ok(!careerPublicEnabled({...env,NEXT_PUBLIC_SUPABASE_URL:CAREER_STAGING_ORIGIN},'read-only-v1'));
 assert.ok(!careerPublicEnabled({...env,RANKED_GOLF_CAREER_RELEASE:'rehearsal-v1'},'read-only-v1'));
});
test('live checkout rejects mixed catalogs and implicit tax behavior',()=>{
 const p={tax_behavior:'exclusive',product:{livemode:true,tax_code:'txcd_10103000'}}, settings={status:'active',livemode:true};
 assert.ok(verifiedCareerTaxCatalog(p,settings,true));
 assert.ok(!verifiedCareerTaxCatalog(p,{...settings,livemode:false},true));
 assert.ok(!verifiedCareerTaxCatalog({...p,tax_behavior:'unspecified'},settings,true));
 assert.ok(!verifiedCareerTaxCatalog({...p,product:{...p.product,livemode:false}},settings,true));
});

import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
test('existing secrets are accepted only for the approved Vercel production configuration',()=>{
 const source=readFileSync('lib/billing/career-config.ts','utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const env={VERCEL_ENV:'production',RANKED_GOLF_STRIPE_LIVE_PORTAL_CONFIGURATION:'bpc_1TeQhCBV2tK9NNXLSEDDm1kO',RANKED_GOLF_CAREER_BILLING_LIVE:'enabled',STRIPE_SECRET_KEY:'sk_live_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',SUPABASE_SERVICE_ROLE_KEY:'fixture',RANKED_GOLF_STRIPE_LIVE_ACCOUNT_ID:'acct_1TbAtJBV2tK9NNXL',RANKED_GOLF_STRIPE_LIVE_PRO_MONTHLY_PRICE_ID:'price_1TbtBZBV2tK9NNXLLEEYYH15'};
 function config(patch){const exp={};new Function('require','exports','process',js)(id=>id==='stripe'?require('stripe'):{careerPublicEnabled:()=>true},exp,{env:{...env,...patch}});return exp.careerBillingConfig()}
 assert.equal(config({}).portal,env.RANKED_GOLF_STRIPE_LIVE_PORTAL_CONFIGURATION);
 for(const patch of [{VERCEL_ENV:'preview'},{STRIPE_SECRET_KEY:'sk_test_fixture'},{RANKED_GOLF_STRIPE_LIVE_ACCOUNT_ID:'acct_wrong'},{RANKED_GOLF_CAREER_BILLING_LIVE:'disabled'},{STRIPE_WEBHOOK_SECRET:''},{RANKED_GOLF_STRIPE_LIVE_PRO_MONTHLY_PRICE_ID:'price_wrong'}])assert.equal(config(patch),null);
});
