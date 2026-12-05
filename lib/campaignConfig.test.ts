import { describe, expect, it } from "vitest";
import { CampaignConfigSchema, DEFAULT_CAMPAIGN, DEFAULT_PLATFORM, allowedChoices, dayLabel, paletteCss, resolveCampaign, resolvePlatform, violatesPlatform } from "./campaignConfig";
import { applyCampaignToDrive, DRIVE, giftDropOff } from "./drive";
import { goLiveChecks, nextYear, readyToGoLive, returnReady } from "./campaignConfig";
import { treeWording } from "./campaignView";

describe("campaign settings", () => {
  it("defaults are valid and keep the 2026 look", () => {
    expect(CampaignConfigSchema.safeParse(DEFAULT_CAMPAIGN).success).toBe(true);
    expect(paletteCss("evergreen")).toBe("");
    const w = treeWording(DEFAULT_CAMPAIGN);
    expect(w.dueShort).toBe("Dec 10");
    expect(w.eventLong).toBe("December 12th");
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
    expect(violatesPlatform({ ...DEFAULT_CAMPAIGN, type: "care" }, DEFAULT_PLATFORM)).toBeNull(); // every campaign type is open
    const open = { ...DEFAULT_PLATFORM, features: { ...DEFAULT_PLATFORM.features, moreArtwork: true, moreCampaignTypes: true } };
    expect(violatesPlatform({ ...DEFAULT_CAMPAIGN, motif: "lantern", type: "care" }, open)).toBeNull();
  });
  it("formats dates and rejects a bad date", () => {
    expect(dayLabel("2027-12-10")).toBe("Dec 10");
    expect(dayLabel("")).toBeNull();
    expect(CampaignConfigSchema.safeParse({ ...DEFAULT_CAMPAIGN, dates: { ...DEFAULT_CAMPAIGN.dates, giftsDue: "12/10" } }).success).toBe(false);
  });
  it("leaves DRIVE exactly as written when settings are the defaults, and follows edits", () => {
    const before = { inline: DRIVE.dropOffInline, hint: DRIVE.giftSuggestion, due: DRIVE.returnBy.getTime(), long: DRIVE.returnByLong };
    applyCampaignToDrive(DEFAULT_CAMPAIGN);
    expect(DRIVE.dropOffInline).toBe(before.inline);
    expect(DRIVE.giftSuggestion).toBe(before.hint);
    expect(DRIVE.returnBy.getTime()).toBe(before.due);
    expect(DRIVE.returnByLong).toBe(before.long);
    applyCampaignToDrive({ ...DEFAULT_CAMPAIGN, dates: { ...DEFAULT_CAMPAIGN.dates, giftsDue: "2027-12-10" }, gifts: { ...DEFAULT_CAMPAIGN.gifts, dropOffLocation: "Community Hall", minGifts: "4" } });
    expect(DRIVE.returnByLabel).toBe("Dec 10");
    expect(DRIVE.returnBy.toISOString()).toBe("2027-12-11T04:59:59.000Z");
    expect(giftDropOff()).toContain("Community Hall");
    expect(DRIVE.giftSuggestion).toContain("minimum of 4");
    applyCampaignToDrive(DEFAULT_CAMPAIGN);
  });
  it("moves a campaign to next year without carrying over terms acceptance", () => {
    const n = nextYear({ ...DEFAULT_CAMPAIGN, termsAcceptedAt: "2026-11-01", termsAcceptedBy: "a@b.co" });
    expect(n.year).toBe(2027);
    expect(n.name).toBe("Christmas Gift Drive 2027");
    expect(n.dates.giftsDue).toBe("2027-12-10");
    expect(n.termsAcceptedAt).toBe("");
  });
  it("go-live requires only the essentials", () => {
    const ok = goLiveChecks({ ...DEFAULT_CAMPAIGN, termsAcceptedAt: "now" }, DEFAULT_PLATFORM, { organizers: 1, approvedChildren: 0 });
    expect(readyToGoLive(ok)).toBe(true); // one organizer and no children yet must not block going live
    expect(ok.filter((c) => !c.ok).every((c) => !c.required)).toBe(true);
    const bad = goLiveChecks(DEFAULT_CAMPAIGN, DEFAULT_PLATFORM, { organizers: 1, approvedChildren: 0 });
    expect(readyToGoLive(bad)).toBe(false);
    expect(bad.filter((c) => c.required && !c.ok).map((c) => c.label)).toEqual(["Responsibility confirmed (privacy policy and terms)"]);
  });
  it("needs drop-off hours, and a mail-in address only when mailing", () => {
    const g = DEFAULT_CAMPAIGN.gifts;
    expect(returnReady(g)).toBe(true);
    expect(returnReady({ ...g, returnMethod: "dropoff", dropOffHours: "" })).toBe(false);
    expect(returnReady({ ...g, returnMethod: "mail", dropOffHours: "" })).toBe(true); // hours are not needed when only mailing
    expect(returnReady({ ...g, returnMethod: "mail", mailAddress: "" })).toBe(false);
    expect(returnReady({ ...g, returnMethod: "mail", shipBy: "" })).toBe(false);
    expect(returnReady({ ...g, returnMethod: "both", mailAddress: "" })).toBe(false);
  });
  it("an older saved campaign without the mail-in fields still loads, as before", () => {
    const old = { ...DEFAULT_CAMPAIGN, gifts: { dropOffLocation: "Hall", dropOffAddress: "1 Main", dropOffHours: "9-5", dropOffInstructions: "", minGifts: "3" } };
    expect(resolveCampaign(old).gifts.returnMethod).toBe("both");
  });

});
