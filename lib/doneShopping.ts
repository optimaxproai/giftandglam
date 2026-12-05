import type { ChildRow } from "./types";
import type { GiftItem } from "./giftItems";
import { giftLabel } from "./giftItems";
import { onTree, sponsorChildName } from "./child";
import { DRIVE, onlineOrderNote } from "./drive";
import { campaignUrl } from "./campaignShare";
import { organizerEmail } from "./sponsorMail";
import { LEGACY_BRAND, type MailBrand } from "./mailBrand";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const GREEN = "#14573a", RED = "#b01c3a", GOLD = "#e6b440", CREAM = "#fff8ec";
const SERIF = "Georgia,'Times New Roman',serif", SANS = "Helvetica,Arial,sans-serif";

/** Sponsors are asked for at least 3 gifts per angel. Below this, Done shopping shows a friendly nudge first. */
export const MIN_GIFTS = 3;
export const underMinimum = (bought: number) => bought < MIN_GIFTS;

/** The gifts a donor actually checked off for one angel. */
export const boughtBySponsor = (items: GiftItem[], childId: string) => items.filter((g) => g.active && g.child_id === childId && g.purchase_source === "sponsor");

/** An item nobody has bought, received or covered with a donation: the organizers' to fill. */
export const isOpen = (g: GiftItem) => g.active && g.purchase_source === null && !g.received && !g.donation_assigned;

/* ------------------------------------------------- donor thank-you email */

/**
 * Sent once to the donor when they press Done shopping (the angel moves claimed -> purchased exactly once).
 * Only the child's first name (private to the sponsor) and the gifts the donor checked. The "story" is generic: no family details.
 */
