import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ts from "typescript";
const require=createRequire(import.meta.url);
function load(path) {
  const exports={};
  const source=readFileSync(path,"utf8");
  const js=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  new Function("exports","require",js)(exports,id=>id.startsWith("@/")?load(id.slice(2)+".ts"):require(id));
  return exports;
}
const {CareerPlanHub,CareerMembershipCard}=load("app/career/CareerMembership.tsx");
const grant={grant_key:"founding-career-launch-2027",starts_on:"2027-01-01",ends_before:"2027-04-01"};
function render({founderGrant=grant,founderToday="2027-03-31",plan="pro",needsBillingAccess=false,hasPaidSubscription=false,billingEnabled=true}={}){
  const props={membership:{plan},started:true,billingEnabled,access:{founderGrant,founderToday,hasPaidSubscription,needsBillingAccess}};
  return [CareerPlanHub,CareerMembershipCard].map(Component=>renderToStaticMarkup(createElement(Component,props)));
}
test("both founder views explain the grant through the last day with no billing prompts",()=>{
  for(const html of render()){
    assert.match(html,/Complimentary Pro through March 31, 2027/);
    assert.doesNotMatch(html,/\$|\/ month|recurring|Renews monthly|Monthly billing|Manage subscription|Subscribe to Pro/i);
  }
});
test("paid founder sees both benefits with billing management",()=>{
  const [html]=render({hasPaidSubscription:true});
  assert.match(html,/Complimentary Pro/);
  assert.match(html,/\$5.99/);
  assert.match(html,/Manage subscription/);
  assert.match(html,/paid subscription is separate/);
});
test("expired founder and ordinary Free players can choose Pro",()=>{
  for(const founderGrant of [grant,null]){
    const [html]=render({founderGrant,founderToday:"2027-04-01",plan:"free"});
    assert.match(html,/Subscribe to Pro/);
    assert.doesNotMatch(html,/Complimentary Pro|Manage subscription/);
  }
});
test("paid Pro retains management and manual Pro does not show a charge",()=>{
  assert.match(render({founderGrant:null,hasPaidSubscription:true})[0],/Manage subscription/);
  assert.doesNotMatch(render({founderGrant:null})[0],/Manage subscription|\$5.99/);
  assert.doesNotMatch(render({hasPaidSubscription:true,billingEnabled:false})[0],/Manage subscription/);
});
test("non-founder payment recovery remains available independently of founder access",()=>{
  assert.match(render({founderGrant:null,plan:"free",needsBillingAccess:true})[0],/Manage subscription/);
  assert.doesNotMatch(render({needsBillingAccess:true})[0],/Manage subscription|\$5.99/);
});
