import "server-only";
import {supabaseAdmin} from "@/lib/supabase/admin";
import {careerBillingConfig} from "./career-config";
type BillingConfig=NonNullable<ReturnType<typeof careerBillingConfig>>;
type BillingOwner={id:string;email?:string};
export async function boundCustomer(cfg:BillingConfig,owner:BillingOwner,create:boolean):Promise<string|null>{
 const account=await cfg.stripe.accounts.retrieve(null);
 if(account.id!==cfg.account)throw new Error("Billing account mismatch");
 const args={account_id:cfg.account,live:cfg.live,member:owner.id};
 const lookup=await supabaseAdmin.rpc("rg_release_get_billing_customer",args);
 if(lookup.error)throw new Error("Customer lookup unavailable");
 if(lookup.data){
  const customer=await cfg.stripe.customers.retrieve(lookup.data);
  if(customer.deleted||customer.livemode!==cfg.live||customer.metadata.rg_scope!=="career-v1"||customer.metadata.user_id!==owner.id)throw new Error("Customer identity mismatch");
  return customer.id;
 }
 if(!create)return null;
 const customer=await cfg.stripe.customers.create({email:owner.email,metadata:{rg_scope:"career-v1",user_id:owner.id}},
  {idempotencyKey:"rg-career-customer-v1-"+owner.id});
 if(customer.livemode!==cfg.live)throw new Error("Wrong billing mode");
 const bound=await supabaseAdmin.rpc("rg_release_bind_billing_customer",{...args,cust_id:customer.id});
 if(bound.error||bound.data!==customer.id)throw new Error("Customer binding unavailable");
 return customer.id;
}
