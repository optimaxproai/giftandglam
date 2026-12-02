import type { ChildRow } from "./types";
import { onTree } from "./child";

/** Organizers who are emailed every time an angel is adopted. Override with ANGEL_NOTIFY_EMAILS (comma separated). */
export const DEFAULT_NOTIFY = ["paradigmgiftdrive@gmail.com", "Mymynailsandbeauty@gmail.com"];
export function notifyRecipients(env = process.env.ANGEL_NOTIFY_EMAILS): string[] {
  const list = (env || "").split(",").map((s) => s.trim()).filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
  return list.length ? list : DEFAULT_NOTIFY;
}

/**
 * The organizers' "an angel was adopted" email. Deliberately carries the angel code, age and gender only:
 * no child name, family or hardship details. Sponsor contact details are included so organizers can follow up.
 */
export function adoptionNotice(opts: { row: ChildRow; all: ChildRow[]; sponsor: { name: string; email: string; phone: string | null }; pledgedGiftCards: boolean }) {
  const { row, all, sponsor } = opts;
  const code = row.angel_code || "";
  const onTreeKids = all.filter(onTree);
  const remaining = onTreeKids.filter((c) => c.id !== row.id && c.status === "available").length;
  const adopted = onTreeKids.length - remaining;
  const who = [row.age == null ? "" : `${row.age} years old`, row.gender || ""].filter(Boolean).join(" · ");
  const name = sponsor.name === "Anonymous sponsor" ? "(no name given)" : sponsor.name;
  const lines = [
    `Angel ${code} was just adopted.`,
    who && `Angel: ${who}`,
    "",
    `Sponsor: ${name}`,
    `Email: ${sponsor.email}`,
    `Phone: ${sponsor.phone || "not given"}`,
    opts.pledgedGiftCards ? "They also offered to give the optional gift cards." : "",
    "",
    `Progress: ${adopted} of ${onTreeKids.length} angels adopted · ${remaining} still need a sponsor.`,
    "",
    "Details and the child's name are in the organizer dashboard.",
  ].filter((l, i, a) => l !== "" || (a[i - 1] !== "" && i > 0));
  return { subject: `Angel ${code} adopted (${adopted} of ${onTreeKids.length})`, text: lines.join("\n") };
}
