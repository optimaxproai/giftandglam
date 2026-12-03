import { NextResponse } from "next/server";
import { z } from "zod";
import { adminUser } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { DonationOfferSchema } from "@/lib/donations";

export const dynamic = "force-dynamic";

/** Organizers correct a donor's own details (name, email, purpose, amount, method, details). */
export async function POST(req: Request) {
  if (!(await adminUser())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const p = z.object({ id: z.string().uuid() }).and(DonationOfferSchema).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message || "Check the donor details." }, { status: 400 });
  const { id, ...input } = p.data;
  try {
    if (!(await (await getCampaign()).store.editDonationOffer(id, input))) return NextResponse.json({ error: "Donation not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save. Try again." }, { status: 500 });
  }
}
