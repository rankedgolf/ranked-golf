import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { proofPath } from "@/lib/supabase/proof-path";

const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","Referrer-Policy":"no-referrer"};
export async function GET(request: Request) {
  const denied = () => new Response(null,{status:404,headers});
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) return denied();
  const db = await createClient();
  const {data:{user},error} = await db.auth.getUser();
  if(error || !user) return denied();
  // Only the owner may resolve a round's private object key. Storage also enforces ownership.
  const {data} = await supabaseAdmin.from("rounds").select("proof_url")
    .eq("user_id",user.id).eq("id",id).maybeSingle();
  const key = proofPath(data?.proof_url,user.id,process.env.NEXT_PUBLIC_SUPABASE_URL!);
  if(!key) return denied();
  const file = await db.storage.from("round-proofs").download(key);
  if(file.error || !file.data) return denied();
  const type = file.data.type;
  const image = /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(type);
  return new Response(file.data,{headers:{...headers,"Content-Type":image?type:"application/octet-stream",
    "Content-Disposition":image?"inline":"attachment"}});
}
