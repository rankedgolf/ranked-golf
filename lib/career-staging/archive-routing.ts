// Rehearsal only. Production cutover is separately gated in config.ts.
const careerRoutes = new Set([
 "/dashboard","/submit-round","/submit-practice","/practice","/achievements",
 "/campaign","/verify-rounds","/profile","/notifications","/courses-played",
 "/request-course","/login","/xp-rules","/ranking-system","/test",
]);
export function archiveDestination(pathname:string) {
 const path=pathname.replace(/\/+$/,"")||"/";
 if(path==="/signup")return "/career?mode=signup";
 if(path==="/pricing"||path==="/how-it-works")return "/career/launch";
 if(careerRoutes.has(path)||path.startsWith("/rounds/")||path==="/admin"||path.startsWith("/admin/"))return "/career";
 return null;
}
export function archivedReadOnlyPath(pathname:string) {
 return /^\/(feed|events|players|courses|leaderboard|xp-leaderboard)(?:\/|$)/.test(pathname);
}
export function legacyBillingPath(pathname:string){return /^\/api\/stripe(?:\/|$)/.test(pathname)}
