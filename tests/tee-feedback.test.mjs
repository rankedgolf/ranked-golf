import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {createRequire} from "node:module";
import ts from "typescript";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
const req=createRequire(import.meta.url);
function load(file,imports){
 const code=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const out={};
 new Function("exports","require",code)(out,name=>imports[name]??req(name));
 return out;
}
const Feedback=load("app/career/TeeFeedback.tsx",{
 "./staging-actions":{teeFeedback:async()=>""},
 "@/lib/career-staging/catalog":load("lib/career-staging/catalog.ts",{})
}).default;
function html({played=true,owner=false,trust="provisional",flagged=false}={}){
 const tee={id:"A",tee_box:"Red",course_name:"Sample",source_kind:"member",trust,flagged,segment:"front",rating_category:"women",par:35,course_rating:35.2,slope_rating:116,confirmations:2};
 return renderToStaticMarkup(React.createElement(Feedback,{tee,catalog:{mine:owner?[{community_tee_id:"A"}]:[],played:played?{card:"A"}:{}}}));
}
test("played tee shows values, status and explicit confirmation",()=>{
 const view=html();
 for(const part of ["Provisional · 2/3","Rating 35.2","Slope 116","I checked","Report incorrect"])assert.ok(view.includes(part));
});
test("no confirmation prompt for creator, unplayed, confirmed, retired or disputed tees",()=>{
 for(const opts of [{played:false},{owner:true},{trust:"community"},{trust:"verified"},{trust:"retired"},{flagged:true}]){
  assert.doesNotMatch(html(opts),/I checked/);
 }
 assert.match(html({flagged:true}),/excluded from standings/);
 assert.doesNotMatch(html({trust:"retired"}),/Report incorrect/);
});

const Queue=load("app/career/TeeExceptionQueue.tsx",{
 "./staging-actions":{decideTeeException:async()=>{}},
 "@/lib/career-staging/catalog":load("lib/career-staging/catalog.ts",{})
}).default;
const queueHtml=items=>renderToStaticMarkup(React.createElement(Queue,{items}));
test("reviewer empty state and different actions for proposals and reports",()=>{
 assert.match(queueHtml([]),/No tee exceptions/);
 const item={tee_id:"t",request_id:"r",course_name:"Golf",segment:"front",rating_category:"women",course_rating:35.2,reports:[],source_reference:"Test"};
 const proposal=queueHtml([item]);
 assert.match(proposal,/Verify tee/);
 assert.doesNotMatch(proposal,/Retire tee/);
 const report=queueHtml([{...item,request_id:null,reports:["<script>"]}]);
 assert.match(report,/Retire tee/);
 assert.match(report,/&lt;script&gt;/);
 assert.doesNotMatch(report,/Verify tee/);
});
