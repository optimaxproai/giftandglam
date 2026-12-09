import type { ChildRow } from "./types";
import type { GiftItem } from "./giftItems";
import { giftLabel, GIFT_KIND } from "./giftItems";
import { onTree } from "./child";
import { isOpen } from "./doneShopping";
import { displaySponsorName } from "./sponsorDisplay";

/**
 * Organizer-only gift report: what sponsors SAY they bought (their own check-off, not yet confirmed) next to what is still outstanding.
 * "Said bought" is deliberately its own state. It only counts as received once an organizer confirms the gift at drop-off.
 * Gifts an organizer bought or a donation covers are neither: they are handled, so they never appear here.
 */
export type ReportMode = "both" | "said" | "open";
export type ReportScope = "all" | "done";
export const REPORT_MODES: [ReportMode, string][] = [["both", "Said bought + outstanding"], ["said", "Only gifts sponsors say they bought"], ["open", "Only outstanding gifts"]];
export const REPORT_SCOPES: [ReportScope, string][] = [["all", "All adopted angels"], ["done", "Only sponsors who finished shopping"]];
export const parseMode = (v?: string): ReportMode => (v === "said" || v === "open" ? v : "both");
export const parseScope = (v?: string): ReportScope => (v === "done" ? "done" : "all");

export type ReportGift = { label: string; kind: string; state: "said" | "open"; received: boolean };
export type ReportGroup = { code: string; first: string; sponsorName: string; sponsorEmail: string; donorDone: boolean; gifts: ReportGift[] };
export type GiftReport = { groups: ReportGroup[]; saidTotal: number; openTotal: number };

const ADOPTED = ["claimed", "purchased", "returned"];

export function giftReport(opts: { all: ChildRow[]; items: GiftItem[]; donors: Map<string, string>; mode: ReportMode; scope: ReportScope }): GiftReport {
  const groups: ReportGroup[] = [];
  let saidTotal = 0, openTotal = 0;
  for (const child of opts.all.filter((c) => onTree(c) && ADOPTED.includes(c.status)).sort((a, b) => (a.angel_code || "").localeCompare(b.angel_code || ""))) {
    const donorDone = child.status !== "claimed";
    if (opts.scope === "done" && !donorDone) continue;
    const gifts: ReportGift[] = [];
    for (const g of opts.items.filter((x) => x.child_id === child.id && x.active).sort((a, b) => a.position - b.position)) {
      const label = giftLabel(g), kind = GIFT_KIND[g.kind];
      if (g.purchase_source === "sponsor" && opts.mode !== "open") gifts.push({ label, kind, state: "said", received: g.received });
      else if (isOpen(g) && opts.mode !== "said") gifts.push({ label, kind, state: "open", received: false });
    }
    if (!gifts.length) continue;
    saidTotal += gifts.filter((g) => g.state === "said").length;
    openTotal += gifts.filter((g) => g.state === "open").length;
    const sp = child.sponsor ? displaySponsorName(child.sponsor, opts.donors).name : "";
    groups.push({ code: child.angel_code || "", first: (child.first_name || "").trim().split(/\s+/)[0] || "", sponsorName: sp, sponsorEmail: child.sponsor?.email || "", donorDone, gifts });
  }
  return { groups, saidTotal, openTotal };
}

/** A spreadsheet must never run a cell as a formula: prefix risky leading characters, then quote. */
export const csvCell = (v: string) => { const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function giftReportCsv(r: GiftReport): string {
  const head = ["Angel code", "First name", "Sponsor", "Sponsor email", "Donor finished shopping", "Gift", "Category", "Status", "Received by organizers"];
  const rows = r.groups.flatMap((g) => g.gifts.map((x) => [g.code, g.first, g.sponsorName, g.sponsorEmail, g.donorDone ? "Yes" : "No", x.label, x.kind, x.state === "said" ? "Sponsor says bought" : "Outstanding", x.state === "said" ? (x.received ? "Yes" : "No") : ""]));
  return "﻿" + [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
