import test from 'node:test';
import assert from 'node:assert/strict';
import { courseHandicap, scoreDifferential, golfTools, calculateHandicap, calculateDifferential, roundUpAtHalf, planScore, suggestedMix } from '../lib/tools/catalog.ts';
const zero = {eagles:0,birdies:0,pars:0,doubles:0,triples:0,quadruples:0};
test('18-hole examples and plus-handicap rounding are correct',()=>{
 assert.equal(courseHandicap(12,72,130,72),14);
 assert.equal(courseHandicap(-2,72,113,72),-2);
 assert.equal(scoreDifferential(85,72,130,0),11.3);
 assert.equal(scoreDifferential(85,72,130,2),9.6);
 assert.equal(roundUpAtHalf(-1.55,1),-1.5);
 assert.equal(roundUpAtHalf(-1.56,1),-1.6);
 assert.equal(roundUpAtHalf(1.55,1),1.6);
 assert.equal(roundUpAtHalf(-0.05,1),0);
});
test('handicap allowance is applied before rounding, and 9-hole index is halved and rounded first',()=>{
 const h=calculateHandicap(12,72,130,72,18,95);
 assert.equal(h.course,14); assert.equal(h.playing,13); assert.equal(h.netParTarget,86); assert.equal(h.competitionNetParTarget,85);
 const nine=calculateHandicap(13.1,34.7,118,36,9,100);
 assert.equal(nine.appliedIndex,6.6); assert.equal(nine.course,6); assert.equal(nine.netParTarget,42);
 const plus=calculateHandicap(-3.1,36,113,36,9,100);
 assert.equal(plus.appliedIndex,-1.5); assert.equal(plus.course,-1);
});
test('9-hole differential uses half PCC and retains unrounded component',()=>{
 const d=calculateDifferential(42,34.7,118,1,9);
 assert.equal(d.appliedPcc,0.5); assert.equal(d.differential,6.5); assert.ok(Math.abs(d.raw-(42-34.7-0.5)*113/118)<1e-10);
 assert.equal(scoreDifferential(42,34.7,118,0,9),7.0);
});
test('invalid and incomplete inputs cannot produce results',()=>{
 assert.equal(courseHandicap(NaN,72,130,72),null);
 assert.equal(scoreDifferential(85,72,0,0),null);
 assert.equal(scoreDifferential(85,72,130,4),null);
 assert.equal(scoreDifferential(42,69.5,120,0,9),null);
 assert.equal(calculateHandicap(12,72,130,36,9),null);
 assert.equal(calculateHandicap(55,72,130,72),null);
 assert.equal(calculateHandicap(12,72,130,72,18,105),null);
 assert.equal(new Set(golfTools.map(t=>t.slug)).size,3);
});
test('planner calculates full distribution, strict target, and 9 holes',()=>{
 const a=planScore(18,72,90,{...zero,pars:5,doubles:4});
 assert.equal(a.score,89); assert.equal(a.distribution.bogeys,9); assert.equal(a.cushion,0);
 const b=planScore(18,72,90,zero); assert.equal(b.score,90); assert.equal(b.strokesToSave,1);
 const c=planScore(18,72,90,{...zero,eagles:1,birdies:2,pars:4,doubles:1,triples:1,quadruples:1});
 assert.equal(c.score,85); assert.equal(c.cushion,4);
 assert.equal(planScore(9,36,45,{...zero,pars:1}).score,44);
 assert.equal(planScore(18,72,90,{...zero,pars:18,doubles:1}),null);
 assert.equal(planScore(18,72,90,{...zero,pars:-1}),null);
});
test('suggested plans are valid and below the selected goal',()=>{
 for (const [holes,par,target] of [[18,72,100],[18,72,90],[18,72,80],[18,72,70],[9,36,45],[9,36,40],[9,36,50]]) {
  const mix=suggestedMix(holes,par,target); assert.ok(mix);
  const plan=planScore(holes,par,target,mix); assert.ok(plan.score<target);
  assert.equal(Object.values(plan.distribution).reduce((a,b)=>a+b,0),holes);
 }
});
