import { DEFAULT_CAMPAIGN, type CampaignConfig } from "@/lib/campaignConfig";
import { CAMPAIGN_SHARE_MESSAGE, campaignUrl, shareMessageFor } from "@/lib/campaignShare";
import { driveFor } from "@/lib/drive";
import { wordsFor } from "@/lib/words";

/** Props for the Share box. The original drive keeps its flyer and message; every other customer gets text from their own settings and no flyer. */
export function shareProps(c: CampaignConfig) {
  const original = c.organization === DEFAULT_CAMPAIGN.organization;
  const w = wordsFor(c);
  return {
    message: original ? CAMPAIGN_SHARE_MESSAGE : shareMessageFor(c, driveFor(c).returnByLabel),
    url: campaignUrl(), title: original ? "Gift & Glam Virtual Angel Tree" : c.programWord, flyer: original,
    heading: c.tradition === "christmas" ? "Share the Joy" : "Spread the word",
    blurb: c.tradition === "christmas" ? `Invite friends and family to make Christmas brighter for another ${w.childLc}.` : `Invite friends and family to support another ${w.childLc}.`,
  };
}
