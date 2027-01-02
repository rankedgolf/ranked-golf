import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

process.env.RG_RECOVERY_SECRET="x".repeat(32);
const site = "https://www.playrankedgolf.com";
const code = "a".repeat(36);
const source = fs.readFileSync("app/auth/callback/route.ts","utf8");
const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;

async function callback(query,redirectType) {
  const exports = {};
  let exchanged = false;
  const mocks = {
    "next/server":{NextResponse:{redirect:(location,status)=>({location,status,cookies:{set(name,value,options){this.options=options}}})}},
    "@/lib/career-staging/auth":{site,requirePublicSite:async()=>{},marker:"test",fingerprint:()=>"bound"},
    "@/lib/supabase/server":{createClient:async()=>({auth:{exchangeCodeForSession:async value=>{
      exchanged = true;
      assert.equal(value,code);
      return {data:{session:{access_token:"fixture"},redirectType},error:redirectType==="expired"};
    }}})}
  };
  new Function("exports","require",js)(exports,key=>mocks[key]);
  const result = await exports.GET({nextUrl:new URL(site+"/auth/callback?"+query)});
  assert.equal(result.status,303);
  return {...result,exchanged};
}
test("OAuth ignores next and cannot select password recovery via a query",async()=>{
  const r = await callback("code="+code+"&next=https://example.org&type=recovery",null);
  assert.equal(r.location,site+"/career");
  assert.equal(r.cookies.options,undefined);
});
test("only recovery exchange sets a short-lived protected marker",async()=>{
  const r = await callback("code="+code,"recovery");
  assert.equal(r.location,site+"/update-password");
  assert.deepEqual(r.cookies.options,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
});
test("duplicate, malformed, missing and cancelled callbacks stop before exchange",async()=>{
  for (const query of ["","code=bad","code="+code+"&code="+code,"error=cancel&code="+code]) {
    const r = await callback(query);
    assert.equal(r.exchanged,false);
    assert.equal(r.location,site+"/career?error=callback");
  }
});
test("failed exchange cannot open the password form",async()=>{
  assert.equal((await callback("code="+code,"expired")).location,site+"/career?error=callback");
});
