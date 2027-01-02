import type { SupabaseClient } from "@supabase/supabase-js";
import type { PreviewRound } from "./snapshot";

const fields = "id,user_id,played_at,course_id,course_name,tee_box,holes,score,course_rating,slope_rating,par,round_type,event_id,is_flagged";

/** Owner-scoped read only. The route obtains ownerId from verified auth, not a URL/form.
 * The query deliberately omits notes, emails, proof and social visibility.
 * A failed/partial history is an error, never an empty or sample career.
 */
export async function loadPreviewHistory(supabase: SupabaseClient, ownerId: string): Promise<PreviewRound[]> {
  if (!ownerId) throw new Error("Owner required");
  const result: PreviewRound[] = [];
  let lastId: string | null = null;
  for (;;) {
    const cursor: string | null = lastId;
    const query = supabase.from("rounds").select(fields)
      .eq("user_id", ownerId).order("id", { ascending: true }).limit(500);
    const response: { data: (PreviewRound & { user_id: string })[] | null; error: unknown } = await (cursor === null ? query : query.gt("id", cursor));
    if (response.error || !response.data) throw new Error("Career history could not be loaded");
    if (!response.data.length) return result;

    for (const row of response.data) {
      if (row.user_id !== ownerId || typeof row.id !== "string" || !row.id || (lastId !== null && row.id <= lastId)) {
        throw new Error("Invalid owner or incomplete history");
      }
      lastId = row.id;
      // Project explicit fields; avoid accidentally serializing other columns.
      result.push({
        id: row.id,
        played_at: row.played_at,
        course_id: row.course_id,
        course_name: row.course_name,
        tee_box: row.tee_box,
        holes: row.holes,
        score: row.score,
        course_rating: row.course_rating,
        slope_rating: row.slope_rating,
        par: row.par,
        round_type: row.round_type,
        event_id: row.event_id,
        is_flagged: row.is_flagged,
      });
    }
    // Continue until empty even when the API enforces a smaller page size.
  }
}
