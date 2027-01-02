import type { SupabaseClient } from "@supabase/supabase-js";
import { roundWriteMode } from "../rounds/writeMode";
export type OwnProfile = {
  id: string; user_id: string; display_name: string | null; email: string | null;
  is_admin: boolean | null; membership_tier: string | null; referral_code: string | null;
  username: string | null; city: string | null; state: string | null; region: string | null;
  handicap: number | null; home_course: string | null; golfer_type: string | null; favorite_course: string | null;
  profile_photo_url: string | null; bio: string | null; xp: number | null; level: number | null;
  ranked_golf_index: number | null; division: string | null; is_founding_member: boolean | null;
};
export async function loadOwnProfile(supabase: SupabaseClient, userId: string) {
  const mode = roundWriteMode();
  if (mode === "blocked") throw new Error("Profile read configuration unavailable");
  const response = mode === "transactional" ? await supabase.rpc("get_ranked_profile")
    : await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  if (response.error || (response.data && response.data.user_id !== userId)) throw new Error("Unable to load your profile", { cause: response.error });
  return { data: response.data as OwnProfile | null, error: null };
}
