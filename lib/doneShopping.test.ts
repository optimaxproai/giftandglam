import { describe, expect, it } from "vitest";
import { dailyDigest, digestActive, openGiftGroups, openTotals, thankYouMail, underMinimum } from "./doneShopping";
import type { ChildRow } from "./types";
import type { GiftItem } from "./giftItems";

const kid = (n: number, status: string): ChildRow => ({ id: `k${n}`, angel_code: `G26-00${n}`, first_name: "Janelle Privatelast", full_name: "Janelle Privatelast Family", age: 7, gender: "Girl", status, approved: true, decision: "approved", family_id: `f${n}` } as unknown as ChildRow);
const it_ = (k: string, n: number, over: Partial<GiftItem> = {}): GiftItem => ({ id: `${k}-${n}`, child_id: k, item_key: `${n}`, kind: "want", label: `Gift ${n}`, amount: null, position: n, active: true, purchase_source: null, received: false, donation_assigned: false, ...over } as GiftItem);

describe("done shopping", () => {
  it("nudges under 3 gifts", () => { expect(underMinimum(2)).toBe(true); expect(underMinimum(3)).toBe(false); });
  const all = [kid(1, "purchased"), kid(2, "claimed"), kid(3, "available"), kid(4, "purchased")];
  const items = [it_("k1", 1, { purchase_source: "sponsor" }), it_("k1", 2, { purchase_source: "sponsor" }), it_("k1", 3), it_("k2", 1), it_("k2", 2, { donation_assigned: true }), it_("k3", 1), it_("k4", 1, { purchase_source: "sponsor" })];
  it("thank-you lists only checked gifts, uses first name, no family details", () => {
    const m = thankYouMail({ sponsorName: "Pat Tester", row: all[0], items, link: "https://x.test/mine/t" });
    expect(m.subject).toBe("Pat, thank you for making Christmas for Janelle ✨");
    expect(m.text).toContain("• Gift 1");
    expect(m.text).not.toContain("Gift 3");
    expect(m.text).toContain("G26-001");
    expect(m.text).toContain("our team will do its best to cover");
    expect(m.text + m.html).not.toMatch(/Privatelast|Family/);
    expect(m.html).toContain("12/8/26");
    expect(m.text).toContain("4960 Redan Road, Suite F, Stone Mountain, GA 30088");
    expect(m.html).toContain("4960 Redan Road, Suite F, Stone Mountain, GA 30088");
  });
  it("handles anonymous donors and no checked gifts", () => {
    const m = thankYouMail({ sponsorName: "Anonymous sponsor", row: all[1], items });
    expect(m.subject).toBe("Thank you for making Christmas for Janelle ✨");
    expect(m.text).not.toContain("YOUR GIFTS");
  });
  it("open gifts exclude bought/covered/unadopted and flag donor done", () => {
    const g = openGiftGroups(all, items);
    expect(g.map((x) => x.child.angel_code)).toEqual(["G26-001", "G26-002"]);
    expect(g[0]).toMatchObject({ donorDone: true, bought: 2, total: 3 });
    expect(g[1]).toMatchObject({ donorDone: false, open: [expect.objectContaining({ id: "k2-1" })] });
    expect(openTotals(g)).toEqual({ gifts: 2, angels: 2, doneGifts: 1, doneAngels: 1 });
  });
  it("daily total is one email with totals", () => {
    const d = dailyDigest({ all, items, siteUrl: "https://x.test/" });
    expect(d.subject).toBe("Gift & Glam daily total: 2 of 3 donors done shopping, 2 open gifts");
    expect(d.text).toContain("https://x.test/admin/shopping");
    expect(d.text).toContain("G26-002 Janelle · 1 open of 2 · donor still shopping");
  });
  it("runs Dec 4-11, 2027 only (skipped in 2026)", () => {
    expect(digestActive(new Date("2026-12-06T15:00:00Z"))).toBe(false);
    expect(digestActive(new Date("2027-12-04T14:00:00Z"))).toBe(true);
    expect(digestActive(new Date("2027-12-11T14:00:00Z"))).toBe(true);
    expect(digestActive(new Date("2027-12-12T14:00:00Z"))).toBe(false);
  });
});
