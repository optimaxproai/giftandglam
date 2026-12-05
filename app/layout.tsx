import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display, Mountains_of_Christmas } from "next/font/google";
import "./globals.css";
import { loadConfig } from "@/lib/campaignView";
import { wordsFor } from "@/lib/words";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });
const christmas = Mountains_of_Christmas({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-christmas", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { campaign } = await loadConfig();
  const w = wordsFor(campaign);
  return {
    title: w.original ? "Virtual Angel Tree" : campaign.programWord,
    description: w.original ? "Choose an angel, shop their wish list, and bless a child this Christmas." : `Choose ${w.aChild.toLowerCase()}, shop their wish list, and ${campaign.heroHeadline.charAt(0).toLowerCase()}${campaign.heroHeadline.slice(1).replace(/\.$/, "")}.`,
    robots: { index: false, follow: false },
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${christmas.variable}`}>
      <body>{children}</body>
    </html>
  );
}
