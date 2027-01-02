"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { PRODUCTION_ORIGIN } from "@/lib/career-staging/config";
import { callback, googleEnabled, marker, recoveryClient, requirePublicSite } from "@/lib/career-staging/auth";

export async function startGoogle() {
  await requirePublicSite();
  if (!await googleEnabled()) redirect("/career?error=google");
  const db = await createClient();
  const {data,error} = await db.auth.signInWithOAuth({
    provider:"google",options:{redirectTo:callback,skipBrowserRedirect:true,queryParams:{prompt:"select_account"}}
  });
  if (error || !data.url?.startsWith(PRODUCTION_ORIGIN + "/auth/v1/authorize?")) redirect("/career?error=google");
  redirect(data.url);
}

export async function sendRecovery(form:FormData) {
  await requirePublicSite();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if ((process.env.RG_RECOVERY_SECRET?.length??0)<32) redirect("/forgot-password?status=busy");
  if (email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const db = await createClient();
    const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:callback});
    if(error && (!error.status || error.status>=500)) redirect("/forgot-password?status=busy");

  }
  redirect("/forgot-password?status=sent");
}

export async function changePassword(form:FormData) {
  const db = await recoveryClient();
  if (!db) redirect("/forgot-password?status=expired");
  const password = String(form.get("password") ?? "");
  if (password.length < 12 || password.length > 128 || password !== form.get("confirm"))
    redirect("/update-password?error=mismatch");
  const {error} = await db.auth.updateUser({password});
  if (error) redirect("/update-password?error=failed");
  (await cookies()).set(marker,"",{path:"/",secure:true,httpOnly:true,maxAge:0});
  const result = await db.auth.signOut({scope:"local"});
  redirect(result.error ? "/career?error=logout" : "/career?result=password");
}
