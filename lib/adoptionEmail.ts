import { sponsorFacts } from "./extraLabels";
import { ageText, ageShort } from "./age";
import { DRIVE, onlineOrderNote } from "./drive";
import type { PublicChild } from "./types";
import { CAMPAIGN_URL } from "./campaignShare";
import { organizerEmail } from "./sponsorMail";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const GREEN = "#14573a", RED = "#b01c3a", GOLD = "#e6b440", CREAM = "#fff8ec";
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";

function section(title: string, body: string) {
  return `<tr><td style="padding:0 28px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #ecd9a8;border-radius:14px"><tr><td style="padding:16px 18px;font:15px/1.55 ${SANS};color:#1d2623"><div style="font:700 12px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${RED};margin-bottom:6px">${title}</div>${body}</td></tr></table></td></tr>`;
}
const list = (title: string, items: string[]) =>
  items.length ? `<p style="margin:0 0 8px"><b>${title}</b><br>${items.map((i) => `• ${esc(i)}`).join("<br>")}</p>` : "";

/** Festive HTML email sent to a donor right after they adopt an angel. Public angel details only: never a child's name, photo, or family details. */
export function adoptionEmailHtml(opts: { firstName: string | null; c: PublicChild; link: string; childName?: string }) {
  const { c, link } = opts;
  const sizes = [c.tops && `Shirt: ${c.tops}`, c.coat_size && `Coat: ${c.coat_size}`, c.bottoms && `Pants: ${c.bottoms}`, c.shoes && `Shoes: ${c.shoes}`, c.favColor && `Favorite color: ${c.favColor}`, ...sponsorFacts(c).map(([k, v]) => `${k}: ${v}`)].filter((v): v is string => !!v);
  const who = [c.age === null ? "" : ageText(c.age, c.ageMonths), c.gender || ""].filter(Boolean).join(" · ");
  const snow = "✦ &nbsp; ❄ &nbsp; ✦ &nbsp; ❄ &nbsp; ✦";
  const shipDate = DRIVE.shipByLong ? `${DRIVE.shipByLong}${DRIVE.shipByNumeric ? ` (${DRIVE.shipByNumeric})` : ""}` : "";
  const shipNote = onlineOrderNote();
  const ship = shipDate ? esc(shipNote).replace(esc(shipDate), `<b>${esc(shipDate)}</b>`) : esc(shipNote);
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3ead7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ead7"><tr><td align="center" style="padding:18px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${CREAM};border-radius:18px;overflow:hidden">
<tr><td style="background:${GREEN};padding:26px 28px 20px;text-align:center"><div style="color:${GOLD};font:16px ${SANS};letter-spacing:.3em">${snow}</div>
<div style="font:700 30px/1.15 ${SERIF};color:#ffffff;margin-top:8px">Thank you for making<br>Christmas magical!</div>
<div style="font:italic 15px ${SERIF};color:#d8efe2;margin-top:8px">Paradigm &amp; Oh MyMy’s Gift &amp; Glam</div></td></tr>
<tr><td style="background:${RED};height:6px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:24px 28px 14px;font:16px/1.6 ${SANS};color:#1d2623">${opts.firstName ? `Hi ${esc(opts.firstName)},` : "Hello,"}<br><br>You’ve adopted <b style="color:${GREEN}">${opts.childName ? `${esc(opts.childName)}, Angel ${esc(c.code)}` : `Angel ${esc(c.code)}`}</b>${who ? ` (${esc(who)})` : ""}. By sponsoring ${opts.childName ? esc(opts.childName) : "this child"}, you’re providing ${opts.childName ? "their" : "a"} Christmas. 🎁<br><br><b>Please buy as much as you’d like, with a minimum of 3–4 gifts</b> from the list below.</td></tr>
${section(opts.childName ? `${esc(opts.childName)}’s wish list` : "Your angel’s wish list", list("Wants", c.wants) + list("Needs", c.needs) + list("Sizes", sizes) + list("Optional gift cards", c.gifts.map((g) => `$${g.amount} ${g.store}`)) + list("Interests", c.faves) + `<p style="margin:8px 0 0;color:#4a5752">Start with their needs, then their wishes.</p>`)}
${DRIVE.returnMethod === "mail" ? "" : section("Gift drop-off", `<b>${esc(DRIVE.dropOffName)}</b><br>${esc(DRIVE.dropOffAddress)}<br>${DRIVE.dropOffPhone ? `${esc(DRIVE.dropOffPhone)}<br>` : ""}<b>Hours:</b> ${esc(DRIVE.dropOffHours)}<br><br>Return gifts <b>unwrapped by ${esc(DRIVE.returnByLong)}</b>. Label every bag with <b>${esc(c.code)}</b>.`)}
${shipNote ? section("Shopping online?", `${ship}<br><br><span style="color:#4a5752">Tip: put <b>${esc(c.code)}</b> in the gift note or on the package so we can match it to your angel.</span>`) : ""}
<tr><td style="padding:0 28px 18px;font:14px/1.55 ${SANS};color:#4a5752">Know a friend who can’t sponsor a child? They can still help: ${esc(DRIVE.toyDonation.replace("Not sponsoring a child? You can still help: please donate","donating"))}</td></tr>
<tr><td align="center" style="padding:6px 28px 22px"><a href="${esc(link)}" style="display:inline-block;background:${GOLD};color:#2d2200;font:800 16px ${SANS};text-decoration:none;padding:13px 26px;border-radius:99px">Open My Angels checklist</a>
<div style="font:13px/1.5 ${SANS};color:#5b6762;margin-top:10px">Mark gifts as you buy them, then select <b>Done shopping</b>. This link is private to you, so please don’t share it.</div></td></tr>
<tr><td style="padding:0 28px 18px;font:15px/1.55 ${SANS};color:#1d2623"><b>Gift giveaway:</b> ${esc(DRIVE.giveawayLong)}. If your plans change, just reply to this email or write <a href="mailto:${organizerEmail}" style="color:${GREEN}">${organizerEmail}</a>.</td></tr>
<tr><td style="background:${GREEN};padding:16px 28px;text-align:center;font:13px/1.5 ${SANS};color:#d8efe2">Know someone who’d love to help? <a href="${CAMPAIGN_URL}" style="color:${GOLD};font-weight:700">Share the angel tree</a><div style="color:${GOLD};margin-top:6px;letter-spacing:.3em">${snow}</div></td></tr>
</table></td></tr></table></body></html>`;
}
