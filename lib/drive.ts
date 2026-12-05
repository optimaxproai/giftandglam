import { wordsFor } from "./words";
import { DEFAULT_CAMPAIGN, dayLabel } from "./campaignConfig";
/** The drive's real dates (from the event flyers). Edit here once per year. */
export const DRIVE = {
  name: "Christmas Gift Drive 2026",
  tagline: "Help us bless a child this Christmas",
  /** End of Dec 10, 2026 Eastern (UTC-5): the same instant the header countdown uses. */
  returnBy: new Date("2026-12-11T04:59:59Z"),
  returnByLabel: "Dec 10",
  giveawayLabel: "Dec 12",
  returnByLong: "December 10th",
  giveawayLong: "December 12th",
  /** The one place the drop-off street address lives. */
  dropOffAddress: "4960 Redan Road, Suite F, Stone Mountain, GA 30088",
  dropOffInline: "Oh MyMy Nail & Beauty Bar, 4960 Redan Road, Suite F, Stone Mountain, GA 30088 · 404-228-0650",
  dropOffHours: "M–S 9:00 AM – 7:00 PM",
  shipByLabel: "Dec 8",
  shipByLong: "December 8th",
  /** Numeric form of the ship-by day, for example 12/8/26. */
  shipByNumeric: "12/8/26",
  /** "dropoff", "mail" or "both": how gifts come back. */
  returnMethod: "both" as "dropoff" | "mail" | "both",
  dropOffName: "Oh MyMy Nail & Beauty Bar",
  dropOffPhone: "404-228-0650",
  mailTo: "Oh MyMy Nail & Beauty Bar",
  mailAddress: "4960 Redan Road, Suite F, Stone Mountain, GA 30088",
  mailInstructions: "",
  dropOffPending: "Oh MyMy Nail & Beauty Bar\n4960 Redan Road, Suite F, Stone Mountain, GA 30088\n404-228-0650\nHours: M–S 9:00 AM – 7:00 PM",
  giftSuggestion: "Sponsoring an angel means you’re providing that child’s Christmas. Buy as much as you’d like, with a minimum of 3–4 gifts from their list: their needs first, then their wishes.",
  toyDonation: "Not sponsoring a child? You can still help: please donate at least 3 new, unwrapped toys.",
  goal: 60,
};

/** The values above as written, before any saved settings are applied. Draft previews start from these, never from another campaign's values. */
const DRIVE_BASE = { ...DRIVE };

/**
 * What DRIVE would hold for this campaign, without touching DRIVE itself. Used to preview a draft, so a preview
 * never changes (or races with) what the live pages read.
 */
export function driveFor(c: import("./campaignConfig").CampaignConfig) {
  const out = { returnBy: DRIVE_BASE.returnBy, returnByLabel: DRIVE_BASE.returnByLabel, returnByLong: DRIVE_BASE.returnByLong, giveawayLabel: DRIVE_BASE.giveawayLabel, giveawayLong: DRIVE_BASE.giveawayLong, dropOffInline: DRIVE_BASE.dropOffInline, dropOffHours: DRIVE_BASE.dropOffHours, giftSuggestion: DRIVE_BASE.giftSuggestion, returnMethod: "both" as "dropoff" | "mail" | "both", mailInline: [DRIVE_BASE.mailTo, DRIVE_BASE.mailAddress].filter(Boolean).join(", "), shipByLabel: DRIVE_BASE.shipByLabel };
  const due = c.dates.giftsDue, ev = c.dates.eventDay;
  if (dayLabel(due, false)) {
    const [y, m, d] = due.split("-").map(Number);
    out.returnBy = new Date(Date.UTC(y, m - 1, d + 1, 4, 59, 59));
    out.returnByLabel = dayLabel(due, false)!;
    out.returnByLong = dayLabel(due, true)!;
  }
  if (dayLabel(ev, false)) { out.giveawayLabel = dayLabel(ev, false)!; out.giveawayLong = dayLabel(ev, true)!; }
  const g = c.gifts;
  out.returnMethod = g.returnMethod;
  out.mailInline = [g.mailTo, g.mailAddress].filter(Boolean).join(", ");
  out.shipByLabel = dayLabel(g.shipBy, false) ?? "";
  if (JSON.stringify(g) !== JSON.stringify(DEFAULT_CAMPAIGN.gifts)) {
    out.dropOffInline = [g.dropOffLocation, g.dropOffAddress].filter(Boolean).join(", ");
    out.dropOffHours = g.dropOffHours;
    out.giftSuggestion = `Choosing ${wordsFor(c).aChild.toLowerCase()} means you’re providing their ${c.tradition === "none" ? "gifts" : "celebration"}. Buy as much as you’d like, with a minimum of ${g.minGifts} gifts from their list: their needs first, then their wishes.`;
  }
  return out;
}

