import type { ChildRow } from "./types";
import { toPublic, sponsorChildName } from "./child";
import { adoptionEmailHtml } from "./adoptionEmail";
import { LEGACY_BRAND, type MailBrand } from "./mailBrand";
import { sponsorInstructions } from "./sponsorMail";
import { campaignShareText, campaignUrl } from "./campaignShare";

/** The donor's adoption email (subject, plain text, festive HTML). Used on adoption and by "Email me this list". */
export function adoptionMail(opts: { sponsorName: string; row: ChildRow; all: ChildRow[]; link: string; brand?: MailBrand }) {
  const { row, all, link } = opts;
  const b = opts.brand ?? LEGACY_BRAND;
  const c = toPublic(row, all);
  const name = sponsorChildName(row);
  const anon = opts.sponsorName === "Anonymous sponsor" || !opts.sponsorName.trim();
  const first = anon ? null : opts.sponsorName.split(" ")[0];
  const text = `${anon ? "Hello," : `Hi ${first},`}\n\n${b.christmas ? "Thank you for making Christmas magical!" : "Thank you for making a difference!"}\n\n${sponsorInstructions(c, name, b.w.child)}\n\nOpen your private My ${b.w.children} checklist to mark purchased items and select Done shopping:\n${link}\n\nKeep this private link to yourself. Share only the public campaign message below.\n\n${opts.brand && !b.w.original ? `Know someone who’d love to help? ${campaignUrl()}` : campaignShareText()}`;
  return {
    subject: `${b.brandLabel}: ${name ? `${name}, ` : ""}${c.code}, your gift list`,
    text,
    html: adoptionEmailHtml({ childName: name, firstName: first, c, link, brand: opts.brand }),
  };
}
