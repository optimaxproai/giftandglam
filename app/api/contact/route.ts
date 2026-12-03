import { NextResponse } from "next/server";
import { notifyRecipients } from "@/lib/adoptionNotice";
import { ContactBody, contactEmail } from "@/lib/contactMessage";
import { allow, clientIp } from "@/lib/rateLimit";
import { sendSponsorMail } from "@/lib/sponsorMail";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!allow(`contact:${clientIp(req)}`, 5, 15 * 60_000)) return NextResponse.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
  const p = ContactBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message || "Please check the form." }, { status: 400 });
  // A filled honeypot is a bot. Pretend it worked so it learns nothing.
  if (p.data.website) return NextResponse.json({ ok: true });
  const { subject, text } = contactEmail(p.data);
  const status = await sendSponsorMail(notifyRecipients(), subject, text, undefined, p.data.email);
  if (status === "unavailable") return NextResponse.json({ error: "We couldn't send your message right now. Please email paradigmgiftdrive@gmail.com or call 404-228-0650." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
