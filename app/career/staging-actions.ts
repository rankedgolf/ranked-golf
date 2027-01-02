"use server";
import {callback,requirePublicSite,emailSignupReady} from "@/lib/career-staging/auth";

import { redirect, notFound } from "next/navigation";
import { careerPublicEnabled, careerSignupRehearsalEnabled } from "@/lib/career-staging/config";
import { createClient } from "@/lib/supabase/server";
import { verifiedStagingAccount, loadStagingData } from "@/lib/career-staging/data";
import { isDateOnly } from "@/lib/career-preview/snapshot";
import { parseCareerSetup } from "@/lib/career-preview/onboarding";
import { tourEventEligible } from "@/lib/career-staging/winter-tour";
import { parseTrainingInput } from "@/lib/career-staging/training";
import { parseSimulatorInput } from "@/lib/career-staging/season-pass";
import { parseCatalogContribution } from "@/lib/career-staging/catalog";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function stagingLogin(form:FormData) {
  if(!careerPublicEnabled()) notFound();
  await requirePublicSite();
  const email=String(form.get("email")??"").trim();
  const password=String(form.get("password")??"");
  if(!email||!password||email.length>254||password.length>256) redirect("/career?error=login");
  const db=await createClient();
  const {error}=await db.auth.signInWithPassword({email,password});
  if(error) {
    if(error.status===429) redirect("/career?error=busy");
    if(!error.status || error.status>=500) redirect("/career?error=service");
    redirect("/career?error=login");
  }
  redirect("/career");
}
export async function stagingSignUp(form:FormData){
 await requirePublicSite();
 if(!careerSignupRehearsalEnabled() || !await emailSignupReady()) notFound();
 const email=String(form.get("email")??"").trim().toLowerCase();
 const password=String(form.get("password")??"");
 const displayName=String(form.get("display_name")??"").trim();
 if(!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<12||password.length>128||displayName.length<2||displayName.length>40)
  redirect("/career?mode=signup&error=signup");
 const db=await createClient();
 const {data,error}=await db.auth.signUp({email,password,options:{emailRedirectTo:callback,data:{display_name:displayName}}});
 if(error)redirect("/career?mode=signup&error=signup");
 if(!data.session)redirect("/career?mode=signup&error=confirmation");
 redirect("/career");
}
export async function stagingLogout() {
  if(!careerPublicEnabled()) notFound();
  const db=await createClient();
  await db.auth.signOut({scope:"local"});
  redirect("/career");
}
export async function saveStagingRound(_previous:{error:string|null},form:FormData):Promise<{error:string|null}> {
  if(!careerPublicEnabled()) notFound();
  const {db,user,profile}=await verifiedStagingAccount();
  if(!user||!profile) redirect("/career?error=enrollment");
  const tee=String(form.get("tee")??"");
  const request=String(form.get("request")??"");
  const date=String(form.get("played_at")??"");
  const rawScore=String(form.get("score")??"");
  const score=Number(rawScore);
  if(!uuid.test(tee)||!uuid.test(request)||!isDateOnly(date)||date>new Date().toISOString().slice(0,10)||
     !/^\d{1,3}$/.test(rawScore)||!Number.isInteger(score)||score<9||score>360) return {error:"invalid"};
  const {data,error}=await db.from("rg_release_rounds").insert({career_tee_id:tee,career_request_id:request,score,played_at:date}).select("id").single();
  if(!error&&data) redirect("/career?result="+data.id);
  if(error?.code==="23505") {
    // Only an unchanged retry of the same key can return the prior receipt.
    const {data:prior,error:lookupError}=await db.from("rg_release_rounds").select("id,career_tee_id,score,played_at")
      .eq("user_id",user.id).eq("career_request_id",request).is("career_voided_at",null).maybeSingle();
    if(!lookupError&&prior&&prior.career_tee_id===tee&&prior.score===score&&prior.played_at===date) redirect("/career?result="+prior.id);
    return {error:"duplicate"};
  }
  if(error?.code==="22023") return {error:"invalid"};
  return {error:"save"};
}
export async function saveStagingPreferences(kind:"featured_keys"|"read_notice_keys",keys:string[]) {
  if(!careerPublicEnabled()) return false;
  if(!["featured_keys","read_notice_keys"].includes(kind)||!Array.isArray(keys)||keys.some(k=>typeof k!=="string"||k.length>500)) return false;
  try {
    const {db,user,profile}=await verifiedStagingAccount();
    if(!user||!profile) return false;
    const {engagement,training,roadToSpring,simulatorProgression,momentum}=await loadStagingData(db,user.id,new Date().toISOString().slice(0,10));
    const allowed=new Set(kind==="featured_keys"?engagement.collectibles.map(c=>c.key):[...engagement.notices,...training.notices,...roadToSpring.notices,...simulatorProgression.notices,...momentum.notices].map(n=>n.key));
    const unique=[...new Set(keys)];
    if(unique.some(k=>!allowed.has(k))||unique.length>(kind==="featured_keys"?3:500))return false;
    const {error:insertError}=await db.from("rg_release_staging_preferences").insert({user_id:user.id,[kind]:unique});
    if(!insertError) return true;
    if(insertError.code!=="23505") return false;
    // UPDATE only the cosmetic column, not the immutable owner ID.
    const {data,error}=await db.from("rg_release_staging_preferences").update({[kind]:unique})
      .eq("user_id",user.id).select("user_id").single();
    return !error&&data?.user_id===user.id;
  } catch { return false; }
}

