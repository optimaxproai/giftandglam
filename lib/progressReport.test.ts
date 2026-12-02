import { describe, expect, it } from "vitest";
import { progressReport, reportActive } from "./progressReport";
import type { ChildRow } from "./types";
import type { GiftItem } from "./giftItems";

const NOW = new Date("2026-12-05T15:00:00Z");
const kid = (n: number, status: string, claimed: string | null, sponsor = true): ChildRow => ({ id: `k${n}`, angel_code: `G26-00${n}`, first_name: "Privatefirst", full_name: "Privatefirst Lastname", age: 6 + n, gender: "Girl", status, claimed_at: claimed, approved: true, decision: "approved", family_id: "f", sponsor: sponsor && status !== "available" ? { id: "s", name: "Pat Tester", email: "pat@example.invalid", phone: null, token: "t" } : null } as unknown as ChildRow);
const item = (kid: string, bought: boolean): GiftItem => ({ id: kid + bought, child_id: kid, kind: "need", label: "Coat", amount: null, position: 0, active: true, purchase_source: bought ? "sponsor" : null, received: false, donation_assigned: false, item_key: "k" } as unknown as GiftItem);

describe("progress report", () => {
  const all = [kid(1, "claimed", "2026-12-04T12:00:00Z"), kid(2, "claimed", "2026-11-25T12:00:00Z"), kid(3, "available", null), kid(4, "purchased", "2026-11-20T12:00:00Z")];
  const r = progressReport({ all, items: [item("k1", false), item("k2", false), item("k4", true)], now: NOW });
  it("counts progress and lists new, quiet and waiting angels", () => {
    expect(r.subject).toBe("Gift & Glam update: 3 of 4 angels adopted, 1 still waiting");
    expect(r.text).toContain("NEW IN THE LAST 3 DAYS (1)");
    expect(r.text).toContain("G26-001");
    expect(r.text).toMatch(/NOTHING MARKED PURCHASED YET \(1\)\n• G26-002/);
    expect(r.text).toContain("G26-003 (");
    expect(r.text).toContain("1 of 3 items marked purchased");
    expect(r.html).toContain("Gift &amp; Glam progress report");
  });
  it("names adopted angels by first name only, never last name", () => {
    expect(r.text).toContain("G26-001 Privatefirst");
    expect(r.text + r.html).not.toMatch(/Lastname/);
  });
});

describe("report window", () => {
  it("is skipped in 2026 and runs Dec 1-11, 2027", () => {
    expect(reportActive(new Date("2026-12-04T14:00:00Z"))).toBe(false);
    expect(reportActive(new Date("2026-12-10T14:00:00Z"))).toBe(false);
    expect(reportActive(new Date("2027-11-30T14:00:00Z"))).toBe(false);
    expect(reportActive(new Date("2027-12-01T14:00:00Z"))).toBe(true);
    expect(reportActive(new Date("2027-12-10T14:00:00Z"))).toBe(true);
    expect(reportActive(new Date("2027-12-12T04:59:00Z"))).toBe(true);
    expect(reportActive(new Date("2027-12-12T05:01:00Z"))).toBe(false);
  });
});
