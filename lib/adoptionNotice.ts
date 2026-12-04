import { ageText, ageShort } from "./age";
import type { ChildRow } from "./types";
import { onTree, sponsorChildName } from "./child";

/** Organizers who are emailed every time an angel is adopted. Override with ANGEL_NOTIFY_EMAILS (comma separated). */
export const DEFAULT_NOTIFY = ["paradigmgiftdrive@gmail.com", "Mymynailsandbeauty@gmail.com"];
let override: string[] = [];
/** Organizer-chosen recipients from Campaign settings. Empty means use the environment list or the defaults. */
export function setNotifyOverride(list: string[]) { override = list; }
export function notifyRecipients(env = process.env.ANGEL_NOTIFY_EMAILS): string[] {
  if (override.length) return override;
  const list = (env || "").split(",").map((s) => s.trim()).filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
  return list.length ? list : DEFAULT_NOTIFY;
}

/**
 * The organizers' "an angel was adopted" email: angel code, the child's first name (organizers only),
 * age, gender and the sponsor's contact details so they can follow up. No family or hardship details.
 */
export function adoptionNotice(opts: { row: ChildRow; all: ChildRow[]; sponsor: { name: string; email: string; phone: string | null }; pledgedGiftCards: boolean }) {
  const { row, all, sponsor } = opts;
  const code = row.angel_code || "";
  const onTreeKids = all.filter(onTree);
  const remaining = onTreeKids.filter((c) => c.id !== row.id && c.status === "available").length;
  const adopted = onTreeKids.length - remaining;
  const childName = sponsorChildName(row);
  const who = [row.age == null ? "" : ageText(row.age, row.age_months), row.gender || ""].filter(Boolean).join(" · ");
  const name = sponsor.name === "Anonymous sponsor" ? "(no name given)" : sponsor.name;
  const lines = [
    `Angel ${code} was just adopted.`,
    childName && `Child: ${childName}`,
    who && `Angel: ${who}`,
    "",
    `Sponsor: ${name}`,
    `Email: ${sponsor.email}`,
    `Phone: ${sponsor.phone || "not given"}`,
    opts.pledgedGiftCards ? "They also offered to give the optional gift cards." : "",
    "",
    `Progress: ${adopted} of ${onTreeKids.length} angels adopted · ${remaining} still need a sponsor.`,
    "",
    "Wish list and family details are in the organizer dashboard.",
  ].filter((l, i, a) => l !== "" || (a[i - 1] !== "" && i > 0));
  return { subject: `Angel ${code}${childName ? ` (${childName})` : ""} adopted (${adopted} of ${onTreeKids.length})`, text: lines.join("\n") };
}