export async function submitCatalogContribution(form:FormData){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const proposal=parseCatalogContribution(form);
 if(!proposal)redirect("/career?catalog=invalid#course-catalog");
 const {error}=proposal.kind==="course"
  ? await db.from("rg_release_catalog_requests").insert(proposal)
  : await db.from("rg_release_catalog_requests").insert(proposal);
 if(error){
   if(error.code==="23505")redirect("/career?catalog=duplicate#course-catalog");
   if(error.code==="22023"||error.code==="23514"||error.code==="22P02")redirect("/career?catalog=invalid#course-catalog");
   redirect("/career?catalog=failed#course-catalog");
 }
 redirect("/career?catalog="+(proposal.kind==="tee"?"provisional":"submitted")+"#course-catalog");
}
export async function reviewCatalogContribution(form:FormData){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 if(profile.is_admin!==true)redirect("/career?catalog=denied#course-catalog");
 const request=String(form.get("request_id")??""),decision=String(form.get("decision")??""),reason=String(form.get("reason")??"").trim();
 if(!uuid.test(request)||!["approved","rejected"].includes(decision)||!reason||reason.length>500)redirect("/career?catalog=invalid#course-catalog");
 const {data,error}=await db.rpc("rg_release_review_career_catalog_request",{request_id:request,decision,reason});
 if(error||data!==decision)redirect("/career?catalog="+(error?.code==="23505"?"duplicate":error?.code==="42501"?"denied":"review_failed")+"#course-catalog");
 redirect("/career?catalog="+decision+"#course-catalog");
}

// This creates/edits a cosmetic Career identity only; enrollment and privileges remain operator-controlled.
export async function saveStagingSetup(_previous:{error:string|null},form:FormData):Promise<{error:string|null}> {
  if(!careerPublicEnabled()) notFound();
  const {db,user,profile}=await verifiedStagingAccount();
  if(!user||!profile) redirect("/career?error=enrollment");
  const setup=parseCareerSetup(form.get("display_name"),form.get("focus"));
  if(!setup) return {error:"Choose a display name of 2–32 characters and a career goal."};
  const {error:insertError}=await db.from("rg_release_player_setup").insert({user_id:user.id,...setup});
  if(!insertError) redirect("/career#career-setup");
  if(insertError.code!=="23505") return {error:"Could not save your career identity. Please try again."};
  const {data,error}=await db.from("rg_release_player_setup").update(setup).eq("user_id",user.id).select("user_id").single();
  if(error||data?.user_id!==user.id) return {error:"Could not save your career identity. Please try again."};
  redirect("/career#career-setup");
}


