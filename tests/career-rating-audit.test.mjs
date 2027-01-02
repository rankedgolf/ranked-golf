import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';
function source(name,imports={}){
 const result={};
 const js=ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('exports','require',js)(result,k=>imports[k]??{});
 return result;
}
const model=source('lib/rating-research/careerRating.ts');
const notice=source('lib/rating-research/rating-notice.ts');
const {buildCareerSnapshot}=source('lib/career-preview/snapshot.ts',{'../rating-research/careerRating':model});
const input=(grossScore,slopeRating=120)=>({grossScore,holes:18,courseRating:72,slopeRating});
const row=(i,score=84)=>({id:'card'+i,course_id:'qa',course_name:'Fictional',tee_box:'A',holes:18,score,course_rating:72,slope_rating:120,par:72,played_at:'2026-10-'+String(i).padStart(2,'0'),round_type:'solo',event_id:null,is_flagged:false});
const snap=rows=>buildCareerSnapshot(rows,'2026-10-31');
test('Published example, 100 anchor, uncapped scale and slope direction',()=>{
 const rate=(s,m)=>model.estimateRoundRating(input(s,m)).displayRating;
 assert.equal(rate(84),88.7);assert.equal(rate(72),100);assert.equal(rate(68,113),104);
 assert.ok(rate(84,130)>rate(84,110));assert.ok(rate(68,130)<rate(68,110));assert.ok(rate(200,113)<0);
 assert.equal(model.estimateRoundRating(input(84,54)).status,'invalid_input');
});
test('played date selects latest ten, averaging raw values across rounds and preserving status thresholds',()=>{
 const rows=Array.from({length:12},(_,i)=>row(i+1,i<2?108:i+71));
 assert.equal(snap([]).status,'unrated');assert.equal(snap(rows.slice(0,4)).status,'provisional');
 assert.equal(snap(rows.slice(0,5)).status,'established');
 const view=snap(rows.toReversed());
 const expected=100-((77.5-72)*113/120);
 assert.equal(view.countingRounds,10);
 assert.ok(Math.abs(view.latest.careerRawRating-expected)<1e-9);
 // 73 and 74 yield 99.0583 and 98.1167. Their raw mean rounds to 98.6.
 assert.equal(snap([row(1,73),row(2,74)]).careerRating,98.6);
 const pure=model.estimateCareerRating(rows.map(x=>({...input(x.score),roundId:x.id,playedAt:x.played_at})));
 assert.equal(view.careerRating,pure.displayRating);
});
test('duplicate, flagged, future, event and nine-hole cards cannot change Career Rating',()=>{
 const view=snap([row(1),row(2),{...row(2),id:'dupe'}, {...row(3),is_flagged:true},
 {...row(4),event_id:'event'}, {...row(5),played_at:'2026-12-01'},
 {...row(6,40),holes:9,course_rating:35,par:36}]);
 assert.equal(view.ratedRounds,1);assert.equal(view.careerRating,88.7);assert.equal(view.totalRounds,2);
});
test('the demo text carries the disclaimer and real member cards stay private',()=>{
 const social=source('lib/career-preview/social.ts',{'../rating-research/rating-notice':notice,'../rating-research/careerRating':model});
 assert.equal(social.shareCardFor('staging','Tester',{},{}),null);
 const summary=social.shareSummary({courseRating:72,roundRating:88.7,careerRating:88.7,holes:18,toPar:12});
 assert.ok(summary.includes(notice.RATING_SHORT));
 assert.match(summary,/FICTIONAL/);
});