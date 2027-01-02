import "server-only";
import { createClient } from "@supabase/supabase-js";

// Initialize only for approved billing or private storage operations.
function getAdmin() {
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!key) throw new Error("Server access is not configured");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,key,
    {auth:{autoRefreshToken:false,persistSession:false}});
}
export const supabaseAdmin = {
  get rpc(){const client=getAdmin();return client.rpc.bind(client);},
  get storage(){return getAdmin().storage;},
};