export async function saveSimulatorRound(_previous:{error:string|null},form:FormData):Promise<{error:string|null}>{
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const request=String(form.get("request")??"");
 const input=parseSimulatorInput(form,new Date().toISOString().slice(0,10));
 if(!uuid.test(request)||!input)return {error:"Check the course, round settings, score and date."};
 const {data,error}=await db.from("rg_release_simulator_rounds").insert({request_id:request,...input}).select("id").single();
 if(!error&&data)redirect("/career?sim=saved&sim_id="+data.id+"#simulator-history");
 if(error?.code==="23505"){
  const {data:prior,error:lookupError}=await db.from("rg_release_simulator_rounds").select("id,platform,course_name,tee_name,holes,segment,score,par,played_at,putting,mulligans,settings").eq("user_id",user.id).eq("request_id",request).is("voided_at",null).maybeSingle();
  if(!lookupError&&prior&&Object.entries(input).every(([key,val])=>prior[key as keyof typeof prior]===val))redirect("/career?sim=saved&sim_id="+prior.id+"#simulator-history");
  return {error:"A matching simulator card is already saved. Check your simulator history."};
 }
 return {error:"Could not confirm your save. Check your history, then retry this card."};
}
export async function voidSimulatorRound(form:FormData){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const id=String(form.get("id")??"");
 if(!uuid.test(id))redirect("/career?sim=failed#simulator-history");
 const {data,error}=await db.from("rg_release_simulator_rounds").update({voided_at:new Date().toISOString()}).eq("user_id",user.id).eq("id",id).is("voided_at",null).select("id").maybeSingle();
 redirect("/career?sim="+(!error&&data?"voided":"failed")+"#simulator-history");
}
export async function equipSeasonReward(form:FormData){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const key=String(form.get("key")??"");
 const {seasonPass}=await loadStagingData(db,user.id,new Date().toISOString().slice(0,10));
 if(key!==""&&!seasonPass.earned.some(r=>r.key===key))redirect("/career?sim=failed#season-trophy-cabinet");
 const {error}=await db.from("rg_release_season_showcase").insert({user_id:user.id,selected_key:key||null});
 if(!error)redirect("/career?sim=equipped#season-trophy-cabinet");
 if(error.code!=="23505")redirect("/career?sim=failed#season-trophy-cabinet");
 const {data,error:updateError}=await db.from("rg_release_season_showcase").update({selected_key:key||null}).eq("user_id",user.id).select("user_id").maybeSingle();
 redirect("/career?sim="+(!updateError&&data?"equipped":"failed")+"#season-trophy-cabinet");
}

// Simulator competition beta. Mutations only run on the dedicated enrolled staging account.
function simCompetitionRedirect(code:string):never {
 return redirect("/career?comp="+encodeURIComponent(code)+"#simulator-competition");
}
async function simCompetitionAccount(){
 if(!careerPublicEnabled())notFound();
 const account=await verifiedStagingAccount();
 if(!account.user||!account.profile)redirect("/career?error=enrollment");
 return {...account,user:account.user,profile:account.profile};
}
function simText(form:FormData,key:string){return String(form.get(key)??"").trim();}
export async function registerSimulatorEvent(form:FormData){
 const {db,user}=await simCompetitionAccount();
 const event=simText(form,"event_id"),alias=simText(form,"alias");
 if(!uuid.test(event)||alias.length<2||alias.length>40||form.get("consent")!=="on")simCompetitionRedirect("invalid");
 const {error}=await db.from("rg_release_sim_entries").insert({event_id:event,player_alias:alias});
 if(!error)simCompetitionRedirect("registered");
 if(error.code==="23505"){
  const {data}=await db.from("rg_release_sim_entries").select("id").eq("event_id",event).eq("user_id",user.id).maybeSingle();
  if(data)simCompetitionRedirect("registered");
 }
 simCompetitionRedirect("failed");
}
export async function submitSimulatorEvent(form:FormData){
 const {db,user}=await simCompetitionAccount();
 const id=simText(form,"entry_id"),score=simText(form,"score"),date=simText(form,"played_at"),evidence=simText(form,"evidence");
 if(!uuid.test(id)||!/^\d{1,3}$/.test(score)||!isDateOnly(date)||evidence.length<5||evidence.length>300||form.get("rules_confirmed")!=="on")simCompetitionRedirect("invalid");
 const {data,error}=await db.from("rg_release_sim_entries").update({status:"pending",score:Number(score),played_at:date,evidence}).eq("id",id).eq("user_id",user.id).eq("status","registered").select("id").maybeSingle();
 if(!error&&data)simCompetitionRedirect("submitted");
 simCompetitionRedirect("failed");
}
export async function reviewSimulatorEvent(form:FormData){
 const {db,user,profile}=await simCompetitionAccount();
 if(profile.is_admin!==true)notFound();
 const id=simText(form,"entry_id"),status=simText(form,"decision"),note=simText(form,"note");
 if(!uuid.test(id)||!["approved","rejected"].includes(status)||note.length<5||note.length>300||form.get("review_confirmed")!=="on")simCompetitionRedirect("invalid");
 const {data,error}=await db.from("rg_release_sim_entries").update({status,review_note:note}).eq("id",id).neq("user_id",user.id).eq("status","pending").select("id").maybeSingle();
 simCompetitionRedirect(!error&&data?"reviewed":"failed");
}
export async function createSimulatorEvent(form:FormData){
 const {db,profile}=await simCompetitionAccount();
 if(profile.is_admin!==true)notFound();
 const title=simText(form,"title"),platform=simText(form,"platform"),course_name=simText(form,"course_name"),tee_name=simText(form,"tee_name"),holes=Number(simText(form,"holes")),segment=simText(form,"segment"),par=Number(simText(form,"par")),ruleset=simText(form,"ruleset"),start_date=simText(form,"start_date"),end_date=simText(form,"end_date");
 if(!["Pureplay","GSPro","Trackman","Foresight / FSX","E6 Connect"].includes(platform)||title.length<3||title.length>100||course_name.length<2||course_name.length>100||!tee_name||tee_name.length>60||![9,18].includes(holes)||!["front9","back9","full18"].includes(segment)||(holes===18)!==(segment==="full18")||!Number.isInteger(par)||par<holes*3||par>holes*5||ruleset.length<20||ruleset.length>500||!isDateOnly(start_date)||!isDateOnly(end_date)||start_date<new Date().toISOString().slice(0,10)||end_date<start_date||(Date.parse(end_date)-Date.parse(start_date))/86400000>31)simCompetitionRedirect("invalid");
 const tour_kind=simText(form,"tour_kind")||null;
 if(tour_kind!==null&&(!["regular","major"].includes(tour_kind)||!tourEventEligible(platform,holes,start_date,end_date)))simCompetitionRedirect("invalid");
 const {error}=await db.from("rg_release_sim_events").insert({title,platform,course_name,tee_name,holes,segment,par,ruleset,start_date,end_date,tour_kind});
 simCompetitionRedirect(error?"failed":"created");
}

