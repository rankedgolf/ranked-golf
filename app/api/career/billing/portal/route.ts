import {NextResponse} from "next/server";
import {careerBillingConfig} from "@/lib/billing/career-config";
import {boundCustomer} from "@/lib/billing/career-customer";
import {verifiedStagingAccount} from "@/lib/career-staging/data";
export async function POST(req:Request){
 const cfg=careerBillingConfig();
 if(!cfg)return new NextResponse(null,{status:404});
 const origin=cfg.origin;
 if(req.headers.get("origin")!==origin)return new NextResponse(null,{status:403});
 const {user,profile}=await verifiedStagingAccount();
 if(!user||!profile||!user.email_confirmed_at)return new NextResponse(null,{status:401});
 try{
  const customer=await boundCustomer(cfg,user,false);
  if(!customer)return NextResponse.json({error:"No Stripe subscription to manage."},{status:404});
  const subs=await cfg.stripe.subscriptions.list({customer,status:"all",limit:100});
  if(subs.has_more||!subs.data.some(s=>s.metadata.rg_scope==="career-v1"&&s.metadata.user_id===user.id))
   return NextResponse.json({error:"No Career subscription to manage."},{status:404});
  const portal=await cfg.stripe.billingPortal.sessions.create({customer,configuration:cfg.portal,return_url:origin+"/career#career-membership"});
  if(portal.livemode!==cfg.live)throw new Error("Wrong portal mode");
  return NextResponse.json({url:portal.url});
 }catch{return NextResponse.json({error:"Subscription management is unavailable."},{status:503});}
}
