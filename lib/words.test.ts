import { describe, expect, it } from "vitest";
import { plural, wordsFor, takenLabel, DEFAULT_WORDS } from "./words";
import { DEFAULT_CAMPAIGN } from "./campaignConfig";
import { applyPreset, PRESETS } from "./campaignPresets";
import { tokenVars } from "./campaignView";
import { mailBrand } from "./mailBrand";
import { adoptionEmailHtml } from "./adoptionEmail";
import { adoptionMail } from "./adoptionMail";
import { thankYouMail } from "./doneShopping";
import { applyCampaignToDrive } from "./drive";
import { CampaignConfigSchema, resolveCampaign } from "./campaignConfig";

describe("giver and campaign words", () => {
  it("makes plurals", () => {
    expect(plural("Family")).toBe("Families");
    expect(plural("Angel")).toBe("Angels");
    expect(plural("Wish")).toBe("Wishes");
    expect(plural("Day")).toBe("Days");
  });
  it("keeps the original drive's words by default", () => {
    expect(DEFAULT_WORDS.giver).toBe("Sponsor");
    expect(takenLabel(DEFAULT_WORDS)).toBe("Sponsored");
    expect(tokenVars(DEFAULT_CAMPAIGN).giver).toBe("Sponsor");
    expect(tokenVars(DEFAULT_CAMPAIGN).program).toBe("Virtual Angel Tree");
  });
  it("an older saved campaign without a campaign word still loads", () => {
    const { programWord, ...old } = DEFAULT_CAMPAIGN;
    void programWord;
    expect(resolveCampaign(old).programWord).toBe("Virtual Angel Tree");
  });
  it("the foster-care preset gives its own words and a valid campaign", () => {
    const c = applyPreset(DEFAULT_CAMPAIGN, "agingout");
    expect(c.childWord).toBe("Youth");
    expect(c.sponsorWord).toBe("Supporter");
    expect(c.programWord).toBe("Launch Fund");
    expect(c.type).toBe("agingout");
    expect(CampaignConfigSchema.safeParse(c).success).toBe(true);
    expect(PRESETS.agingout).toBeTruthy();
  });
  const c = { ...DEFAULT_CAMPAIGN, organization: "Hope House", childWord: "Youth", sponsorWord: "Donor", programWord: "Launch Fund", tradition: "none", ctaWord: "Support a Youth", name: "Launch Fund 2027" };
  it("emails use the customer's own words and name, never the original drive's", () => {
    const html = adoptionEmailHtml({ firstName: "Pat", c: { code: "L-001", age: 17, ageMonths: null, gender: "", wants: [], needs: [], faves: [], gifts: [], siblings: [] } as never, link: "https://e.test", brand: mailBrand(c) });
    expect(html).toContain("Hope House");
    expect(html).toContain("Youth L-001");
    expect(html).toContain("Open My Youths checklist");
    expect(html).not.toMatch(/Paradigm &|Christmas|Angel/);
    const w = wordsFor(c);
    expect(w.aGiver).toBe("a Donor");
  });
  it("the thank-you and confirmation emails read the same way", () => {
    applyCampaignToDrive(c);
    const row = { id: "1", no: 1, angel_code: "L-001", first_name: "Sam", family_id: "f", status: "purchased", wants: [], needs: [], faves: [], approved: true } as never;
    const m = thankYouMail({ sponsorName: "Pat Lee", row, items: [], brand: mailBrand(c) });
    expect(m.text + m.html).toContain("Hope House");
    expect(m.text + m.html).not.toMatch(/Paradigm &|Christmas|angel tree/i);
    const a = adoptionMail({ brand: mailBrand(c), sponsorName: "Pat Lee", row, all: [row], link: "https://e.test" });
    expect(a.subject).toContain("Hope House");
    expect(a.text).not.toMatch(/Christmas|Paradigm &/);
  });
});

describe("Gift & Glam keeps its exact original wording", () => {
  it("the original drive is recognized and its email brand is the legacy one", () => {
    const w = wordsFor(DEFAULT_CAMPAIGN);
    expect(w.original).toBe(true);
    const b = mailBrand(DEFAULT_CAMPAIGN);
    expect(b.org).toBe("Paradigm & Oh MyMy’s Gift & Glam");
    expect(b.tagline).toBe("10th Annual Holiday Giving Celebration");
    expect(b.brandLabel).toBe("Gift & Glam");
    expect(b.verb).toBe("adopted");
  });
  it("any other organization gets the generic wording", () => {
    expect(wordsFor({ ...DEFAULT_CAMPAIGN, organization: "Hope House" }).original).toBe(false);
  });
});
