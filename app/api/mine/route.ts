import { mailBrand } from "@/lib/mailBrand";
import { loadConfig } from "@/lib/campaignView";
import { getSponsorStore, saveReviewChecklist } from "@/lib/review-sponsorship";
import { NextResponse } from "next/server";
import { z } from "zod";
import { allow, clientIp } from "@/lib/rateLimit";
import { sendSponsorMail, sponsorLink } from "@/lib/sponsorMail";
import { thankYouMail } from "@/lib/doneShopping";

export const dynamic = "force-dynamic";

const Body = z.object({ token: z.string().regex(/^[a-z0-9]{8,80}$/), childId: z.string().uuid(), action: z.literal("bought") });

/** For 2026 a sponsor may mark their own angel shopping complete; only organizers handle cancellations. */
export async function POST(req: Request) {
  if (!allow(`mine:${clientIp(req)}`, 30, 10 * 60_000)) return NextResponse.json({ error: "Too many tries." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const store = await getSponsorStore();
  const done = await store.mineAction(parsed.data);
  if (!done) return NextResponse.json({ error: "This angel can't be updated." }, { status: 409 });
  await saveReviewChecklist(store, parsed.data.token);
  // mineAction only succeeds on claimed -> purchased, so this thank-you goes out once per angel. Never blocks the action.
  try {
    const sponsor = await store.sponsorByToken(parsed.data.token);
    const row = (await store.list()).find((c) => c.id === parsed.data.childId);
    if (sponsor && row) {
      const items = await store.listGiftItems([row.id]);
      const m = thankYouMail({brand:mailBrand((await loadConfig()).campaign), sponsorName: sponsor.name, row, items, link: sponsorLink(parsed.data.token) });
      const status = await sendSponsorMail(sponsor.email, m.subject, m.text, m.html);
      if (status !== "sent") console.warn(`[done-shopping] thank-you email not sent (${status}) for angel ${row.angel_code}`);
    }
  } catch (e) { console.error("[done-shopping] thank-you email failed", e instanceof Error ? e.message : e); /* best effort: never blocks Done shopping */ }
  return NextResponse.json({ ok: true });
}
