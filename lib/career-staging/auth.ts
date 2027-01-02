import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { createHmac } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { PRODUCTION_ORIGIN, careerPublicEnabled } from "./config";

export const site = "https://www.playrankedgolf.com";
export const callback = site + "/auth/callback";
export const marker = "__Host-rg-reset";
function sign(token:string,time:string){
  const secret=process.env.RG_RECOVERY_SECRET;
  if(!secret || secret.length<32) throw new Error("Recovery configuration missing");
  return createHmac("sha256",secret).update(time+"."+token).digest("hex");
}
export function fingerprint(token:string){const time=String(Date.now());return time+"."+sign(token,time);}
export function validMarker(token:string,value:string){
  const time=value.split(".")[0],age=Date.now()-Number(time);
  return age>=0 && age<600000 && value===time+"."+sign(token,time);
}

export async function requirePublicSite() {
  if (!careerPublicEnabled() || (await headers()).get("host") !== new URL(site).host) notFound();
}

export async function recoveryClient() {
  await requirePublicSite();
  const proof = (await cookies()).get(marker)?.value;
  if (!proof) return null;
  const db = await createClient();
  const {data:{session}} = await db.auth.getSession();
  if (!session || !validMarker(session.access_token,proof)) return null;
  const {data:{user},error} = await db.auth.getUser(session.access_token);
  return !error && user?.email_confirmed_at && user.id ? db : null;
}

export async function googleEnabled() {
  if (!careerPublicEnabled() || process.env.RANKED_GOLF_CAREER_GOOGLE!=="enabled") return false;
  try {
    const res = await fetch(PRODUCTION_ORIGIN + "/auth/v1/settings", {
      headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},
      cache:"no-store", signal:AbortSignal.timeout(3500)
    });
    return res.ok && (await res.json()).external?.google === true;
  } catch { return false; }
}

export async function emailSignupReady(){
  try {
    const r=await fetch(PRODUCTION_ORIGIN+"/auth/v1/settings",{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},cache:"no-store",signal:AbortSignal.timeout(3500)});
    const settings=r.ok?await r.json():null;
    return settings?.mailer_autoconfirm===false && settings.disable_signup===false && settings.external?.email===true;
  } catch { return false; }
}
