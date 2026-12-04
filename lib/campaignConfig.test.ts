import { describe, expect, it } from "vitest";
import { CampaignConfigSchema, DEFAULT_CAMPAIGN, DEFAULT_PLATFORM, allowedChoices, dayLabel, paletteCss, resolveCampaign, resolvePlatform, violatesPlatform } from "./campaignConfig";
import { treeWording } from "./campaignView";

describe("campaign settings", () => {
  it("defaults are valid and keep the 2026 look", () => {
    expect(CampaignConfigSchema.safeParse(DEFAULT_CAMPAIGN).success).toBe(true);
    expect(paletteCss("evergreen")).toBe("");
    const w = treeWording(DEFAULT_CAMPAIGN);
    expect(w.dueShort).toBe("Dec 10");
    expect(w.eventLong).toBe("December 12");
    expect(w.childWord).toBe("Angel");
  });
  it("fills missing fields and falls back to defaults on bad saved data", () => {
    expect(resolveCampaign({ name: "Spring Drive" }).childWord).toBe("Angel");
    expect(resolveCampaign({ name: "x", motif: "nope" })).toEqual(DEFAULT_CAMPAIGN);
    expect(resolvePlatform({ features: { aiHelpers: true } }).features.moreArtwork).toBe(false);
  });
  it("only lets organizers pick ready campaign types and artwork unless the platform allows more", () => {
    expect(allowedChoices(DEFAULT_PLATFORM).motifs).toEqual(["tree", "gift", "star"]);
    expect(violatesPlatform({ ...DEFAULT_CAMPAIGN, motif: "lantern" }, DEFAULT_PLATFORM)).toMatch(/artwork/);
    expect(violatesPlatform({ ...DEFAULT_CAMPAIGN, type: "care" }, DEFAULT_PLATFORM)).toMatch(/type/);
    const open = { ...DEFAULT_PLATFORM, features: { ...DEFAULT_PLATFORM.features, moreArtwork: true, moreCampaignTypes: true } };
    expect(violatesPlatform({ ...DEFAULT_CAMPAIGN, motif: "lantern", type: "care" }, open)).toBeNull();
  });
  it("formats dates and rejects a bad date", () => {
    expect(dayLabel("2027-12-10")).toBe("Dec 10");
    expect(dayLabel("")).toBeNull();
    expect(CampaignConfigSchema.safeParse({ ...DEFAULT_CAMPAIGN, dates: { ...DEFAULT_CAMPAIGN.dates, giftsDue: "12/10" } }).success).toBe(false);
  });
});
