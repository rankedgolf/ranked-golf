// Pure input contract and reward cross-check for the reviewed staging catalog.
export const COURSE_CONTRIBUTION_XP=250;
export const TEE_CONTRIBUTION_XP=100;
export const CATALOG_BADGES=[
  {key:"course_pioneer",name:"Course Pioneer",target:5,icon:"🧭"},
  {key:"course_ambassador",name:"Course Ambassador",target:25,icon:"🏅"},
] as const;
export const SEGMENTS=["full","front","back"] as const;
export const RATING_CATEGORIES=["men","women"] as const;
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type CatalogCourse={id:string;name:string;city:string|null;state:string|null;country:string|null;identity_source?:"hosted_rehearsal"|"legacy_directory"|"reviewed_contribution"};
export type CatalogSegment=typeof SEGMENTS[number]|"nine_unspecified";
export type RatingCategory=typeof RATING_CATEGORIES[number]|"unspecified";
export type CatalogRequest={
 id:string;community_tee_id:string|null;needs_review:boolean; kind:"course"|"tee"; course_id:string|null;course_name:string|null;city:string|null;state:string|null;country:string|null;
 tee_box:string|null;segment:CatalogSegment|null;rating_category:RatingCategory|null;par:number|null;
 course_rating:number|null;slope_rating:number|null;source_reference:string;status:"pending"|"approved"|"rejected";
 created_at:string;reviewed_at:string|null;review_reason:string|null;approved_course_id:string|null;approved_tee_id:string|null;
};
export type CatalogAward={request_id:string;kind:"course"|"tee";reward_version:string;xp:number;title:string;awarded_at:string};
export type CatalogBadge={badge_key:typeof CATALOG_BADGES[number]["key"];source_request_id:string;unlocked_at:string};
export type CatalogRewards={xp:number;awards:CatalogAward[];badges:CatalogBadge[];approvedCount:number};
export type OutdoorDraft={request_id:string;score:number;played_at:string};
export type TeeReport={id:string;tee_id:string;reason:string};
export type TeeException={
 tee_id:string;request_id:string|null;course_name:string;city:string|null;state:string|null;tee_box:string;
 segment:CatalogSegment;rating_category:RatingCategory;par:number;course_rating:number;slope_rating:number;
 source_reference:string;trust:"verified"|"community"|"provisional";reports:string[];opened:string;
};
export type CatalogUI={teeExceptions:TeeException[]|null;reports:TeeReport[];teeDetails:Record<string,import("./types").StagingTee>;played:Record<string,string>;drafts:OutdoorDraft[];courses:CatalogCourse[];mine:CatalogRequest[];pending:CatalogRequest[];reviewer:boolean;rewards:CatalogRewards;notice:string|null};
export function segmentLabel(segment:CatalogSegment|null){switch(segment){case "full":return "18 holes";case "front":return "Front 9";case "back":return "Back 9";case "nine_unspecified":return "9 holes (fixture)";default:return "";}}
export function ratingCategoryLabel(category:RatingCategory|null){return category==="men"?"Men’s rating":category==="women"?"Women’s rating":category==="unspecified"?"Fixture rating":"";}
function clean(v:FormDataEntryValue|null,limit:number,min=1){if(typeof v!=="string")return null;const s=v.trim().replace(/\s+/g," ");return s.length>=min&&s.length<=limit?s:null;}
function int(v:FormDataEntryValue|null){return typeof v==="string"&&/^\d{1,3}$/.test(v)?Number(v):null;}
export function parseCatalogContribution(form:FormData){
 const kind=form.get("kind");
 const source_reference=clean(form.get("source_reference"),500,5);
 if(!source_reference)return null;
 if(kind==="course"){
  const course_name=clean(form.get("course_name"),120),city=clean(form.get("city"),80),state=clean(form.get("state"),80),country=clean(form.get("country"),80);
  if(!course_name||!city||!state||!country)return null;
  return {kind:"course" as const,course_name,city,state,country,source_reference};
 }
 if(kind!=="tee")return null;
 const course_id=clean(form.get("course_id"),36),tee_box=clean(form.get("tee_box"),80),segment=String(form.get("segment")??""),rating_category=String(form.get("rating_category")??"");
 const par=int(form.get("par")),slope_rating=int(form.get("slope_rating")),raw=form.get("course_rating");
 if(!course_id||!UUID.test(course_id)||!tee_box||tee_box.includes("·")||
   !SEGMENTS.some(s=>s===segment)||!RATING_CATEGORIES.some(c=>c===rating_category)||
   par===null||slope_rating===null||slope_rating<55||slope_rating>155||
   typeof raw!=="string"||!/^\d{1,2}(?:\.\d)?$/.test(raw))return null;
 const course_rating=Number(raw);
 if(segment==="full"?(par<60||par>80||course_rating<45||course_rating>85):(par<27||par>45||course_rating<20||course_rating>45))return null;
 return {kind:"tee" as const,course_id,tee_box,segment,rating_category,par,course_rating,slope_rating,source_reference};
}

/** Check the independent durable catalog balance; do not silently treat pending
 * proposals as XP or put community contributions into seasonal playing XP. */
export function verifyCatalogRewards(mine:readonly CatalogRequest[],awards:CatalogAward[],badges:CatalogBadge[]):CatalogRewards{
 const approved=new Map(mine.filter(r=>r.status==="approved").map(r=>[r.id,r]));
 if(approved.size!==awards.length||new Set(awards.map(a=>a.request_id)).size!==awards.length)throw new Error("Catalog award mismatch");
 for(const a of awards){
  const r=approved.get(a.request_id);
  if(!r||r.kind!==a.kind||a.reward_version!=="career-catalog-v1"||a.xp!==(a.kind==="course"?COURSE_CONTRIBUTION_XP:TEE_CONTRIBUTION_XP))throw new Error("Catalog award mismatch");
 }
 const expected=CATALOG_BADGES.filter(b=>awards.length>=b.target);
 if(badges.length!==expected.length||new Set(badges.map(b=>b.badge_key)).size!==badges.length||expected.some(b=>!badges.some(a=>a.badge_key===b.key&&approved.has(a.source_request_id))))throw new Error("Catalog badge mismatch");
 return {xp:awards.reduce((sum,a)=>sum+a.xp,0),awards,badges,approvedCount:awards.length};
}
