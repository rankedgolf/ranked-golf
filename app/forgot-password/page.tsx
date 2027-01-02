import "../career/career.css";
import { CareerWordmark } from "../career/CareerShell";
import { sendRecovery } from "../auth/membership";
import { requirePublicSite } from "@/lib/career-staging/auth";


export default async function Page({searchParams}:{searchParams:Promise<{status?:string;error?:string}>}) {
  await requirePublicSite();
  const params = await searchParams;
  return <main className="rg-career rg-access-screen">
    <section className="rg-stat-card w-full max-w-md">
      <CareerWordmark/>
      <p className="rg-kicker mt-6">Ranked Golf · Career Mode</p>
      <h1 className="text-3xl font-bold mt-2">Reset your password</h1>
      <p className="mt-3 rg-muted">Enter your Ranked Golf email. Open the newest link in this browser.</p>
      {params.status==="expired" && <p role="alert">Request a fresh link to continue.</p>}
      {params.status==="busy" && <p role="alert">We couldn’t send the email. Please try again later.</p>}
      {params.status==="sent" ? <p role="status" className="mt-5 font-semibold">Check your inbox. If eligible, you’ll receive a reset link.</p> :
      <form action={sendRecovery} className="mt-5 space-y-4">
        <label className="block font-semibold">Email<input name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-lg border p-3"/></label>
        <button className="rg-primary-button w-full">Send reset link</button>
      </form>}
      <a href="/career" className="mt-5 inline-block underline">Back to sign in</a>
    </section>
  </main>;
}
