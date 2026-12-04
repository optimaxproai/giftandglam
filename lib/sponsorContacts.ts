import { z } from "zod";

const optionalText = (limit: number) => z.string().trim().max(limit).default("");
export const SponsorContactSchema = z.object({
  name: z.string().trim().min(1, "Enter a sponsor name.").max(160),
  organization: optionalText(160),
  email: z.union([z.literal(""), z.string().trim().email().max(200)]),
  phone: optionalText(60),
  links: z.array(z.string().trim().url().max(500).refine((url) => /^https?:\/\//i.test(url), "Use a web link beginning with https:// or http://.")).max(10),
  notes: optionalText(2000),
  display: z.boolean().default(false),
  /** Which parts of a displayed sponsor appear on The Tree page. */
  show_name: z.boolean().optional(),
  show_org: z.boolean().optional(),
  show_links: z.boolean().optional(),
  show_logo: z.boolean().optional(),
});
export type SponsorContactInput = z.infer<typeof SponsorContactSchema>;
export type SponsorContact = SponsorContactInput & { id: string; flyer_name: string | null; logo_type: string | null };
export type SponsorLogo = { logo_type: string; logo_data: string };
export const LOGO_MAX_BYTES = 1024 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type SponsorFlyer = { flyer_name: string; flyer_type: string; flyer_data: string };
export const FLYER_MAX_BYTES = 2 * 1024 * 1024;
export const CONTACT_COLUMNS = "id,name,organization,email,phone,links,notes,flyer_name,display,show_name,show_org,show_links,show_logo,logo_type";

/**
 * The only shape of a sponsor contact that may appear on the public tree page: name, business, website
 * links and (when uploaded) a logo. Only sponsors an organizer ticked "Display" appear at all. Email,
 * phone, organizer notes and flyers are organizer-only and never leave here.
 */
export type PublicSponsor = { id: string; name: string; organization: string; links: string[]; hasLogo: boolean };
export const publicSponsors = (contacts: SponsorContact[]): PublicSponsor[] =>
  contacts.filter((c) => c.display).map((c) => ({
    id: c.id,
    name: c.show_name === false ? "" : c.name,
    organization: c.show_org === false ? "" : c.organization,
    links: c.show_links === false ? [] : c.links.filter((l) => /^https?:\/\//i.test(l)),
    hasLogo: c.show_logo !== false && !!c.logo_type,
  })).filter((s) => s.name || s.organization || s.links.length || s.hasLogo);
