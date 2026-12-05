import { NextResponse } from "next/server";
import { z } from "zod";
import { adminUser, platformUser } from "@/lib/auth";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { getCampaign } from "@/lib/campaign";
import { forceSettingsSync } from "@/lib/campaign/index";
import { CampaignConfigSchema, PlatformConfigSchema, nextYear, violatesPlatform } from "@/lib/campaignConfig";

export const dynamic = "force-dynamic";

const Body = z.union([
  z.object({ action: z.undefined().optional(), campaign: CampaignConfigSchema.optional(), platform: PlatformConfigSchema.optional() }),
  z.object({ action: z.literal("accept_terms") }),
  z.object({ action: z.literal("start_next_year") }),
]);

/** Organizers read and save the campaign settings. The platform block is returned and saved only for OptiMaxProAI accounts. */
export async function GET() {
  if (!(await adminUser())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { store } = await getCampaign();
  const unlocked = await settingsUnlocked();
  const cfg = await store.getConfig();
  const isPlatform = !!(await platformUser());
  return NextResponse.json({ campaign: cfg.campaign, platform: unlocked && isPlatform ? cfg.platform : undefined, isPlatform: unlocked && isPlatform });
}

export async function POST(req: Request) {
  const user = await adminUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const unlocked = await settingsUnlocked();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid settings." }, { status: 400 });
  const { store } = await getCampaign();
  const current = await store.getConfig();
  const data = parsed.data;
  if (data.action === "accept_terms") {
    await store.saveCampaignConfig({ ...current.campaign, termsAcceptedBy: user.email, termsAcceptedAt: new Date().toISOString() });
  } else if (data.action === "start_next_year") {
    if (!unlocked) return NextResponse.json({ error: "Enter the settings code first." }, { status: 403 });
    // Keep a record of this campaign (counts and settings), then carry the settings forward one year. Children and sponsors are never copied.
    const all = await store.list();
    await store.addArchive({ year: current.campaign.year, name: current.campaign.name, savedAt: new Date().toISOString(), children: all.filter((c) => c.approved).length, sponsored: all.filter((c) => c.approved && c.status !== "available").length, config: current.campaign });
    await store.saveCampaignConfig(nextYear(current.campaign));
  } else {
    let platform = current.platform;
    if (data.platform) {
      if (!unlocked) return NextResponse.json({ error: "Enter the settings code first." }, { status: 403 });
      if (!(await platformUser())) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
      platform = data.platform;
      await store.savePlatformConfig(platform);
    }
    if (data.campaign) {
      // Locked: only gifts & drop-off, sponsor and message settings can change. Everything else is kept as saved.
      const incoming = unlocked ? data.campaign : { ...current.campaign, gifts: data.campaign.gifts, sponsors: data.campaign.sponsors, messages: data.campaign.messages };
      const problem = violatesPlatform(incoming, platform);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
      await store.saveCampaignConfig({ ...incoming, design: current.campaign.design, termsAcceptedAt: current.campaign.termsAcceptedAt, termsAcceptedBy: current.campaign.termsAcceptedBy });
    }
  }
  forceSettingsSync();
  await getCampaign();
  return NextResponse.json({ ok: true });
}
