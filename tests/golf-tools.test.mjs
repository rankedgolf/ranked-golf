import test from 'node:test';
import assert from 'node:assert/strict';
import {courseHandicap,scoreDifferential,golfTools} from '../lib/tools/catalog.ts';
test('18-hole examples and plus-handicap rounding are correct',()=>{assert.equal(courseHandicap(12,72,130,72),14);assert.equal(courseHandicap(-2,72,113,72),-2);assert.equal(scoreDifferential(85,72,130,0),11.3);assert.equal(scoreDifferential(85,72,130,2),9.6);});
test('invalid and incomplete inputs cannot produce results',()=>{assert.equal(courseHandicap(NaN,72,130,72),null);assert.equal(scoreDifferential(85,72,0,0),null);assert.equal(scoreDifferential(85,72,130,4),null);assert.equal(new Set(golfTools.map(t=>t.slug)).size,3);});
