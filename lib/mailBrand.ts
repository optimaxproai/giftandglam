import type { CampaignConfig } from "@/lib/campaignConfig";
import { DEFAULT_WORDS, wordsFor, type Words } from "@/lib/words";

/** The organization's own words for a sponsor-facing email. Without one, emails read exactly as the original Gift & Glam drive's did. */
export type MailBrand = { w: Words; org: string; christmas: boolean; verb: string; tagline: string; minGifts: string; brandLabel: string };

export const LEGACY_BRAND: MailBrand = {
  w: DEFAULT_WORDS, org: "Paradigm & Oh MyMy’s Gift & Glam", christmas: true, verb: "adopted", tagline: "10th Annual Holiday Giving Celebration", minGifts: "3–4", brandLabel: "Gift & Glam",
};

export function mailBrand(c: CampaignConfig): MailBrand {
  const w = wordsFor(c);
  if (w.original) return { ...LEGACY_BRAND, w, christmas: c.tradition === "christmas", minGifts: c.gifts.minGifts };
  return { w, org: c.organization || c.programWord, christmas: c.tradition === "christmas", verb: /^adopt/i.test(c.ctaWord) ? "adopted" : "chosen", tagline: c.name, minGifts: c.gifts.minGifts, brandLabel: c.organization || c.programWord };
}
