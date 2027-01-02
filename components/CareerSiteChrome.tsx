"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
export default function CareerSiteChrome({active,children}:{active:boolean;children:ReactNode}){
 const path=usePathname();
 return active && (path==="/career"||path.startsWith("/career/"))?null:children;
}
