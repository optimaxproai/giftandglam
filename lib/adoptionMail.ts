import type { ChildRow } from "./types";
import { toPublic, sponsorChildName } from "./child";
import { adoptionEmailHtml } from "./adoptionEmail";
import { sponsorInstructions } from "./sponsorMail";
import { campaignShareText } from "./campaignShare";

/** The donor's adoption email (subject, plain text, festive HTML). Used on adoption and by "Email me this list". */
export function adoptionMail(opts: { sponsorName: string; row: ChildRow; all: ChildRow[]; link: string }) {
  const { row, all, link } = opts;
  const c = toPublic(row, all);
  const name = sponsorChildName(row);
  const anon = opts.sponsorName === "Anonymous sponsor" || !opts.sponsorName.trim();
  const first = anon ? null : opts.sponsorName.split(" ")[0];
  const text = `${anon ? "Hello," : `Hi ${first},`}\n\nThank you for making Christmas magical!\n\n${sponsorInstructions(c, name)}\n\nOpen your private My Angels checklist to mark purchased items and select Done shopping:\n${link}\n\nKeep this private link to yourself. Share only the public campaign message below.\n\n${campaignShareText()}`;
  return {
    subject: `Gift & Glam: ${name ? `${name}, ` : ""}${c.code}, your gift list`,
    text,
    html: adoptionEmailHtml({ childName: name, firstName: first, c, link }),
  };
}
