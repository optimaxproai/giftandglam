import { describe, expect, it } from "vitest";
import { csvCell, giftReport, giftReportCsv, parseMode, parseScope } from "./giftReport";
import type { ChildRow } from "./types";
import type { GiftItem } from "./giftItems";

const kid = (n: number, status: string, sponsor: { name: string; email: string } | null = { name: "Pat Tester", email: "pat@x.test" }) => ({ id: `k${n}`, angel_code: `G26-00${n}`, first_name: "Janelle Privatelast", full_name: "Janelle Privatelast Family", status, approved: true, published: true, decision: "approved", sponsor } as unknown as ChildRow);
const gift = (k: string, n: number, over: Partial<GiftItem> = {}): GiftItem => ({ id: `${k}-${n}`, child_id: k, item_key: `${n}`, kind: "want", label: `Gift ${n}`, amount: null, position: n, active: true, purchase_source: null, received: false, donation_assigned: false, ...over });

describe("gift report", () => {
  const all = [kid(1, "purchased"), kid(2, "claimed"), kid(3, "available", null), kid(4, "claimed")];
  const items = [
    gift("k1", 1, { purchase_source: "sponsor" }), gift("k1", 2, { purchase_source: "sponsor", received: true }), gift("k1", 3),
    gift("k2", 1, { purchase_source: "sponsor" }), gift("k2", 2), gift("k2", 3, { purchase_source: "organizer" }), gift("k2", 4, { donation_assigned: true }), gift("k2", 5, { active: false }),
    gift("k3", 1), gift("k4", 1, { purchase_source: "donation" }),
  ];
  const run = (mode: "both" | "said" | "open", scope: "all" | "done") => giftReport({ all, items, donors: new Map(), mode, scope });

  it("lists said-bought and outstanding for adopted angels only", () => {
    const r = run("both", "all");
    expect(r.groups.map((g) => g.code)).toEqual(["G26-001", "G26-002"]);
    expect(r.saidTotal).toBe(3); expect(r.openTotal).toBe(2);
  });
  it("leaves out organizer purchases, donation-covered, removed requests, unadopted angels and fully handled angels", () => {
    const labels = run("both", "all").groups.flatMap((g) => g.gifts.map((x) => `${g.code}:${x.label}`));
    expect(labels).not.toContain("G26-002:Gift 3"); expect(labels).not.toContain("G26-002:Gift 4"); expect(labels).not.toContain("G26-002:Gift 5");
    expect(labels.some((l) => l.startsWith("G26-003") || l.startsWith("G26-004"))).toBe(false);
  });
  it("modes and scope narrow the report", () => {
    expect(run("said", "all").openTotal).toBe(0); expect(run("open", "all").saidTotal).toBe(0);
    expect(run("both", "done").groups.map((g) => g.code)).toEqual(["G26-001"]);
  });
  it("marks a said-bought gift that was received", () => {
    expect(run("said", "all").groups[0].gifts.map((g) => g.received)).toEqual([false, true]);
  });
  it("uses the first name only and the anonymous placeholder when no donation name", () => {
    const r = giftReport({ all: [kid(1, "claimed", { name: "Anonymous sponsor", email: "a@x.test" })], items: [gift("k1", 1)], donors: new Map(), mode: "both", scope: "all" });
    expect(r.groups[0].first).toBe("Janelle"); expect(r.groups[0].sponsorName).toBe("Anonymous sponsor");
  });
  it("csv: one row per gift, quoted, never a live formula, private last name never included", () => {
    const csv = giftReportCsv(run("both", "all"));
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(1 + 5);
    expect(csv).toContain("Sponsor says bought"); expect(csv).toContain("Outstanding"); expect(csv).not.toMatch(/Privatelast/);
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)"); expect(csvCell('a,"b"')).toBe('"a,""b"""');
  });
  it("parses query values safely", () => { expect(parseMode("x")).toBe("both"); expect(parseMode("said")).toBe("said"); expect(parseScope("done")).toBe("done"); expect(parseScope(undefined)).toBe("all"); });
});
