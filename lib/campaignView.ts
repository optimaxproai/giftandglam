import { getCampaign } from "@/lib/campaign";
import { DEFAULT_CAMPAIGN, DEFAULT_PLATFORM, dayLabel, type CampaignConfig, type PlatformConfig } from "@/lib/campaignConfig";
import { DRIVE } from "@/lib/drive";

/** The saved settings, or the 2026 defaults if the database can't be reached, so a public page never fails over settings. */
export async function loadConfig(): Promise<{ campaign: CampaignConfig; platform: PlatformConfig }> {
  try {
    return await (await getCampaign()).store.getConfig();
  } catch {
    return { campaign: DEFAULT_CAMPAIGN, platform: DEFAULT_PLATFORM };
  }
}

/** What the public tree needs from the settings. Plain data, safe to hand to a client component. */
export type TreeWording = {
  headline: string; childWord: string; ctaWord: string; motif: string;
  dueShort: string; dueLong: string; eventShort: string; eventLong: string;
};
export function treeWording(c: CampaignConfig): TreeWording {
  return {
    headline: c.heroHeadline, childWord: c.childWord, ctaWord: c.ctaWord, motif: c.motif,
    dueShort: dayLabel(c.dates.giftsDue) ?? DRIVE.returnByLabel, dueLong: dayLabel(c.dates.giftsDue, true) ?? DRIVE.returnByLong,
    eventShort: dayLabel(c.dates.eventDay) ?? DRIVE.giveawayLabel, eventLong: dayLabel(c.dates.eventDay, true) ?? DRIVE.giveawayLong,
  };
}
