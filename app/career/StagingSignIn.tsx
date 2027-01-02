"use client";
import { useState, type ReactNode, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { PRODUCTION_ORIGIN } from "@/lib/career-staging/config";

export function StagingSignIn({children,action,signup}:{
  children:ReactNode;action:(data:FormData)=>Promise<void>;signup:boolean
}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    if(process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")!==PRODUCTION_ORIGIN){
      setMessage("Sign-in is unavailable.");return;
    }
    const form=new FormData(e.currentTarget);
    setBusy(true);setMessage("");
    try{
      const {data,error}=await createClient().auth.signInWithPassword({
        email:String(form.get("email")??"").trim(),password:String(form.get("password")??"")
      });
      if(!error && data.session){
        // Reload to let the server independently verify the session and entitlement.
        window.location.replace("/career");return;
      }
      setMessage(error?.status===429?"Please wait a few minutes before trying again.":
        error?.code==="invalid_credentials"?"Check your email and password.":
        "Sign-in is temporarily unavailable. Try again shortly.");
    }catch{setMessage("Could not connect. Please try again.");}
    setBusy(false);
  }
  return <form className="mt-6 space-y-4" action={action} onSubmit={signup?undefined:login} aria-busy={busy}>
    <fieldset disabled={busy} className="space-y-4">{children}</fieldset>
    {busy&&<p role="status">Signing in…</p>}
    {message&&<p role="alert" className="text-red-800">{message}</p>}
  </form>
}
