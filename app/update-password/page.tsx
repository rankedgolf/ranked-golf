import "../career/career.css";
import { CareerWordmark } from "../career/CareerShell";
import { changePassword } from "../auth/membership";
import { recoveryClient } from "@/lib/career-staging/auth";
import { redirect } from "next/navigation";

export default async function Page({searchParams}:{searchParams:Promise<{status?:string;error?:string}>}) {
  if (!await recoveryClient()) redirect("/forgot-password?status=expired");
  const params = await searchParams;
  return <main className="rg-career rg-access-screen">
    <section className="rg-stat-card w-full max-w-md">
      <CareerWordmark/>
      <p className="rg-kicker mt-6">Ranked Golf · Career Mode</p>
      <h1 className="text-3xl font-bold mt-2">Choose a new password</h1>
      <p className="mt-3 rg-muted">Use 12–128 characters. Choose a password unique to Ranked Golf.</p>
      {params.error && <p role="alert">{params.error==="mismatch"?"Enter the same password twice.":"Couldn’t save that password. Try a different one or request a new link."}</p>}
      <form action={changePassword} className="mt-5 space-y-4">
        {["password","confirm"].map(name=><label className="block font-semibold" key={name}>{name==="password"?"New password":"Confirm password"}
          <input className="mt-2 w-full rounded-lg border p-3" required type="password" autoComplete="new-password" name={name} minLength={12} maxLength={128}/>
        </label>)}
        <button className="rg-primary-button w-full">Save new password</button>
      </form>
      <a href="/career" className="mt-5 inline-block underline">Back to sign in</a>
    </section>
  </main>;
}
