import { NextResponse } from "next/server";
import { z } from "zod";
import { adminUser, platformUser } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { CampaignConfigSchema, PlatformConfigSchema, violatesPlatform } from "@/lib/campaignConfig";

export const dynamic = "force-dynamic";

const Body = z.object({ campaign: CampaignConfigSchema.optional(), platform: PlatformConfigSchema.optional() });

/** Organizers read and save the campaign settings. The platform block is returned and saved only for OptiMaxProAI accounts. */
export async function GET() {
  if (!(await adminUser())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { store } = await getCampaign();
  const cfg = await store.getConfig();
  const isPlatform = !!(await platformUser());
  return NextResponse.json({ campaign: cfg.campaign, platform: isPlatform ? cfg.platform : undefined, isPlatform });
}

export async function POST(req: Request) {
  if (!(await adminUser())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid settings." }, { status: 400 });
  const { store } = await getCampaign();
  const current = await store.getConfig();
  let platform = current.platform;
  if (parsed.data.platform) {
    if (!(await platformUser())) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
    platform = parsed.data.platform;
    await store.savePlatformConfig(platform);
  }
  if (parsed.data.campaign) {
    const problem = violatesPlatform(parsed.data.campaign, platform);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    await store.saveCampaignConfig(parsed.data.campaign);
  }
  return NextResponse.json({ ok: true });
}
