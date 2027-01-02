import Link from "next/link";
import {careerArchiveRehearsalEnabled} from "@/lib/career-staging/config";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FeedFilters from "./FeedFilters";
import { getLevelTitle } from "@/lib/campaign/levelTitles";

export const dynamic = "force-dynamic";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{
    filter?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  if(careerArchiveRehearsalEnabled()){
    const {data,error}=await supabase.from("rounds").select("id,user_id,course_name,score,played_at,points,profiles(display_name,is_test_account)").eq("is_public",true).order("created_at",{ascending:false}).limit(50);
    const history=(data||[]).map(round=>({...round,profiles:Array.isArray(round.profiles)?round.profiles[0]:round.profiles})).filter(round=>round.profiles&&!round.profiles.is_test_account);
    return <main className="mx-auto min-h-screen max-w-4xl p-6">
      <h1 className="text-3xl font-bold">Historical activity</h1><p className="mt-2 text-gray-600">Read-only rounds from the original Ranked Golf era.</p>
      <Link href="/career" className="mt-4 inline-block font-semibold text-green-700 underline">Explore Career Mode</Link>
      <div className="mt-6 space-y-3">{error?<p role="alert">Historical activity is temporarily unavailable.</p>:history.length?history.map(round=><article key={round.id} className="rounded-xl border p-4"><Link href={`/players/${round.user_id}`} className="font-semibold underline">{round.profiles.display_name||"Golfer"}</Link> shot <strong>{round.score}</strong> at {round.course_name}<p className="mt-2 text-sm text-gray-600">{round.played_at} · {Number(round.points).toFixed(1)} historical points</p></article>):<p>No archived public rounds are available.</p>}</div>
    </main>;
  }
return null;
}
