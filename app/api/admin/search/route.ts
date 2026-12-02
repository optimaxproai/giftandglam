import { NextResponse } from "next/server";
import { adminUser } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { searchAdmin } from "@/lib/adminSearch";

export const dynamic = "force-dynamic";

/** Organizer-only search for the dashboard. Never public: it returns child names and contact details. */
export async function GET(req: Request) {
  if (!(await adminUser())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q") || "";
  try {
    const c = await getCampaign();
    const [children, offers] = await Promise.all([c.store.list(), c.store.listDonationOffers()]);
    return NextResponse.json(searchAdmin(q, { children, offers }), { headers: { "cache-control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Search isn't available right now." }, { status: 500 });
  }
}
