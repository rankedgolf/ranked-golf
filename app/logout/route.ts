import { createClient } from "@/lib/supabase/server";
import {site,requirePublicSite} from "@/lib/career-staging/auth";
export async function POST(req:Request){
  await requirePublicSite();
  if(req.headers.get("origin")!==site)return new Response(null,{status:403});
  const db=await createClient();
  const {error}=await db.auth.signOut({scope:"local"});
  return Response.redirect(site+"/career"+(error?"?error=logout":""),303);
}