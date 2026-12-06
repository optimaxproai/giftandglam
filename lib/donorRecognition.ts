import type { SponsorContact } from "@/lib/sponsorContacts";

/** What the Donations tab needs to know about a donor already thanked on The Tree page (a donor and a recognized contact are matched by email). Organizers only. */
export type Recognition = {
  id: string; display: boolean; name: string; organization: string; phone: string; notes: string; links: string[];
  show_name: boolean; show_org: boolean; show_links: boolean; show_logo: boolean; hasLogo: boolean;
};
export const emailKey = (email: string) => email.trim().toLowerCase();

export function recognitionByEmail(contacts: SponsorContact[]): Record<string, Recognition> {
  const out: Record<string, Recognition> = {};
  for (const c of contacts) {
    if (!c.email) continue;
    out[emailKey(c.email)] = {
      id: c.id, display: c.display, name: c.name, organization: c.organization, phone: c.phone, notes: c.notes, links: c.links,
      show_name: !!c.show_name, show_org: !!c.show_org, show_links: !!c.show_links, show_logo: !!c.show_logo, hasLogo: !!c.logo_type,
    };
  }
  return out;
}

/** The form the existing sponsor-contact route expects. Existing details (phone, notes, links) are kept; only name, email, organization, display and the logo change. */
export function recognitionForm(opts: { rec?: Recognition; name: string; email: string; organization: string; show: boolean; logo?: File | null }): FormData {
  const r = opts.rec, fd = new FormData();
  fd.set("id", r?.id ?? "");
  fd.set("name", opts.name); fd.set("email", opts.email); fd.set("organization", opts.organization);
  fd.set("phone", r?.phone ?? ""); fd.set("notes", r?.notes ?? "");
  for (const l of r?.links ?? []) fd.append("links", l);
  fd.set("display", String(opts.show));
  fd.set("showName", String(r?.show_name ?? true)); fd.set("showOrg", String(r?.show_org ?? true));
  fd.set("showLinks", String(r?.show_links ?? true)); fd.set("showLogo", String(r?.show_logo ?? true));
  if (opts.logo) fd.set("logo", opts.logo);
  return fd;
}
