import { describe, expect, it } from "vitest";
import { DEFAULT_CAMPAIGN, resolveCampaign, CampaignConfigSchema } from "./campaignConfig";
import { DEFAULT_PAGE, fillTokens, resolvePage, PageSchema } from "./campaignPage";
import { PRESETS, applyPreset } from "./campaignPresets";
import { treeWording, tokenVars } from "./campaignView";
import { activeFields, cleanExtra, mergeExtra, missingRequired, resolveIntake, sponsorExtras, DEFAULT_INTAKE, newCustomId } from "./intake";
import { checkDesign } from "./designAssets";
import { imageInfo } from "./imageInfo";

// A 1x1 PNG, resized in the header only, is enough to test the size rules without shipping image files.
function png(w: number, h: number): string {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8); b.write("IHDR", 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20);
  return "data:image/png;base64," + b.toString("base64");
}

describe("the tree page content", () => {
  it("defaults reproduce the 2026 wording through tokens", () => {
    const w = treeWording(DEFAULT_CAMPAIGN);
    expect(w.page.finderTitle).toBe("Find Your Angel");
    expect(w.page.ways[0].title).toBe("Sponsor an Angel");
    expect(w.page.ways[0].text).toContain("a minimum of 3–4 gifts");
    expect(w.page.steps[0].title).toBe("Choose an angel");
    expect(w.page.steps[2].note).toBe(w.dueShort);
    expect(w.page.giftMessages[2]).toContain("These angels are our neighbors");
    expect(w.page.treeTitle).toBe("Our Angel Tree");
  });
  it("follows the child word and gifts-per-child", () => {
    const v = tokenVars({ ...DEFAULT_CAMPAIGN, childWord: "Student", gifts: { ...DEFAULT_CAMPAIGN.gifts, minGifts: "5" } });
    expect(fillTokens("Sponsor {a_child_lc} with {min} items", v)).toBe("Sponsor a student with 5 items");
    expect(fillTokens("keep {unknown}", v)).toBe("keep {unknown}");
  });
  it("falls back to defaults on bad saved page data and keeps show flags", () => {
    expect(resolvePage({ eventLine1: "x".repeat(500) })).toEqual(DEFAULT_PAGE);
    expect(resolvePage({ show: { share: false } }).show.share).toBe(false);
    expect(resolvePage({ show: { share: false } }).show.finder).toBe(true);
    expect(PageSchema.safeParse({ ...DEFAULT_PAGE, waysUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(PageSchema.safeParse({ ...DEFAULT_PAGE, waysUrl: "https://example.org/give" }).success).toBe(true);
    expect(PageSchema.safeParse({ ...DEFAULT_PAGE, waysUrl: "//evil.example" }).success).toBe(false);
  });
});

describe("campaign types", () => {
  it("every type has a complete preset that passes the schema", () => {
    for (const id of ["season", "school", "care", "relief", "food", "custom"]) {
      expect(PRESETS[id]).toBeTruthy();
      const next = applyPreset({ ...DEFAULT_CAMPAIGN, year: 2027 }, id);
      expect(CampaignConfigSchema.safeParse(next).success, id).toBe(true);
      expect(next.type).toBe(id);
    }
  });
  it("applying a type keeps dates, drop-off, sponsors, artwork and custom questions", () => {
    const custom = { id: newCustomId("child", true), label: "Favorite book", kind: "text" as const, options: [], required: false };
    const base = { ...DEFAULT_CAMPAIGN, design: { ornament: 5, scene: 0, logo: 0, banner: 0 }, sponsors: { showOnTree: false, maxPerSponsor: 2 }, intake: { ...DEFAULT_INTAKE, custom: [custom] }, page: { ...DEFAULT_PAGE, show: { ...DEFAULT_PAGE.show, share: false } } };
    const next = applyPreset(base, "school");
    expect(next.dates).toEqual(base.dates);
    expect(next.gifts.dropOffAddress).toBe(base.gifts.dropOffAddress);
    expect(next.sponsors).toEqual(base.sponsors);
    expect(next.design.ornament).toBe(5);
    expect(next.intake.custom).toEqual([custom]);
    expect(next.page.show.share).toBe(false);
    expect(next.childWord).toBe("Student");
  });
  it("old saved campaigns without the new groups still load", () => {
    const c = resolveCampaign({ name: "Old", childWord: "Angel" });
    expect(c.page).toEqual(DEFAULT_PAGE);
    expect(c.intake.fields.socks).toBe("optional");
    expect(c.design.logo).toBe(0);
  });
});

describe("intake", () => {
  const intake = resolveIntake({ fields: { grade: "required", favColor: "off", householdSize: "required" } });
  it("lists only the switched-on fields", () => {
    const ids = activeFields(intake, "child").map((f) => f.id);
    expect(ids).toContain("socks"); expect(ids).toContain("grade"); expect(ids).not.toContain("favColor");
    expect(activeFields(intake, "family").map((f) => f.id)).toContain("householdSize");
  });
  it("keeps only active, clean answers and checks choices", () => {
    expect(cleanExtra({ socks: " M ", grade: "", bogus: "x", underwear: "y".repeat(500) }, intake, "child")).toEqual({ socks: "M", underwear: "y".repeat(300) });
    expect(cleanExtra({ contactPref: "Pigeon" }, intake, "family")).toEqual({});
    expect(cleanExtra({ contactPref: "Text" }, intake, "family")).toEqual({ contactPref: "Text" });
  });
  it("reports the first required answer that is missing", () => {
    expect(missingRequired({}, intake, "child")).toBe("Grade");
    expect(missingRequired({ grade: "3rd" }, intake, "child")).toBeNull();
    expect(missingRequired({}, intake, "family")).toBe("People in the household");
  });
  it("never lets organizer-only answers reach sponsors", () => {
    const cs = newCustomId("child", true), cp = newCustomId("child", false), cf = newCustomId("family", false);
    expect([cs.slice(0, 3), cp.slice(0, 3), cf.slice(0, 3)]).toEqual(["cs_", "cp_", "cf_"]);
    const shown = sponsorExtras({ socks: "M", avoid: "no wool", allergies: "peanuts", grade: "3rd", address: "1 Main St", [cs]: "ok", [cp]: "secret", [cf]: "secret" });
    expect(Object.keys(shown).sort()).toEqual(["avoid", cs, "socks"].sort());
  });
  it("keeps answers for fields that were switched off when editing", () => {
    const off = resolveIntake({ fields: { socks: "off", grade: "optional" } });
    expect(mergeExtra({ socks: "M", grade: "2nd" }, { grade: "" }, off, "child")).toEqual({ socks: "M" });
    expect(mergeExtra({ socks: "M" }, { grade: "4th" }, off, "child")).toEqual({ socks: "M", grade: "4th" });
  });
});

describe("uploaded artwork", () => {
  it("reads real PNG sizes and rejects what the spec forbids", () => {
    const d = png(256, 256);
    expect(imageInfo(new Uint8Array(Buffer.from(d.split(",")[1], "base64")))).toEqual({ type: "image/png", width: 256, height: 256 });
    expect(checkDesign("ornament", d).ok).toBe(true);
    const tiny = checkDesign("ornament", png(40, 40)); expect(tiny.ok).toBe(false); if (!tiny.ok) expect(tiny.error).toMatch(/Too small/);
    const odd = checkDesign("logo", png(300, 1000)); expect(odd.ok).toBe(false);
    expect(checkDesign("banner", png(1600, 400)).ok).toBe(true);
    expect(checkDesign("scene", png(1600, 1000)).ok).toBe(true);
    expect(checkDesign("nope", d).ok).toBe(false);
    expect(checkDesign("ornament", "data:image/svg+xml;base64,PHN2Zz4=").ok).toBe(false);
    expect(checkDesign("ornament", "data:image/png;base64," + Buffer.from("not an image at all, just text").toString("base64")).ok).toBe(false);
  });
});
