import { wordsFor } from "@/lib/words";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSponsorStore } from "@/lib/review-sponsorship";
import { allow, clientIp } from "@/lib/rateLimit";
import { adoptionMail } from "@/lib/adoptionMail";
import { mailBrand } from "@/lib/mailBrand";
import { loadConfig } from "@/lib/campaignView";
import { sendSponsorMail, sponsorLink } from "@/lib/sponsorMail";

export const dynamic = "force-dynamic";
const Body = z.object({ token: z.string().regex(/^[a-z0-9]{8,80}$/i), angel: z.string().trim().max(32) });

/**
 * "Email me this list": re-sends one adopted angel's gift list to the email address the sponsor
 * already gave us. The address is never taken from the request, so this can't be used to mail anyone else.
 */
export async function POST(req: Request) {
  if (!allow(`mine-email:${clientIp(req)}`, 10, 15 * 60_000)) return NextResponse.json({ error: "Please wait a few minutes and try again." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Something went wrong. Please refresh and try again." }, { status: 400 });
  if (!allow(`mine-email-token:${p.data.token}`, 3, 10 * 60_000)) return NextResponse.json({ error: "We just sent that. Check your inbox and spam folder, or try again in a few minutes." }, { status: 429 });
  try {
    const store = await getSponsorStore();
    const sponsor = await store.sponsorByToken(p.data.token);
    if (!sponsor) return NextResponse.json({ error: `Your link wasn't recognized. Please reopen your private My ${wordsFor((await loadConfig()).campaign).children} link.` }, { status: 404 });
    const all = await store.list();
    const row = all.find((c) => c.sponsor_id === sponsor.id && c.angel_code === p.data.angel);
    const link = sponsorLink(p.data.token);
    if (!row || !link) return NextResponse.json({ error: "We couldn't find that angel on your account." }, { status: 404 });
    const m = adoptionMail({brand:mailBrand((await loadConfig()).campaign), sponsorName: sponsor.name, row, all, link });
    const status = await sendSponsorMail(sponsor.email, m.subject, m.text, m.html);
    if (status === "unavailable") return NextResponse.json({ error: "Email isn't available right now. Use Download gift list or Print instead, or contact the organizer." }, { status: 503 });
    return NextResponse.json({ ok: true, status });
  } catch {
    return NextResponse.json({ error: "We couldn't send that. Please try again." }, { status: 500 });
  }
}
