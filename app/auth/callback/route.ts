import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { site, requirePublicSite, marker, fingerprint } from "@/lib/career-staging/auth";

export async function GET(request:NextRequest) {
  await requirePublicSite();
  const params = request.nextUrl.searchParams;
  const fail = () => NextResponse.redirect(site + "/career?error=callback",303);
  const codes = params.getAll("code");
  if (params.has("error") || params.has("error_code") || codes.length !== 1 ||
      !/^[a-zA-Z0-9_-]{16,512}$/.test(codes[0])) return fail();
  const db = await createClient();
  const {data,error} = await db.auth.exchangeCodeForSession(codes[0]);
  if (error || !data.session) return fail();
  if (!("redirectType" in data) || data.redirectType !== "recovery") return NextResponse.redirect(site + "/career",303);
  if((process.env.RG_RECOVERY_SECRET?.length??0)<32) return fail();
  const response = NextResponse.redirect(site + "/update-password",303);
  response.cookies.set(marker,fingerprint(data.session.access_token),{
    httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600
  });
  return response;
}
