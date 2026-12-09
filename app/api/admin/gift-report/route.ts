import { NextResponse } from "next/server";
import { adminUser } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { donorNames } from "@/lib/sponsorDisplay";
import { giftReport, giftReportCsv, parseMode, parseScope } from "@/lib/giftReport";

export const dynamic = "force-dynamic";

/** Organizer-only CSV of the gift report. Same filters as the page. */
export async function GET(req: Request) {
  if (!await adminUser()) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const u = new URL(req.url);
  const c = await getCampaign();
  const [all, items, offers] = await Promise.all([c.store.list(), c.store.listGiftItems(), c.store.listDonationOffers()]);
  const csv = giftReportCsv(giftReport({ all, items, donors: donorNames(offers), mode: parseMode(u.searchParams.get("mode") ?? undefined), scope: parseScope(u.searchParams.get("scope") ?? undefined) }));
  return new NextResponse(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="gift-report-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
}
