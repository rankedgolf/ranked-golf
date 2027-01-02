import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import CareerSiteChrome from "@/components/CareerSiteChrome";
import { careerPublicEnabled, careerArchiveRehearsalEnabled } from "@/lib/career-staging/config";
import Navbar from "@/components/Navbar";
import Footer from "@/app/components/Footer";
import "leaflet/dist/leaflet.css";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.playrankedgolf.com"),
  title: "Ranked Golf | Career Mode",
  description: "Track outdoor rounds, simulator golf and practice in one career.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CareerSiteChrome active={careerPublicEnabled()}><Navbar careerEnabled={careerPublicEnabled()} archiveEnabled={careerArchiveRehearsalEnabled()} /></CareerSiteChrome>

        {children}

        <CareerSiteChrome active={careerPublicEnabled()}><Footer /></CareerSiteChrome>

        {careerPublicEnabled() && <>
<Analytics />
        <SpeedInsights />

        
</>}
      </body>
    </html>
  );
}
