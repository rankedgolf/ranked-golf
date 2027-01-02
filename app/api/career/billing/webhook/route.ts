import {NextResponse} from "next/server";
import type Stripe from "stripe";
import {careerBillingConfig} from "@/lib/billing/career-config";
import {subscriptionSnapshot,verifiedPaymentStatus} from "@/lib/billing/career-subscription";
import {supabaseAdmin} from "@/lib/supabase/admin";

export async function POST(req:Request){
 const cfg=careerBillingConfig(),secret=cfg?.secret?.trim();
 if(!cfg||!secret?.startsWith("whsec_"))return new NextResponse(null,{status:404});
 const signature=req.headers.get("stripe-signature");
 if(!signature)return new NextResponse(null,{status:400});
 let event:Stripe.Event;
 try{event=cfg.stripe.webhooks.constructEvent(await req.text(),signature,secret);}
 catch{return new NextResponse(null,{status:400});}
 if(event.livemode!==cfg.live||event.account&&event.account!==cfg.account)return new NextResponse(null,{status:400});
 let subId:string|null=null;
 if(event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded"){
  const session=event.data.object;
  if(session.mode==="subscription"&&session.metadata?.rg_scope==="career-v1")
   subId=typeof session.subscription==="string"?session.subscription:session.subscription?.id??null;
 }else if(["customer.subscription.created","customer.subscription.updated","customer.subscription.deleted","customer.subscription.paused","customer.subscription.resumed"].includes(event.type)){
  const sub=event.data.object as Stripe.Subscription;
  if(sub.metadata.rg_scope==="career-v1")subId=sub.id;
 }
 if(event.type==="invoice.paid"||event.type==="invoice.payment_failed"){
  const sub=event.data.object.parent?.subscription_details?.subscription;
  subId=typeof sub==="string"?sub:sub?.id??null;
 }
 if(!subId)return NextResponse.json({received:true,skipped:true});
 try{
  const account=await cfg.stripe.accounts.retrieve(null);
  if(account.id!==cfg.account)return new NextResponse(null,{status:403});
  // Fetch the latest Stripe object instead of trusting a possibly stale event payload.
  // Observation start, rather than event timestamp, controls snapshot ordering.
  const observed=new Date().toISOString();
  const current=await cfg.stripe.subscriptions.retrieve(subId,{expand:["latest_invoice"]});
  if(current.metadata.rg_scope!=="career-v1")return NextResponse.json({received:true,skipped:true});
  // Stripe subscription status alone is not evidence of a settled invoice.
  // A temporary unpaid state is reconciled when invoice.paid arrives.
  const invoice=current.latest_invoice;
  const invoiceStatus=typeof invoice==="object"&&invoice!==null?invoice.status:null;
  const projection={...current,status:verifiedPaymentStatus(current.status,invoiceStatus)};
  const record=subscriptionSnapshot(projection,cfg.prices,account.id,event.id,observed,cfg.live);
  const result=await supabaseAdmin.rpc("rg_release_apply_billing_snapshot",record);
  if(result.error||!["applied","replayed","stale"].includes(result.data))throw new Error("Entitlement write failed");
  return NextResponse.json({received:true});
 }catch{
  // Stripe retries failed writes. No email-based matching and no direct profile tier update.
  return NextResponse.json({error:"Retry entitlement reconciliation"},{status:503});
 }
}

