export const CAREER_STAGING_ORIGIN="https://ubjdyyxgqklgekprwzqq.supabase.co";
export const PRODUCTION_ORIGIN="https://cptkvdprrlagwzamfvlj.supabase.co";
type Env={RANKED_GOLF_CAREER_RELEASE?:string;NEXT_PUBLIC_SUPABASE_URL?:string};
const readEnv=():Env=>({RANKED_GOLF_CAREER_RELEASE:process.env.RANKED_GOLF_CAREER_RELEASE,NEXT_PUBLIC_SUPABASE_URL:process.env.NEXT_PUBLIC_SUPABASE_URL});
export function careerStagingRequested(env=readEnv()){return !!env.RANKED_GOLF_CAREER_RELEASE;}
export function careerStagingEnabled(env=readEnv()){return env.RANKED_GOLF_CAREER_RELEASE==="rehearsal-v1"&&[CAREER_STAGING_ORIGIN,CAREER_STAGING_ORIGIN+"/"].includes(env.NEXT_PUBLIC_SUPABASE_URL??"");}
// Production activation deliberately fails closed pending billing/source migration and release approval.
export function careerProductionTarget(env=readEnv()){return [PRODUCTION_ORIGIN,PRODUCTION_ORIGIN+"/"].includes(env.NEXT_PUBLIC_SUPABASE_URL??"");}

export function careerPublicEnabled(env=readEnv(),archive=process.env.RANKED_GOLF_CAREER_ARCHIVE){return env.RANKED_GOLF_CAREER_RELEASE==="public-v1"&&careerProductionTarget(env)&&archive==="read-only-v1";}
export function careerSignupRehearsalEnabled(){return careerPublicEnabled()&&process.env.RANKED_GOLF_CAREER_SIGNUP==="enabled";}
export function careerArchiveRehearsalEnabled(){return careerPublicEnabled();}
