import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {careerArchiveRehearsalEnabled} from "@/lib/career-staging/config";
import {archiveDestination,legacyBillingPath} from "@/lib/career-staging/archive-routing";

export async function proxy(request: NextRequest) {
  if(!careerArchiveRehearsalEnabled())return new NextResponse("Career Mode is temporarily unavailable.",{status:503,headers:{"Cache-Control":"no-store"}});
  {
    const path=request.nextUrl.pathname;
    const target=archiveDestination(path);
    const reading=request.method==="GET"||request.method==="HEAD";
    if(legacyBillingPath(path)||(!reading && !["/career","/career/leaderboard","/forgot-password","/update-password","/logout","/api/career/billing/checkout","/api/career/billing/portal","/api/career/billing/webhook"].includes(path))){
      return new NextResponse("This legacy action is unavailable in the Career archive.",{status:409,headers:{"Cache-Control":"no-store"}});
    }
    if(["/auth/callback","/forgot-password","/update-password"].includes(path)){
      const response=NextResponse.next();
      response.headers.set("Cache-Control","private, no-store");
      response.headers.set("Referrer-Policy","no-referrer");
      return response;
    }
    if(path==="/") return NextResponse.redirect(new URL("/career/launch",request.url),307);
    if(target){
      const response=NextResponse.redirect(new URL(target,request.url),307);
      response.headers.set("Cache-Control","no-store");
      return response;
    }
  }

  if(request.nextUrl.pathname.startsWith("/api/"))return NextResponse.next();
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet) {
          // Update the cookies available to the current server request.
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          // Recreate the response using the updated request cookies.
          supabaseResponse = NextResponse.next({
            request,
          });

          // Send refreshed cookies back to the browser.
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Keep this immediately after creating the client.
  await supabase.auth.getUser();

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};