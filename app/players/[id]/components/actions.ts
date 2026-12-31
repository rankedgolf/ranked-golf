"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkSocialAchievements } from "@/lib/campaign/checkSocialAchievements";

export async function toggleFollow({
  currentUserId,
  targetUserId,
  isFollowing,
}: {
  currentUserId: string;
  targetUserId: string;
  isFollowing: boolean;
}) {
  const supabase = await createClient();

  const { data: {user} } = await supabase.auth.getUser();
  if (!user || user.id !== currentUserId || user.id === targetUserId) return;
  if (isFollowing) {
    await supabase
      .from("player_follows")
      .delete()
      .eq("follower_user_id", currentUserId)
      .eq("following_user_id", targetUserId);
  } else {
    const {error} = await supabase.from("player_follows").insert({
      follower_user_id: currentUserId,
      following_user_id: targetUserId,
    });

    if (error) return;
    await checkSocialAchievements(supabaseAdmin,
      currentUserId
    );

    await checkSocialAchievements(supabaseAdmin,
      targetUserId
    );
  }

  revalidatePath(`/players/${targetUserId}`);
}