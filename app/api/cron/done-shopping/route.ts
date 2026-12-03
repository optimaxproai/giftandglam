import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getCampaign } from "@/lib/campaign";
import { dailyDigest, digestActive } from "@/lib/doneShopping";
import { notifyRecipients } from "@/lib/adoptionNotice";
import { sendSponsorMail } from "@/lib/sponsorMail";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = req.headers.get("authorization") || "";
  const want = `Bearer ${secret}`;
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

/** Vercel Cron: ONE daily total to the organizers (never one email per donor), Dec 4-11, 2026. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!digestActive()) return NextResponse.json({ ok: true, skipped: "Outside the daily-total window (Dec 4-11, 2026)." });
  try {
    const store = (await getCampaign()).store;
    const d = dailyDigest({ all: await store.list(), items: await store.listGiftItems(), siteUrl: process.env.NEXT_PUBLIC_SITE_URL });
    const status = await sendSponsorMail(notifyRecipients(), d.subject, d.text, d.html);
    return NextResponse.json({ ok: status === "sent", status });
  } catch {
    return NextResponse.json({ error: "Daily total failed." }, { status: 500 });
  }
}
