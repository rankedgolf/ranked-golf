import test from "node:test";
import assert from "node:assert/strict";
import {archiveDestination,archivedReadOnlyPath,legacyBillingPath} from "../lib/career-staging/archive-routing.ts";
test("retired old gameplay and account routes move into Career Mode",()=>{
 for(const p of ["/dashboard","/submit-round","/submit-practice","/achievements","/campaign","/profile","/admin/events","/rounds/abc/edit","/notifications","/login","/dashboard/"])assert.equal(archiveDestination(p),"/career");
 assert.equal(archiveDestination("/signup"),"/career?mode=signup");
 assert.equal(archiveDestination("/pricing"),"/career/launch");
});
test("public archives, SEO, password recovery and new Career routes survive routing",()=>{
 for(const p of ["/","/blog","/blog/example","/tools","/tools/course-handicap-calculator","/sitemap.xml","/leaderboard","/xp-leaderboard","/players/abc","/events/event","/feed","/courses/abc","/career","/career/leaderboard","/forgot-password","/update-password","/logout"])assert.equal(archiveDestination(p),null);
 for(const p of ["/leaderboard","/xp-leaderboard","/players/abc","/events/event","/feed","/courses/abc"])assert.equal(archivedReadOnlyPath(p),true);
 assert.equal(archivedReadOnlyPath("/career"),false);
 for(const p of ["/api/stripe/webhook","/api/stripe/checkout","/api/stripe/portal"])assert.equal(legacyBillingPath(p),true);
 assert.equal(legacyBillingPath("/api/career/billing/webhook"),false);
});