export function thankYouMail(opts: { sponsorName: string; row: ChildRow; items: GiftItem[]; link?: string | null; brand?: MailBrand }) {
  const { row } = opts;
  const b = opts.brand ?? LEGACY_BRAND, w = b.w;
  const code = row.angel_code || "";
  const name = sponsorChildName(row);
  const anon = opts.sponsorName === "Anonymous sponsor" || !opts.sponsorName.trim();
  const first = anon ? "" : opts.sponsorName.trim().split(" ")[0];
  const mine = boughtBySponsor(opts.items, row.id);
  const labels = mine.map((g) => giftLabel(g));
  const forWhom = name || `your ${w.childLc}`;
  const subject = `${first ? `${first}, thank` : "Thank"} you for ${b.christmas ? "making Christmas for" : "helping"} ${forWhom} ✨`;
  const ship = onlineOrderNote();
  const left = opts.items.some((g) => g.child_id === row.id && isOpen(g));

  const intro = `You’re done shopping, and a child in our community is going to ${b.christmas ? "wake up on Christmas morning to" : "receive"} gifts picked out just for them. We can’t thank you enough. 🎁`;
  const why = [
    `Behind every ${w.childLc} ${w.original ? "on our tree" : "here"} is a family doing their very best. For many, the extras that make ${b.christmas ? "Christmas feel like Christmas" : "a hard season feel lighter"} are the first thing to go when money is tight.`,
    "Your gifts say something no wrapped box can say on its own: you are seen, you are thought of, and you matter. A child gets to unwrap something special, and a parent gets to watch it happen.",
    "That’s the gift behind the gift, and you gave it.",
  ];
  const leftNote = left ? "Anything left on the list, our team will do its best to cover, so you don’t need to worry about it." : "";
  const mailOnly = DRIVE.returnMethod === "mail";
  const dropOff = mailOnly
    ? `Ship your gifts to arrive by ${DRIVE.shipByLong || DRIVE.returnByLong}, with ${code} on the package or in the gift note:\n${DRIVE.mailTo} · ${DRIVE.mailAddress}`
    : `Bring your gifts, unwrapped, by ${DRIVE.returnByLong} with ${code} on every bag:\n${[DRIVE.dropOffName, DRIVE.dropOffAddress, DRIVE.dropOffPhone].filter(Boolean).join(" · ")}\nHours: ${DRIVE.dropOffHours}`;
  const giveaway = `The gift giveaway is ${DRIVE.giveawayLong}. If anything changes, just reply to this email or write ${organizerEmail}.`;

  const text = [
    first ? `Hi ${first},` : "Hello,", "", intro, "",
    labels.length ? `YOUR GIFTS FOR ${name ? name.toUpperCase() + ", " : ""}${code} (${labels.length})\n${labels.map((l) => `• ${l}`).join("\n")}` : "",
    labels.length ? "" : "", "WHY YOUR GIFT MATTERS", ...why.flatMap((p) => [p, ""]),
    leftNote, leftNote ? "" : "",
    "WHAT HAPPENS NEXT", dropOff, "", mailOnly ? "" : ship, "", giveaway, "",
    opts.link ? `Your private My ${w.children} page: ${opts.link}` : "",
    "", "With a full heart,", b.org, b.tagline,
  ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== "")).join("\n");

  const card = (title: string, body: string, pad = "0 28px 16px") => `<tr><td style="padding:${pad}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #ecd9a8;border-radius:14px"><tr><td style="padding:16px 18px;font:15px/1.55 ${SANS};color:#1d2623"><div style="font:700 12px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${RED};margin-bottom:6px">${title}</div>${body}</td></tr></table></td></tr>`;
  const snow = "✦ &nbsp; ❄ &nbsp; ✦ &nbsp; ❄ &nbsp; ✦";
  const gifts = labels.length ? card("Your gifts", `<div style="text-align:center;font:700 40px ${SERIF};color:${GREEN};line-height:1.1">${labels.length}</div><div style="text-align:center;color:#5b6762;font-size:14px;margin-bottom:8px">gift${labels.length === 1 ? "" : "s"} for ${name ? `${esc(name)}, ` : ""}${esc(code)}</div>${labels.map((l) => `• ${esc(l)}`).join("<br>")}`) : "";
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f3ead7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ead7"><tr><td align="center" style="padding:18px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${CREAM};border-radius:18px;overflow:hidden">
<tr><td style="background:${GREEN};padding:28px 28px 20px;text-align:center"><div style="color:${GOLD};font:16px ${SANS};letter-spacing:.3em">${snow}</div>
<div style="font:700 30px/1.15 ${SERIF};color:#ffffff;margin-top:10px">You made ${b.christmas ? "Christmas" : "their day"} bright${first ? `,<br>${esc(first)}` : ""}.</div>
<div style="font:italic 15px ${SERIF};color:#d8efe2;margin-top:8px">${esc(b.org)}</div></td></tr>
<tr><td style="background:${RED};height:6px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:24px 28px 14px;font:16px/1.6 ${SANS};color:#1d2623">${first ? `Hi ${esc(first)},` : "Hello,"}<br><br>${esc(intro)}</td></tr>
${gifts}
<tr><td style="padding:2px 28px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #ecd9a8;border-left:5px solid ${GOLD};border-radius:14px"><tr><td style="padding:18px 20px"><div style="font:700 12px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${RED};margin-bottom:8px">Why your gift matters</div>${why.map((p, i) => `<p style="margin:0 0 10px;font:italic 17px/1.6 ${SERIF};color:#2a3430">${i === 1 ? esc(p).replace("you are seen, you are thought of, and you matter.", "<b>you are seen, you are thought of, and you matter.</b>") : esc(p)}</p>`).join("")}</td></tr></table></td></tr>
${leftNote ? `<tr><td style="padding:0 28px 14px;font:15px/1.55 ${SANS};color:#4a5752">${esc(leftNote)}</td></tr>` : ""}
${card("What happens next", mailOnly ? `Ship your gifts to arrive by <b>${esc(DRIVE.shipByLong || DRIVE.returnByLong)}</b>, with <b>${esc(code)}</b> on the package or in the gift note (never the child’s name):<br><b>${esc(DRIVE.mailTo)}</b> · ${esc(DRIVE.mailAddress)}<br><br>The gift giveaway is <b>${esc(DRIVE.giveawayLong)}</b>. If anything changes, just reply to this email or write <a href="mailto:${organizerEmail}" style="color:${GREEN}">${organizerEmail}</a>.` : `Bring your gifts, <b>unwrapped</b>, by <b>${esc(DRIVE.returnByLong)}</b> with <b>${esc(code)}</b> on every bag:<br><b>${esc(DRIVE.dropOffName)}</b> · ${esc(DRIVE.dropOffAddress)}${DRIVE.dropOffPhone ? ` · ${esc(DRIVE.dropOffPhone)}` : ""}<br>Hours: ${esc(DRIVE.dropOffHours)}${ship ? `<br><br>${esc(ship)}` : ""}<br><br>The gift giveaway is <b>${esc(DRIVE.giveawayLong)}</b>. If anything changes, just reply to this email or write <a href="mailto:${organizerEmail}" style="color:${GREEN}">${organizerEmail}</a>.`)}
${opts.link ? `<tr><td align="center" style="padding:2px 28px 16px"><a href="${esc(opts.link)}" style="display:inline-block;background:${GOLD};color:#2d2200;font:800 15px ${SANS};text-decoration:none;padding:12px 24px;border-radius:99px">Open My ${esc(w.children)}</a></td></tr>` : ""}
<tr><td style="padding:2px 28px 22px;font:16px/1.6 ${SANS};color:#1d2623">With a full heart,<br><b style="font-family:${SERIF};color:${GREEN};font-size:18px">${esc(b.org)}</b><br><span style="color:#5b6762;font-size:14px">${esc(b.tagline)}</span></td></tr>
<tr><td style="background:${GREEN};padding:16px 28px;text-align:center;font:13px/1.5 ${SANS};color:#d8efe2">Know someone who’d love to help? <a href="${campaignUrl()}" style="color:${GOLD};font-weight:700">Share the ${w.original ? "angel tree" : esc(w.program.toLowerCase())}</a><div style="color:${GOLD};margin-top:6px;letter-spacing:.3em">${snow}</div></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

