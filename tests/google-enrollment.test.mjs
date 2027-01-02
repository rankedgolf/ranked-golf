import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

process.env.RANKED_GOLF_CAREER_GOOGLE="enabled";
test("closed registration prevents Google enrollment",async()=>assert.deepEqual((await flow({signup:false})).calls,[]));
const src=fs.readFileSync('lib/career-staging/data.ts','utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const free={enrolled:true,is_admin:false,membership_tier:'free',display_name:'Golfer'};

async function flow({provider='google',profile=null,stage=true,signup=true,result='enrolled',readback=free,authError=false}={}){
  const calls=[];
  let reads=0;
  const user={id:'fixture',app_metadata:{provider},user_metadata:{provider:'google',membership_tier:'pro',is_admin:true}};
  const db={
    auth:{getUser:async()=>({data:{user},error:authError})},
    from(table){assert.equal(table,'rg_release_profiles');return this},
    select(){return this},
    eq(k,v){assert.equal(k,'user_id');assert.equal(v,user.id);return this},
    async maybeSingle(){return {data:reads++?readback:profile}},
    async rpc(...args){calls.push(args);return {data:result}}
  };
  const exports={};
  new Function('exports','require',js)(exports,()=>({careerPublicEnabled:()=>stage,careerSignupRehearsalEnabled:()=>signup,createClient:async()=>db}));
  const account=await exports.verifiedStagingAccount();
  return {calls,reads,profile:account.profile};
}
test('Google signup requires registration and re-reads Free profile',async()=>{
  assert.deepEqual(await flow(),{calls:[['rg_release_enroll_google']],reads:2,profile:free});
});
test('existing Free, Pro and disabled profiles bypass enrollment',async()=>{
  for(const profile of [free,{...free,membership_tier:'pro'},{...free,enrolled:false}]){
    assert.deepEqual(await flow({profile}),{calls:[],reads:1,profile:profile.enrolled?profile:null});
  }
});
test('review, closed and missing readback never imply entitlement',async()=>{
  for(const result of ['review_required','registration_closed'])assert.equal((await flow({result})).profile,null);
  await assert.rejects(flow({readback:null}),/not confirmed/);
});
test('email cannot spoof Google and the old signup gate still applies',async()=>{
  assert.deepEqual((await flow({provider:'email',signup:false})).calls,[]);
  assert.deepEqual((await flow({provider:'email',signup:true})).calls,[['rg_release_enroll']]);
  assert.deepEqual((await flow({authError:true})).calls,[]);
  await assert.rejects(flow({stage:false}),/not permitted/);
});
