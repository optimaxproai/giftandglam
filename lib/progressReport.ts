import { ageText, ageShort } from "./age";
import type { ChildRow } from "./types";
import type { GiftItem } from "./giftItems";
import { onTree, sponsorChildName } from "./child";
import { DRIVE, daysUntil } from "./drive";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const nm = (c: ChildRow) => { const n = sponsorChildName(c); return n ? ` ${n}` : ""; };
const who = (c: ChildRow) => [c.age == null ? "" : c.age === 0 ? ageText(0, c.age_months) : `${c.age} yrs`, c.gender || ""].filter(Boolean).join(" · ");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

/**
 * The every-3-days progress report for the organizers. Adopted angels show the child's first name; angels still waiting are codes only.
 * Sponsor names and emails are included so a quiet sponsor can be nudged.
 */
export function progressReport(opts: { all: ChildRow[]; items: GiftItem[]; now?: Date; days?: number }) {
  const now = opts.now ?? new Date();
  const days = opts.days ?? 3;
  const kids = opts.all.filter(onTree);
  const waiting = kids.filter((c) => c.status === "available");
  const adopted = kids.length - waiting.length;
  const pct = kids.length ? Math.round((adopted / kids.length) * 100) : 0;
  const since = now.getTime() - (days * 24 + 1) * 3600_000;
  const fresh = kids.filter((c) => c.status !== "available" && c.claimed_at && new Date(c.claimed_at).getTime() >= since)
    .sort((a, b) => (a.claimed_at || "").localeCompare(b.claimed_at || ""));
  const active = opts.items.filter((g) => g.active && kids.some((c) => c.id === g.child_id));
  const bought = active.filter((g) => g.purchase_source !== null).length;
  const received = active.filter((g) => g.received).length;
  // Adopted for a few days but nothing checked off yet: worth a friendly nudge.
  const quiet = kids.filter((c) => c.status === "claimed" && c.claimed_at && new Date(c.claimed_at).getTime() < since
    && !active.some((g) => g.child_id === c.id && g.purchase_source !== null));
  const left = daysUntil(DRIVE.returnBy, now);
  const dueLine = left < 0 ? "Gift deadline has passed." : left === 0 ? "Gifts are due today!" : `${left} day${left === 1 ? "" : "s"} until gifts are due (${DRIVE.returnByLabel}).`;

  const sp = (c: ChildRow) => c.sponsor ? `${c.sponsor.name === "Anonymous sponsor" ? "(no name)" : c.sponsor.name} · ${c.sponsor.email}${c.sponsor.phone ? ` · ${c.sponsor.phone}` : ""}` : "sponsor not on file";
  const subject = `Gift & Glam update: ${adopted} of ${kids.length} angels adopted, ${waiting.length} still waiting`;

  const text = [
    `Gift & Glam progress report`,
    `${dueLine}`,
    "",
    `ANGELS: ${adopted} of ${kids.length} adopted (${pct}%) · ${waiting.length} still need a sponsor`,
    `GIFTS: ${bought} of ${active.length} items marked purchased · ${received} received at drop-off`,
    "",
    `NEW IN THE LAST ${days} DAYS (${fresh.length})`,
    ...(fresh.length ? fresh.map((c) => `• ${c.angel_code}${nm(c)} (${who(c)}) · ${c.claimed_at ? day(c.claimed_at) : ""} · ${sp(c)}`) : ["• No new adoptions."]),
    "",
    `ADOPTED BUT NOTHING MARKED PURCHASED YET (${quiet.length})`,
    ...(quiet.length ? quiet.map((c) => `• ${c.angel_code}${nm(c)} · adopted ${c.claimed_at ? day(c.claimed_at) : ""} · ${sp(c)}`) : ["• None. Everyone has started."]),
    "",
    `STILL WAITING FOR A SPONSOR (${waiting.length})`,
    waiting.length ? waiting.map((c) => `${c.angel_code} (${who(c)})`).join(", ") : "All angels have a sponsor!",
    "",
    `Wish lists and family details are in the organizer dashboard.`,
  ].join("\n");

  const GREEN = "#14573a", RED = "#b01c3a", GOLD = "#e6b440";
  const list = (rows: string[], empty: string) => rows.length ? `<ul style="margin:6px 0 0;padding-left:18px">${rows.map((r) => `<li style="margin:4px 0">${r}</li>`).join("")}</ul>` : `<p style="margin:6px 0 0;color:#5b6762">${empty}</p>`;
  const h = (t: string) => `<div style="font:700 12px Helvetica,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:${RED};margin:18px 0 0">${t}</div>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f3ead7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 10px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff8ec;border-radius:16px;overflow:hidden;font:15px/1.5 Helvetica,Arial,sans-serif;color:#1d2623">
<tr><td style="background:${GREEN};padding:20px 24px;text-align:center"><div style="font:700 24px Georgia,serif;color:#fff">Gift &amp; Glam progress report</div><div style="color:${GOLD};margin-top:4px">${esc(dueLine)}</div></td></tr>
<tr><td style="padding:18px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="50%" style="padding:0 6px 0 0"><div style="background:#fff;border:1px solid #ecd9a8;border-radius:12px;padding:12px;text-align:center"><div style="font:700 30px Georgia,serif;color:${GREEN}">${adopted}<span style="font-size:16px;color:#5b6762"> / ${kids.length}</span></div><div style="font-size:13px">angels adopted (${pct}%)</div></div></td>
<td width="50%" style="padding:0 0 0 6px"><div style="background:#fff;border:1px solid #ecd9a8;border-radius:12px;padding:12px;text-align:center"><div style="font:700 30px Georgia,serif;color:${RED}">${waiting.length}</div><div style="font-size:13px">still need a sponsor</div></div></td></tr></table>
<p style="margin:12px 0 0;text-align:center"><b>${bought}</b> of ${active.length} gift items marked purchased · <b>${received}</b> received</p>
${h(`New in the last ${days} days (${fresh.length})`)}${list(fresh.map((c) => `<b>${esc(c.angel_code || "")}${esc(nm(c))}</b> (${esc(who(c))}) · ${c.claimed_at ? day(c.claimed_at) : ""}<br><span style="color:#5b6762">${esc(sp(c))}</span>`), "No new adoptions.")}
${h(`Adopted, nothing marked purchased yet (${quiet.length})`)}${list(quiet.map((c) => `<b>${esc(c.angel_code || "")}${esc(nm(c))}</b> · adopted ${c.claimed_at ? day(c.claimed_at) : ""}<br><span style="color:#5b6762">${esc(sp(c))}</span>`), "None. Everyone has started.")}
${h(`Still waiting for a sponsor (${waiting.length})`)}<p style="margin:6px 0 0">${waiting.length ? waiting.map((c) => `<b>${esc(c.angel_code || "")}</b> <span style="color:#5b6762">(${esc(who(c))})</span>`).join(" · ") : "All angels have a sponsor!"}</p>
<p style="margin:18px 0 0;font-size:13px;color:#5b6762">Wish lists and family details are in the organizer dashboard.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

/** The report runs Dec 1 - Dec 11, 2027 (Eastern). Skipped in 2026 and every other time. Update both dates each year. */
export const REPORT_STARTS = new Date("2027-12-01T05:00:00Z");
export const REPORT_ENDS = new Date("2027-12-12T05:00:00Z");
export const reportActive = (now = new Date()) => now.getTime() >= REPORT_STARTS.getTime() && now.getTime() < REPORT_ENDS.getTime();