/* ------------------------------------------------- organizer: open gifts */

const ACTIVE = ["claimed", "purchased", "returned"];
export type OpenGroup = { child: ChildRow; open: GiftItem[]; bought: number; total: number; donorDone: boolean };

/**
 * Open gifts on adopted angels, grouped by angel code. `donorDone` = the donor pressed Done shopping (or gifts are checked in),
 * so nothing more is coming from them; otherwise the donor may still be shopping. Organizer-only data (uses the child's first name).
 */
export function openGiftGroups(all: ChildRow[], items: GiftItem[]): OpenGroup[] {
  return all.filter((c) => onTree(c) && ACTIVE.includes(c.status))
    .map((child) => {
      const mine = items.filter((g) => g.child_id === child.id && g.active);
      return { child, open: mine.filter(isOpen).sort((a, b) => a.position - b.position), bought: mine.filter((g) => g.purchase_source !== null).length, total: mine.length, donorDone: child.status !== "claimed" };
    })
    .filter((g) => g.open.length > 0)
    .sort((a, b) => (a.child.angel_code || "").localeCompare(b.child.angel_code || ""));
}
export function openTotals(groups: OpenGroup[]) {
  const done = groups.filter((g) => g.donorDone);
  return { gifts: groups.reduce((n, g) => n + g.open.length, 0), angels: groups.length, doneGifts: done.reduce((n, g) => n + g.open.length, 0), doneAngels: done.length };
}

/* ------------------------------------------------- organizer daily total */

