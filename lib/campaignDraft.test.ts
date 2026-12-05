import { describe, expect, it } from "vitest";
import { createMemoryStore, emptyState } from "./campaign/store";
import { DEFAULT_CAMPAIGN } from "./campaignConfig";
import { describeChanges, hasChanges, lockedPartsEqual, publishDraft, saveToDraft, workingCopy } from "./campaignDraft";
import { driveFor, DRIVE } from "./drive";
import { treeWording } from "./campaignView";

const store = () => createMemoryStore(emptyState());
const edit = (n: string) => ({ ...DEFAULT_CAMPAIGN, name: n });

describe("drafts", () => {
  it("saving writes the draft only; the live settings do not change until publish", async () => {
    const s = store();
    await saveToDraft(s, edit("Spring Drive"), "a@x.org");
    expect((await s.getConfig()).campaign.name).toBe(DEFAULT_CAMPAIGN.name);
    expect((await workingCopy(s)).campaign.name).toBe("Spring Drive");
    expect(await publishDraft(s)).toBe(true);
    expect((await s.getConfig()).campaign.name).toBe("Spring Drive");
    expect(await s.getDraft()).toBeNull();
  });
  it("editing again after going live starts a new draft from what is live, still not live", async () => {
    const s = store();
    await saveToDraft(s, edit("One"), "a@x.org"); await publishDraft(s);
    await saveToDraft(s, edit("Two"), "a@x.org");
    expect((await s.getConfig()).campaign.name).toBe("One");
    expect((await workingCopy(s)).campaign.name).toBe("Two");
  });
  it("publish with no draft does nothing", async () => { expect(await publishDraft(store())).toBe(false); });
  it("the browser cannot choose artwork versions or terms acceptance", async () => {
    const s = store();
    await saveToDraft(s, { ...edit("X"), design: { ornament: 99, scene: 0, logo: 0, banner: 0 }, termsAcceptedBy: "me", termsAcceptedAt: "now" }, "a@x.org");
    const d = (await s.getDraft())!.campaign;
    expect(d.design.ornament).toBe(0);
    expect(d.termsAcceptedAt).toBe("");
  });
  it("draft artwork replaces live artwork only on publish, and removal also waits", async () => {
    const s = store();
    await s.saveDesignAsset("ornament", { type: "image/png", data: "bGl2ZQ==" });
    await s.saveCampaignConfig({ ...DEFAULT_CAMPAIGN, design: { ...DEFAULT_CAMPAIGN.design, ornament: 5 } });
    // upload a new ornament into the draft
    const w = await workingCopy(s);
    await s.saveDraftDesignAsset("ornament", { type: "image/png", data: "ZHJhZnQ=" });
    await s.saveDraft({ ...w.campaign, design: { ...w.campaign.design, ornament: 9 } }, "a@x.org");
    expect((await s.designAsset("ornament"))!.data).toBe("bGl2ZQ==");
    await publishDraft(s);
    expect((await s.designAsset("ornament"))!.data).toBe("ZHJhZnQ=");
    expect((await s.getConfig()).campaign.design.ornament).toBe(9);
    expect(await s.draftDesignAsset("ornament")).toBeNull();
    // remove in a draft: live keeps it until publish
    const w2 = await workingCopy(s);
    await s.saveDraft({ ...w2.campaign, design: { ...w2.campaign.design, ornament: 0 } }, "a@x.org");
    expect(await s.designAsset("ornament")).not.toBeNull();
    await publishDraft(s);
    expect(await s.designAsset("ornament")).toBeNull();
  });
  it("discarding the draft keeps live as is and drops draft artwork", async () => {
    const s = store();
    await saveToDraft(s, edit("Nope"), "a@x.org");
    await s.saveDraftDesignAsset("logo", { type: "image/png", data: "eA==" });
    await s.clearDraft();
    expect((await workingCopy(s)).campaign.name).toBe(DEFAULT_CAMPAIGN.name);
    expect(await s.draftDesignAsset("logo")).toBeNull();
  });
});

describe("change summary and lock rules", () => {
  it("lists what changed in plain words", () => {
    const d = { ...DEFAULT_CAMPAIGN, name: "N", palette: "x", page: { ...DEFAULT_CAMPAIGN.page, show: { ...DEFAULT_CAMPAIGN.page.show, ways: false } }, design: { ...DEFAULT_CAMPAIGN.design, ornament: 3 } };
    const out = describeChanges(DEFAULT_CAMPAIGN, d);
    expect(out).toContain("Colors");
    expect(out).toContain("Sections shown or hidden on The Tree page");
    expect(out).toContain("Ornament artwork added");
    expect(hasChanges(DEFAULT_CAMPAIGN, DEFAULT_CAMPAIGN)).toBe(false);
  });
  it("gifts, sponsor and message edits are open; anything else needs the code", () => {
    expect(lockedPartsEqual(DEFAULT_CAMPAIGN, { ...DEFAULT_CAMPAIGN, gifts: { ...DEFAULT_CAMPAIGN.gifts, minGifts: "9" }, messages: { notifyEmails: ["a@b.co"] } })).toBe(true);
    expect(lockedPartsEqual(DEFAULT_CAMPAIGN, edit("Other"))).toBe(false);
  });
});

describe("previewing without touching the live values", () => {
  it("driveFor reads the draft's dates and drop-off and never changes DRIVE", () => {
    const before = JSON.stringify(DRIVE);
    const c = { ...DEFAULT_CAMPAIGN, dates: { ...DEFAULT_CAMPAIGN.dates, giftsDue: "2027-03-04" }, gifts: { ...DEFAULT_CAMPAIGN.gifts, dropOffLocation: "Town Hall", dropOffAddress: "1 Main St", minGifts: "7" } };
    const d = driveFor(c);
    expect(d.returnByLabel).toBe("Mar 4");
    expect(d.dropOffInline).toBe("Town Hall, 1 Main St");
    expect(d.giftSuggestion).toContain("minimum of 7");
    expect(JSON.stringify(DRIVE)).toBe(before);
  });
  it("draft wording points artwork at the draft copy and turns adopting off", () => {
    const c = { ...DEFAULT_CAMPAIGN, design: { ...DEFAULT_CAMPAIGN.design, ornament: 4 } };
    expect(treeWording(c).ornamentUrl).toBe("/api/design/ornament?v=4");
    expect(treeWording(c).preview).toBe(false);
    expect(treeWording(c, { draft: true }).ornamentUrl).toBe("/api/design/ornament?v=4&draft=1");
    expect(treeWording(c, { draft: true }).preview).toBe(true);
  });
});