export async function finalizeWinterTourEvent(form:FormData){
 const {db,profile}=await simCompetitionAccount();
 if(profile.is_admin!==true)notFound();
 const id=simText(form,"event_id");
 if(!uuid.test(id)||form.get("final_confirmed")!=="on")simCompetitionRedirect("invalid");
 const {error}=await db.from("rg_release_sim_tour_finalizations").insert({event_id:id});
 if(!error)redirect("/career?comp=finalized#winter-tour");
 if(error.code==="23505"){
  const {data}=await db.from("rg_release_sim_tour_finalizations").select("event_id").eq("event_id",id).maybeSingle();
  if(data)redirect("/career?comp=finalized#winter-tour");
 }
 simCompetitionRedirect("finalize_failed");
}

// Training is restricted to enrolled staging accounts. The database calculates the shared daily XP receipt.
export async function saveTrainingSession(_previous:{error:string|null},form:FormData):Promise<{error:string|null}> {
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const request=String(form.get("request")??"");
 const input=parseTrainingInput(form,new Date().toISOString().slice(0,10));
 if(!uuid.test(request)||!input)return {error:"Check the date, duration, drill, setup and completed target count."};
 const {data,error}=await db.from("rg_release_training_sessions").insert({request_id:request,...input}).select("id").single();
 if(!error&&data)redirect("/career?training=saved&training_id="+data.id+"#training-history");
 if(error?.code==="23505"){
  const {data:prior,error:lookupError}=await db.from("rg_release_training_sessions").select("id,practiced_at,environment,platform,drill_key,minutes,successes,setup,notes").eq("user_id",user.id).eq("request_id",request).is("voided_at",null).maybeSingle();
  if(!lookupError&&prior&&Object.entries(input).every(([k,v])=>prior[k as keyof typeof prior]===v))redirect("/career?training=saved&training_id="+prior.id+"#training-history");
  return {error:"That drill is already logged today for this environment and platform. Void the old log to correct it, or choose another drill."};
 }
 if(error?.code==="23514")return {error:"Check your entries and daily limit (360 total training minutes)."};
 return {error:"Could not confirm the save. Check training history, then retry."};
}
export async function voidTrainingSession(form:FormData) {
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const id=String(form.get("id")??"");
 if(!uuid.test(id)||form.get("confirm")!=="on")redirect("/career?training=failed#training-history");
 const {data,error}=await db.from("rg_release_training_sessions").update({voided_at:new Date().toISOString()}).eq("user_id",user.id).eq("id",id).is("voided_at",null).select("id").maybeSingle();
 redirect("/career?training="+(!error&&data?"voided":"failed")+"#training-history");
}

