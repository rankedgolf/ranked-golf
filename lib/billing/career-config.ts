import "server-only";
import Stripe from "stripe";
import {careerPublicEnabled} from "@/lib/career-staging/config";
import type {CareerPriceMap} from "./career-subscription";
export function careerBillingConfig(){
 const production=process.env.VERCEL_ENV==="production";
 const portal=process.env.RANKED_GOLF_STRIPE_LIVE_PORTAL_CONFIGURATION;
 const secret=process.env.RANKED_GOLF_STRIPE_LIVE_WEBHOOK_SECRET??(production?process.env.STRIPE_WEBHOOK_SECRET:undefined);
 if(!production||portal!=="bpc_1TeQhCBV2tK9NNXLSEDDm1kO"||!process.env.SUPABASE_SERVICE_ROLE_KEY||!careerPublicEnabled()||process.env.RANKED_GOLF_CAREER_BILLING_LIVE!=="enabled"||!secret?.startsWith("whsec_"))return null;
 const key=process.env.RANKED_GOLF_STRIPE_LIVE_SECRET_KEY??process.env.STRIPE_SECRET_KEY??"";
 const account=process.env.RANKED_GOLF_STRIPE_LIVE_ACCOUNT_ID??"";
 const price=process.env.RANKED_GOLF_STRIPE_LIVE_PRO_MONTHLY_PRICE_ID??"";
 if(!(key.startsWith("sk_live_")||key.startsWith("rk_live_"))||account!=="acct_1TbAtJBV2tK9NNXL"||price!=="price_1TbtBZBV2tK9NNXLLEEYYH15")return null;
 return {live:true,secret,portal,origin:"https://www.playrankedgolf.com",stripe:new Stripe(key),account,price,prices:{[price]:"pro"} as CareerPriceMap};
}