/** Daily Done-shopping total for the organizers, Dec 4 - Dec 11, 2027 (Eastern). Skipped in 2026. Update both dates each year. */
export const DIGEST_STARTS = new Date("2027-12-04T05:00:00Z");
export const DIGEST_ENDS = new Date("2027-12-12T05:00:00Z");
export const digestActive = (now = new Date()) => now.getTime() >= DIGEST_STARTS.getTime() && now.getTime() < DIGEST_ENDS.getTime();

/** ONE email a day (never one per donor): how many donors have finished, what is still open, and the angels to shop for. */
export function dailyDigest(opts: { all: ChildRow[]; items: GiftItem[]; siteUrl?: string | null }) {
  const adopted = opts.all.filter((c) => onTree(c) && ACTIVE.includes(c.status));
  const done = adopted.filter((c) => c.status !== "claimed");
  const groups = openGiftGroups(opts.all, opts.items);
  const t = openTotals(groups);
  const link = opts.siteUrl ? `${opts.siteUrl.replace(/\/$/, "")}/admin/shopping` : null;
  const nm = (c: ChildRow) => { const n = sponsorChildName(c); return `${c.angel_code}${n ? ` ${n}` : ""}`; };
  const subject = `Gift & Glam daily total: ${done.length} of ${adopted.length} donors done shopping, ${t.gifts} open gifts`;
  const lines = groups.map((g) => `${nm(g.child)} · ${g.open.length} open of ${g.total}${g.donorDone ? " · donor done" : " · donor still shopping"}`);
  const text = [
    "Gift & Glam daily total", "",
    `DONORS DONE SHOPPING: ${done.length} of ${adopted.length} adopted angels`,
    `OPEN GIFTS: ${t.gifts} across ${t.angels} angels (${t.doneGifts} across ${t.doneAngels} where the donor is done)`, "",
    `ANGELS WITH OPEN GIFTS (${groups.length})`, ...(lines.length ? lines.map((l) => `• ${l}`) : ["• None. Every requested gift is covered."]), "",
    link ? `Printable shopping list: ${link}` : "Printable shopping list: Admin → Overview → Open gifts.",
  ].join("\n");
  const li = (s: string) => `<li style="margin:4px 0">${esc(s)}</li>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f3ead7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 10px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${CREAM};border-radius:16px;overflow:hidden;font:15px/1.5 ${SANS};color:#1d2623">
<tr><td style="background:${GREEN};padding:20px 24px;text-align:center"><div style="font:700 24px ${SERIF};color:#fff">Gift &amp; Glam daily total</div></td></tr>
<tr><td style="padding:18px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="50%" style="padding:0 6px 0 0"><div style="background:#fff;border:1px solid #ecd9a8;border-radius:12px;padding:12px;text-align:center"><div style="font:700 30px ${SERIF};color:${GREEN}">${done.length}<span style="font-size:16px;color:#5b6762"> / ${adopted.length}</span></div><div style="font-size:13px">donors done shopping</div></div></td>
<td width="50%" style="padding:0 0 0 6px"><div style="background:#fff;border:1px solid #ecd9a8;border-radius:12px;padding:12px;text-align:center"><div style="font:700 30px ${SERIF};color:${RED}">${t.gifts}</div><div style="font-size:13px">open gifts · ${t.angels} angels</div></div></td></tr></table>
<div style="font:700 12px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${RED};margin:18px 0 0">Angels with open gifts (${groups.length})</div>
${lines.length ? `<ul style="margin:6px 0 0;padding-left:18px">${lines.map(li).join("")}</ul>` : `<p style="margin:6px 0 0;color:#5b6762">None. Every requested gift is covered.</p>`}
<p style="margin:18px 0 0">${link ? `<a href="${esc(link)}" style="display:inline-block;background:${GOLD};color:#2d2200;font:800 15px ${SANS};text-decoration:none;padding:11px 22px;border-radius:99px">Open the shopping list</a>` : "Printable shopping list: Admin → Overview → Open gifts."}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}