// Bounded literal-name query. The database restricts catalog reads to enrolled users.
export async function searchCareerCourses(input:string){
 if(!careerPublicEnabled())notFound();
 const query=typeof input==="string"?input.trim():"";
 if(query.length<2||query.length>80||/[\\%_*]/.test(query))return {courses:[],tees:[],error:false};
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)return {courses:[],tees:[],error:true};
 const {data:courses,error}=await db.from("rg_release_courses").select("id,name,city,state,country,identity_source")
  .eq("career_catalog_approved",true).ilike("name","%"+query+"%").order("name").order("id").limit(30);
 if(error||!courses)return {courses:[],tees:[],error:true};
 const ids=courses.map(c=>c.id);
 if(!ids.length)return {courses:[],tees:[],error:false};
 const {data:tees,error:teeError}=await db.from("rg_release_staging_tees").select("id,course_id,course_name,tee_box,holes,par,course_rating,slope_rating,segment,rating_category,source_kind,trust,flagged,confirmations").neq("trust","retired")
  .in("course_id",ids).order("id").limit(1000);
 return teeError||!tees?{courses:[],tees:[],error:true}:{courses,tees,error:false};
}


export async function proposeOutdoorCard(_previous:{error:string|null},form:FormData):Promise<{error:string|null}> {
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const t=parseCatalogContribution(form);
 const played=String(form.get("played_at")??"");
 const raw=String(form.get("score")??"");
 const holes=t?.kind==="tee"&&t.segment==="full"?18:9;
 if(t?.kind!=="tee"||!isDateOnly(played)||played>new Date().toISOString().slice(0,10)||
   !/^\d{1,3}$/.test(raw)||Number(raw)<holes||Number(raw)>holes*20)return {error:"invalid"};
 const key=String(form.get("request")??"");
 if(!uuid.test(key))return {error:"invalid"};
 const {data,error}=await db.rpc("rg_release_save_tee_round",{p_key:key,
  p_course:t.course_id,p_box:t.tee_box,p_segment:t.segment,p_category:t.rating_category,p_par:t.par,
  p_rating:t.course_rating,p_slope:t.slope_rating,p_source:t.source_reference,p_score:Number(raw),p_date:played
 });
 if(error||!data)return {error:error?.code==="P1001"?"conflict":error?.code==="23505"?"duplicate":"proposal"};
 redirect("/career?result="+data);
}

export async function discardOutdoorDraft(form:FormData){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const request=String(form.get("request")??"");
 if(!uuid.test(request))return;
 const {error}=await db.from("rg_release_outdoor_drafts").delete().eq("request_id",request).eq("user_id",user.id);
 redirect("/career?catalog="+(error?"discard_failed":"discarded")+"#staging-submit");
}

export async function teeFeedback(_state:string,form:FormData):Promise<string>{
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const target=String(form.get("target")??""),operation=String(form.get("operation")??""),note=String(form.get("note")??"").trim();
 if(!uuid.test(target)||!["confirm","report","restore","retire"].includes(operation)||
    (operation!=="confirm"&&(note.length<5||note.length>400)))return "invalid";
 const {error,data}=await db.rpc("rg_release_tee_feedback",{target,operation,note});
 if(error)return error.code==="42501"?"denied":"failed";
 if(data==="resolved")redirect("/career?catalog=resolved#course-catalog");
 return data??"failed";
}

export async function decideTeeException(form:FormData){
 if(!careerPublicEnabled())notFound();
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile)redirect("/career?error=enrollment");
 const target=String(form.get("target")??"");
 const operation=String(form.get("operation")??"");
 const note=String(form.get("note")??"").trim();
 if(!uuid.test(target)||note.length<5||note.length>400)redirect("/career?catalog=tee_invalid#course-catalog");
 const queue=await db.rpc("rg_release_tee_review_queue");
 const item:import("@/lib/career-staging/catalog").TeeException|undefined=
  !queue.error&&Array.isArray(queue.data)?queue.data.find((row:{tee_id:string})=>row.tee_id===target):undefined;
 if(!item||!(item.request_id?["approved","rejected"]:["restore","retire"]).includes(operation))
  redirect("/career?catalog=denied#course-catalog");
 const result=item.request_id
  ?await db.rpc("rg_release_review_career_catalog_request",{request_id:item.request_id,decision:operation,reason:note})
  :await db.rpc("rg_release_tee_feedback",{target,operation,note});
 if(result.error||result.data!==(item.request_id?operation:"resolved"))redirect("/career?catalog=review_failed#course-catalog");
 redirect("/career?catalog=tee_decided#course-catalog");
}
