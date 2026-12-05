import type { CampaignStore, DraftRow } from "./campaign/store";
import type { CampaignConfig } from "./campaignConfig";
import { DESIGN_KINDS } from "./designAssets";

/**
 * Drafts. The organizer edits a draft; the public pages only ever read the live settings. Making the draft live
 * copies it over the live settings (and its artwork over the live artwork) in one step, then the draft is gone
 * until the next edit starts a new one from what is live.
 */

/** What the settings screen edits: the draft if there is one, otherwise what is live. */
export async function workingCopy(store: CampaignStore): Promise<{ campaign: CampaignConfig; live: CampaignConfig; draft: DraftRow | null }> {
  const [{ campaign: live }, draft] = await Promise.all([store.getConfig(), store.getDraft()]);
  return { campaign: draft?.campaign ?? live, live, draft };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** True when the draft differs from live. A draft identical to live is not worth previewing or publishing. */
export function hasChanges(live: CampaignConfig, draft: CampaignConfig): boolean {
  return !same(live, draft);
}

/** The parts an organizer may change without the settings code (gifts & drop-off, sponsors, messages). Everything else needs the code. */
export function lockedPartsEqual(a: CampaignConfig, b: CampaignConfig): boolean {
  const strip = (c: CampaignConfig) => ({ ...c, gifts: null, sponsors: null, messages: null });
  return same(strip(a), strip(b));
}

const ART_LABEL: Record<string, string> = { ornament: "Ornament artwork", scene: "Tree background", logo: "Logo", banner: "Banner" };

/** Plain-English list of what is different, for the preview page. */
export function describeChanges(live: CampaignConfig, draft: CampaignConfig): string[] {
  const out: string[] = [];
  const diff = (label: string, ...keys: (keyof CampaignConfig)[]) => { if (keys.some((k) => !same(live[k], draft[k]))) out.push(label); };
  diff("Campaign type, name, year, organization, headline or thank-you message", "type", "name", "year", "organization", "heroHeadline", "welcome");
  diff("Key dates", "dates");
  diff("Artwork style, words or greeting", "motif", "tradition", "greeting", "childWord", "sponsorWord", "ctaWord");
  diff("Colors", "palette");
  diff("Gifts and drop-off", "gifts");
  diff("Sponsor and notification settings", "sponsors", "messages");
  const { show: ls, ...lp } = live.page, { show: ds, ...dp } = draft.page;
  if (!same(lp, dp)) out.push("Words on The Tree page");
  if (!same(ls, ds)) out.push("Sections shown or hidden on The Tree page");
  diff("Intake form questions", "intake");
  for (const k of DESIGN_KINDS) if (live.design[k] !== draft.design[k]) out.push(`${ART_LABEL[k]} ${draft.design[k] ? (live.design[k] ? "replaced" : "added") : "removed"}`);
  return out;
}

/** Save the organizer's changes into the draft. Artwork versions and terms acceptance are owned by the server, never the browser. */
export async function saveToDraft(store: CampaignStore, incoming: CampaignConfig, savedBy: string): Promise<void> {
  const { campaign: current, live } = await workingCopy(store);
  await store.saveDraft({ ...incoming, design: current.design, termsAcceptedAt: live.termsAcceptedAt, termsAcceptedBy: live.termsAcceptedBy }, savedBy);
}

/** Publish: draft artwork and settings become live, and the draft is cleared. Returns false when there is no draft. */
export async function publishDraft(store: CampaignStore): Promise<boolean> {
  const { live, draft } = await workingCopy(store);
  if (!draft) return false;
  for (const kind of DESIGN_KINDS) {
    if (draft.campaign.design[kind] === live.design[kind]) continue; // artwork unchanged: live copy stays
    if (!draft.campaign.design[kind]) await store.saveDesignAsset(kind, null);
    else {
      const asset = await store.draftDesignAsset(kind);
      if (asset) await store.saveDesignAsset(kind, asset);
    }
  }
  await store.saveCampaignConfig({ ...draft.campaign, termsAcceptedAt: live.termsAcceptedAt, termsAcceptedBy: live.termsAcceptedBy });
  await store.clearDraft();
  return true;
}
