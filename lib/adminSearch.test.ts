import { describe, expect, it } from "vitest";
import { searchAdmin } from "./adminSearch";
import type { ChildRow } from "./types";
import type { DonationOffer } from "./donations";

const fam = { id: "f1", parent_name: "Fields, Usheka", phone: "(404) 555-0142", email: "ufields@example.invalid", story: null, source_label: null, created_at: "2026-11-01" };
const kid = (id: string, first: string, code: string, extra: Partial<ChildRow> = {}): ChildRow => ({ id, no: 1, family_id: "f1", full_name: `${first} Fields`, first_name: first, age: 7, gender: "Girl", wants: ["Art easel set"], needs: ["Winter coat"], faves: [], status: "available", approved: true, decision: "approved", angel_code: code, family: fam, sponsor: null, ...extra } as unknown as ChildRow);
const sponsor = { id: "s1", name: "Pat Tester", email: "pat@example.invalid", phone: "404-555-0199", token: "t" };
const children = [kid("c1", "Taylor", "G26-008", { status: "claimed", sponsor }), kid("c2", "Jordan", "G26-009", { wants: ["Basketball"] })];
const offers = [{ id: "d1", purpose: "store_gift_card", name: "Morgan Example", email: "m@example.invalid", amount_cents: 5000, method: "PayPal", details: "$50 Target", created_at: "2026-12-03T12:00:00Z", status: "pending", received_cents: null, organizer_notes: "" }] as unknown as DonationOffer[];
const run = (q: string) => searchAdmin(q, { children, offers });

describe("organizer search", () => {
  it("ignores tiny queries", () => { expect(run("a").hits).toEqual([]); });
  it("finds a family, its children and links to the right pages", () => {
    const r = run("fields");
    expect(r.counts.family).toBe(1);
    expect(r.hits.find((h) => h.kind === "family")?.href).toBe("/admin/households/f1");
    expect(r.hits.filter((h) => h.kind === "child").map((h) => h.href)).toEqual(["/admin/children/c1", "/admin/children/c2"]);
  });
  it("finds by angel code, child name, wish, sponsor and phone digits", () => {
    expect(run("G26-008").hits.find((h) => h.kind === "child")?.href).toBe("/admin/children/c1");
    expect(run("taylor").hits.some((h) => h.kind === "child")).toBe(true);
    expect(run("basketball").hits.map((h) => h.href)).toEqual(["/admin/children/c2"]);
    const pat = run("pat").hits.find((h) => h.kind === "sponsor");
    expect(pat?.title).toBe("Pat Tester");
    expect(pat?.href).toBe("/admin/children/c1");
    expect(run("555 0142").hits.some((h) => h.kind === "family")).toBe(true);
    expect(run("4045550199").hits.some((h) => h.kind === "sponsor")).toBe(true);
  });
  it("finds donation offers and pages/features", () => {
    expect(run("morgan").hits[0]).toMatchObject({ kind: "donation", href: "/admin/sponsors?tab=donations" });
    expect(run("print labels").hits.some((h) => h.kind === "page" && h.href === "/admin/print")).toBe(true);
    expect(run("password").hits.some((h) => h.href === "/admin/settings?tab=account")).toBe(true);
  });
  it("shows contact details only when the search matched them", () => {
    expect(run("fields").hits.find((h) => h.kind === "family")?.sub).not.toContain("example.invalid");
    expect(run("ufields@").hits.find((h) => h.kind === "family")?.sub).toContain("ufields@example.invalid");
  });
});
