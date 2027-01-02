import {emailSignupReady} from "@/lib/career-staging/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { careerSignupRehearsalEnabled, careerPublicEnabled } from "@/lib/career-staging/config";

import CareerLaunch from "./CareerLaunch";
import "../career-launch.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Career Mode | Ranked Golf",
  robots: { index: true, follow: true },
};
export default async function CareerLaunchPage(){
 if(!careerPublicEnabled())notFound();
 return <CareerLaunch signup={careerSignupRehearsalEnabled()&&await emailSignupReady()} preview={false}/>;
}
