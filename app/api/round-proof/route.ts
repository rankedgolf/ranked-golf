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
  const {data}=await db.rpc("rg_archive_my_proofs").eq("round_id",id).maybeSingle<{object_key:string}>();
  const key = proofPath(data?.object_key,user.id,process.env.NEXT_PUBLIC_SUPABASE_URL!);
  if(!key) return denied();
  const file = await supabaseAdmin.storage.from("round-proofs").download(key);
  if(file.error || !file.data) return denied();
  const type = file.data.type;
  const image = /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(type);
  return new Response(file.data,{headers:{...headers,"Content-Type":image?type:"application/octet-stream",
    "Content-Disposition":image?"inline":"attachment"}});
}