/** "12/8/26" from an ISO day, or "" when no day is set. */
const numericDay = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${+m[2]}/${+m[3]}/${m[1].slice(2)}` : ""; };

/** Overlay the organizer's saved settings onto DRIVE so emails, PDFs and pages that read DRIVE follow them. Defaults leave DRIVE as written above. */
export function applyCampaignToDrive(c: import("./campaignConfig").CampaignConfig) {
  const label = dayLabel;
  DRIVE.name = c.name;
  const due = c.dates.giftsDue, ev = c.dates.eventDay;
  if (label(due, false)) {
    // End of the due day, Eastern (UTC-5 standard time), matching the original countdown rule.
    const [y, m, d] = due.split("-").map(Number);
    DRIVE.returnBy = new Date(Date.UTC(y, m - 1, d + 1, 4, 59, 59));
    DRIVE.returnByLabel = label(due, false)!;
    DRIVE.returnByLong = label(due, true)!;
  }
  if (label(ev, false)) { DRIVE.giveawayLabel = label(ev, false)!; DRIVE.giveawayLong = label(ev, true)!; }
  const g = c.gifts;
  const gd = DEFAULT_CAMPAIGN.gifts;
  // How gifts come back is applied every time, so mail-in works even when the drop-off details are unchanged.
  DRIVE.returnMethod = g.returnMethod;
  DRIVE.mailTo = g.mailTo;
  DRIVE.mailAddress = g.mailAddress;
  DRIVE.mailInstructions = g.mailInstructions;
  DRIVE.shipByLabel = dayLabel(g.shipBy, false) ?? "";
  DRIVE.shipByLong = dayLabel(g.shipBy, true) ?? "";
  DRIVE.shipByNumeric = numericDay(g.shipBy);
  // The gift wording follows the organization's own words even when the drop-off details were left as they were.
  if (c.childWord !== DEFAULT_CAMPAIGN.childWord || c.tradition !== DEFAULT_CAMPAIGN.tradition || g.minGifts !== gd.minGifts) {
    DRIVE.giftSuggestion = `Choosing ${wordsFor(c).aChild.toLowerCase()} means you’re providing their ${c.tradition === "none" ? "gifts" : "celebration"}. Buy as much as you’d like, with a minimum of ${g.minGifts} gifts from their list: their needs first, then their wishes.`;
  }
  dropOffOverridden = JSON.stringify(g) !== JSON.stringify(gd);
  if (!dropOffOverridden) return;
  DRIVE.dropOffAddress = g.dropOffAddress;
  DRIVE.dropOffName = g.dropOffLocation;
  DRIVE.dropOffPhone = ""; // no phone setting exists, so a customer's copy never shows the original drive's number
  DRIVE.dropOffHours = g.dropOffHours;
  DRIVE.dropOffInline = [g.dropOffLocation, g.dropOffAddress].filter(Boolean).join(", ");
  DRIVE.dropOffPending = [g.dropOffLocation, g.dropOffAddress, g.dropOffHours ? `Hours: ${g.dropOffHours}` : "", g.dropOffInstructions].filter(Boolean).join("\n");
  DRIVE.giftSuggestion = `Choosing ${wordsFor(c).aChild.toLowerCase()} means you’re providing their ${c.tradition === "none" ? "gifts" : "celebration"}. Buy as much as you’d like, with a minimum of ${g.minGifts} gifts from their list: their needs first, then their wishes.`;
}

let dropOffOverridden = false;
/** Where mailed gifts go, as lines of text. */
export function mailBlock(): string {
  return [DRIVE.mailTo, DRIVE.mailAddress, DRIVE.shipByLong ? `Must arrive by ${DRIVE.shipByLong}` : "", DRIVE.mailInstructions, "Write the angel code on the package or in the gift note. Never use the child’s name."].filter(Boolean).join("\n");
}
export function giftDropOff() {
  if (DRIVE.returnMethod === "mail") return mailBlock();
  if (dropOffOverridden) return DRIVE.dropOffPending;
  const location = process.env.ANGEL_DROP_OFF_LOCATION?.trim();
  const address = process.env.ANGEL_DROP_OFF_ADDRESS?.trim();
  const hours = process.env.ANGEL_DROP_OFF_HOURS?.trim();
  const instructions = process.env.ANGEL_DROP_OFF_INSTRUCTIONS?.trim();

  return address && hours
    ? [location, address, hours, instructions].filter(Boolean).join("\n")
    : DRIVE.dropOffPending;
}

export function daysUntil(d: Date, now = new Date()): number {
  /** Whole days left, same as the header countdown (7 days and 14 hours left = 7). */
  return Math.floor((d.getTime() - now.getTime()) / 864e5);
}

/**
 * Online-order rule. With drop-off only there is nothing to say. With both, a package must be ESTIMATED to arrive by the
 * ship-by day, otherwise the donor drops the gift off. With mail only, this is the whole instruction.
 */
export const onlineOrderNote = () => {
  if (DRIVE.returnMethod === "dropoff") return "";
  const by = DRIVE.shipByLong ? `${DRIVE.shipByLong}${DRIVE.shipByNumeric ? ` (${DRIVE.shipByNumeric})` : ""}` : "";
  if (DRIVE.returnMethod === "mail")
    return `Shopping online? Ship gifts to ${[DRIVE.mailTo, DRIVE.mailAddress].filter(Boolean).join(", ")}${by ? `, to arrive by ${by}` : ""}. Write the angel code on the package or in the gift note, never the child’s name.${DRIVE.mailInstructions ? ` ${DRIVE.mailInstructions}` : ""}`;
  return `Shopping online? You can ship gifts straight to ${DRIVE.mailTo || "us"}${by ? `, but only if the estimated arrival is ${by} or earlier` : ""}. If it will arrive later, please drop the gift off yourself by ${DRIVE.returnByLong}.${DRIVE.mailInstructions ? ` ${DRIVE.mailInstructions}` : ""}`;
};
