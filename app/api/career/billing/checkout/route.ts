import {NextResponse} from "next/server";
import {careerBillingConfig} from "@/lib/billing/career-config";
import {CAREER_TAX_CHECKOUT_OPTIONS,verifiedCareerTaxCatalog} from "@/lib/billing/career-tax";
import {boundCustomer} from "@/lib/billing/career-customer";
import {verifiedStagingAccount} from "@/lib/career-staging/data";
export async function POST(req:Request){
 const cfg=careerBillingConfig();
 if(!cfg)return new NextResponse(null,{status:404});
 const origin=cfg.origin;
 if(req.headers.get("origin")!==origin)return new NextResponse(null,{status:403});
 const {db,user,profile}=await verifiedStagingAccount();
 if(!user||!profile||!user.email_confirmed_at)return new NextResponse(null,{status:401});
 const {data:tier,error}=await db.rpc("rg_release_my_tier");
 if(error||tier!=="free")return NextResponse.json({error:"Existing access or unavailable plan"},{status:409});
 try{
  const customer=await boundCustomer(cfg,user,true);
  if(!customer)throw new Error("Customer not bound");
  const [price,taxSettings]=await Promise.all([cfg.stripe.prices.retrieve(cfg.price,{expand:["product"]}),cfg.stripe.tax.settings.retrieve()]);
  if((typeof price.product==="string"?price.product:price.product.id)!=="prod_UaviDS3rkrDDXM"||price.livemode!==cfg.live||!price.active||price.currency!=="usd"||price.unit_amount!==599||
    price.recurring?.interval!=="month"||price.recurring.interval_count!==1||price.recurring.usage_type!=="licensed"||!verifiedCareerTaxCatalog(price,taxSettings,cfg.live))throw new Error("Unapproved price");
  // Capture the last attempt before checking subscriptions. Retries share a key
  // until an earlier Checkout closes, even across UTC midnight.
  const latest=(await cfg.stripe.checkout.sessions.list({customer,limit:1})).data[0];
  const subscriptions=await cfg.stripe.subscriptions.list({customer,status:"all",limit:100});
  // Never open a new subscription for a customer already billing, pending or recoverable.
  if(subscriptions.has_more||subscriptions.data.some(s=>!["canceled","incomplete_expired"].includes(s.status)))
   return NextResponse.json({error:"An existing subscription needs attention. Use Manage subscription."},{status:409});
  const sessions=await cfg.stripe.checkout.sessions.list({customer,status:"open",limit:100});
  if(sessions.has_more)throw new Error("Review open sessions");
  const existing=sessions.data.find(s=>s.mode==="subscription"&&s.metadata?.rg_scope==="career-v1"&&s.metadata.user_id===user.id);
  if(existing){
   if(!existing.url||existing.livemode!==cfg.live||!existing.automatic_tax.enabled||existing.billing_address_collection!=="required"||existing.metadata?.rg_tax_policy!=="exclusive-v1")return NextResponse.json({error:"An earlier checkout needs to expire before starting a tax-enabled checkout."},{status:409});
   return NextResponse.json({url:existing.url});
  }
  if(latest?.status==="open"||sessions.data.length>0)return NextResponse.json({error:"Checkout changed. Refresh your membership and try again."},{status:409});
  const metadata={rg_scope:"career-v1",user_id:user.id,rg_tax_policy:"exclusive-v1"};
  const checkout=await cfg.stripe.checkout.sessions.create({
   mode:"subscription",line_items:[{price:price.id,quantity:1}],customer,...CAREER_TAX_CHECKOUT_OPTIONS,
   integration_identifier:"ranked-golf-career-tax-v1-kqpxsdvn",client_reference_id:user.id,metadata,subscription_data:{metadata},
   success_url:origin+"/career?billing=success#career-membership",cancel_url:origin+"/career?billing=cancelled#career-membership"
  },{idempotencyKey:"career-tax-v2-"+user.id+"-"+(latest?.id??"first")});
  if(!checkout.url||checkout.livemode!==cfg.live||checkout.status!=="open"||checkout.id===latest?.id)throw new Error("Checkout unavailable");
  return NextResponse.json({url:checkout.url});
 }catch{return NextResponse.json({error:"Checkout unavailable. Please try again later."},{status:503});}
}
