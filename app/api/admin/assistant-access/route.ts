import { NextResponse } from "next/server";
import { z } from "zod";
import { adminUser } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";

export const dynamic = "force-dynamic";

/**
 * The church decides whether OptiMaxProAI's assistant may help with families (managed services). Organizers only: this route
 * deliberately uses adminUser(), so an assistant can never switch their own access on. Off by default, revocable at any time.
 */
export async function POST(req: Request) {
  const user = await adminUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const parsed = z.object({ families: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { store } = await getCampaign();
  const next = { families: parsed.data.families, grantedBy: user.email, grantedAt: new Date().toISOString() };
  await store.saveAssistantAccess(next);
  return NextResponse.json({ ok: true, ...next });
}
