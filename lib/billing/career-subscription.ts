// Pure projection; no network access or trust in client-supplied tier names.
export type CareerPriceMap=Readonly<Record<string,"pro"|"competitive">>;
const statuses=new Set(["incomplete","incomplete_expired","trialing","active","past_due","canceled","unpaid","paused"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type PriceItem={price:{id:string};current_period_end:number};
export type CareerSubscription={
 id:string;customer:string|{id:string};livemode:boolean;status:string;
 metadata:Record<string,string>;items:{data:PriceItem[];has_more:boolean};trial_end:number|null;
};
export function subscriptionSnapshot(sub:CareerSubscription,prices:CareerPriceMap,account:string,event:string,observed:string,live=false){
 if(sub.livemode!==live||sub.metadata.rg_scope!=="career-v1"||!uuid.test(sub.metadata.user_id??"")||
    !statuses.has(sub.status)||sub.items.has_more||sub.items.data.length!==1||!/^acct_[a-zA-Z0-9]+$/.test(account)||
    !/^evt_[a-zA-Z0-9]+$/.test(event)||!/^sub_[a-zA-Z0-9]+$/.test(sub.id))
  throw new Error("Unreconciled subscription");
 const item=sub.items.data[0];
 if(!Object.hasOwn(prices,item.price.id)||!Number.isSafeInteger(item.current_period_end)||item.current_period_end<=0)
  throw new Error("Unapproved subscription price or billing period");
 // Trial access may never extend beyond the trusted trial end. Canceled/paused/past-due rows
 // retain their billing history but do not independently grant access.
 const end=sub.status==="trialing"&&sub.trial_end!==null?Math.min(item.current_period_end,sub.trial_end):item.current_period_end;
 const customer=typeof sub.customer==="string"?sub.customer:sub.customer.id;
 if(!/^cus_[a-zA-Z0-9]+$/.test(customer)||!Number.isSafeInteger(end)||end<=0||!Number.isFinite(Date.parse(observed)))
  throw new Error("Invalid billing identity");
 return {account_id:account,live,event_key:event,sub_id:sub.id,cust_id:customer,member:sub.metadata.user_id,
  price:item.price.id,sub_status:sub.status,ends_at:new Date(end*1000).toISOString(),observed};
}

/** Do not provision a paid active subscription based on status alone. Await a settled invoice. */
export function verifiedPaymentStatus(status:string,invoiceStatus:string|null):string {
 return status==="active"&&invoiceStatus!=="paid"?"past_due":status;
}
