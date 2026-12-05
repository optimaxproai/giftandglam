import { NextResponse } from "next/server";
import { z } from "zod";
import { platformUser, staffUser } from "@/lib/auth";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { getCampaign } from "@/lib/campaign";
import { forceSettingsSync } from "@/lib/campaign/index";
import { hasChanges, lockedPartsEqual, publishDraft, saveToDraft, workingCopy } from "@/lib/campaignDraft";
import { CampaignConfigSchema, PlatformConfigSchema, goLiveChecks, nextYear, violatesPlatform } from "@/lib/campaignConfig";

export const dynamic = "force-dynamic";

const Body = z.union([
  z.object({ action: z.undefined().optional(), campaign: CampaignConfigSchema.optional(), platform: PlatformConfigSchema.optional() }),
  z.object({ action: z.literal("accept_terms") }),
  z.object({ action: z.literal("start_next_year") }),
  z.object({ action: z.literal("publish") }),
  z.object({ action: z.literal("discard_draft") }),
]);

/** Organizers read and save the campaign settings. The platform block is returned and saved only for OptiMaxProAI accounts. */
export async function GET() {
  if (!(await staffUser("config"))) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { store } = await getCampaign();
  const unlocked = await settingsUnlocked();
  const cfg = await store.getConfig();
  const work = await workingCopy(store);
  const isPlatform = !!(await platformUser());
  return NextResponse.json({ campaign: work.campaign, live: cfg.campaign, hasDraft: !!work.draft && hasChanges(work.live, work.campaign), platform: unlocked && isPlatform ? cfg.platform : undefined, isPlatform: unlocked && isPlatform });
}

export async function POST(req: Request) {
  const user = await staffUser("config");
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const unlocked = await settingsUnlocked();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid settings." }, { status: 400 });
  const { store } = await getCampaign();
  const current = await store.getConfig();
  const work = await workingCopy(store);
  const data = parsed.data;
  // Confirming responsibility and starting a new year are the church's decisions. The OptiMaxProAI assistant can set up and publish, never these.
  if ((data.action === "accept_terms" || data.action === "start_next_year") && user.role !== "organizer") return NextResponse.json({ error: "Only the church organizer can do that." }, { status: 403 });
  if (data.action === "accept_terms") {
    // Accepting the terms is a fact about the owner, not a design choice, so it applies to live and to any draft at once.
    const stamp = { termsAcceptedBy: user.email, termsAcceptedAt: new Date().toISOString() };
    await store.saveCampaignConfig({ ...current.campaign, ...stamp });
    if (work.draft) await store.saveDraft({ ...work.draft.campaign, ...stamp }, work.draft.savedBy);
  } else if (data.action === "discard_draft") {
    await store.clearDraft();
  } else if (data.action === "publish") {
    if (!work.draft) return NextResponse.json({ error: "There are no unpublished changes." }, { status: 409 });
    // Changes to the campaign itself need the code, exactly as editing them did. Gifts, sponsor and message changes do not.
    if (!unlocked && !lockedPartsEqual(work.live, work.draft.campaign)) return NextResponse.json({ error: "Enter the settings code to make these changes live." }, { status: 403 });
    // Going live needs only the essentials (name, gifts-due date, a way to return gifts, the responsibility confirmation).
    const confirmed = { ...work.draft.campaign, termsAcceptedAt: current.campaign.termsAcceptedAt || work.draft.campaign.termsAcceptedAt };
    const unmet = goLiveChecks(confirmed, current.platform, { organizers: 0, approvedChildren: 0 }).filter((k) => k.required && !k.ok);
    if (unmet.length) return NextResponse.json({ error: `Finish these first: ${unmet.map((k) => k.label).join("; ")}.` }, { status: 409 });
    const problem = violatesPlatform(work.draft.campaign, current.platform);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    await publishDraft(store);
  } else if (data.action === "start_next_year") {
    if (!unlocked) return NextResponse.json({ error: "Enter the settings code first." }, { status: 403 });
    if (work.draft && hasChanges(work.live, work.draft.campaign)) return NextResponse.json({ error: "You have changes that are not live yet. Make them live or discard them first." }, { status: 409 });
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
      // Locked: only gifts & drop-off, sponsor and message settings can change. Everything else is kept as it is in the draft.
      // Saving never touches the live site: it only writes the draft.
      const incoming = unlocked ? data.campaign : { ...work.campaign, gifts: data.campaign.gifts, sponsors: data.campaign.sponsors, messages: data.campaign.messages };
      const problem = violatesPlatform(incoming, platform);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
      await saveToDraft(store, incoming, user.email);
    }
  }
  forceSettingsSync();
  await getCampaign();
  return NextResponse.json({ ok: true });
}
