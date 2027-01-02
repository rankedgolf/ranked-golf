// Confirmed sandbox classification. Production requires separate tax advisor/registration review.
export const CAREER_PRO_TAX_CODE="txcd_10103000";
export const CAREER_PRO_TAX_BEHAVIOR="exclusive" as const;
export const CAREER_TAX_CHECKOUT_OPTIONS={
 automatic_tax:{enabled:true},
 // Career always supplies a bound Customer. Collect and save a fresh billing address
 // rather than reuse the customer's previous tax location by accident.
 billing_address_collection:"required",
 customer_update:{address:"auto"},
} as const;

type TaxCatalogPrice={tax_behavior:string|null;product:string|{id:string;tax_code?:string|{id:string}|null;deleted?:unknown;livemode?:boolean}};
export function verifiedCareerTaxCatalog(price:TaxCatalogPrice,settings:{livemode:boolean;status:string},live=false) {
 return settings.livemode===live&&settings.status==="active"&&
 price.tax_behavior===CAREER_PRO_TAX_BEHAVIOR&&typeof price.product!=="string"&&
 price.product.deleted!==true&&price.product.livemode===live&&
 (typeof price.product.tax_code==="object"?price.product.tax_code?.id:price.product.tax_code)===CAREER_PRO_TAX_CODE;
}
