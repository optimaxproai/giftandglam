import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getCampaign } from "@/lib/campaign";
import { progressReport, reportActive } from "@/lib/progressReport";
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

/** Vercel Cron calls this every 3 days (vercel.json) with the CRON_SECRET bearer token. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!reportActive()) return NextResponse.json({ ok: true, skipped: "Outside the report window (Dec 1-11, 2027)." });
  try {
    const store = (await getCampaign()).store;
    const all = await store.list();
    const items = await store.listGiftItems();
    const r = progressReport({ all, items });
    const status = await sendSponsorMail(notifyRecipients(), r.subject, r.text, r.html);
    return NextResponse.json({ ok: status === "sent", status });
  } catch {
    return NextResponse.json({ error: "Report failed." }, { status: 500 });
  }
}
