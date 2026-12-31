// Public projections exclude account contacts, referral data, proof locations and partner emails.
export const profileFields = "id,user_id,display_name,city,state,region,handicap,division,profile_image_url,bio,created_at,updated_at,self_reported_handicap,ranked_golf_index,home_course,golfer_type,favorite_course,profile_photo_url,membership_tier,username,previous_rank,xp,level,play_streak,last_activity_date,is_founding_member,is_test_account";
export const roundFields = "id,user_id,profile_id,course_name,tee_box,course_rating,slope_rating,par,score,holes,played_at,round_type,verification_status,score_differential,points,notes,created_at,proof_type,trust_level,verification_method,is_prize_eligible,is_flagged,season_id,course_id,event_id,pars,birdies,eagles,hole_in_ones,putts,gir,triple_bogeys,is_public";

// Supabase returns one object for these many-to-one embeds.
export function related<T>(row: T | T[] | null | undefined) { return Array.isArray(row)?row[0]:row; }
