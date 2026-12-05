import { z } from "zod";
import { DEFAULT_INTAKE, IntakeConfigSchema, resolveIntake } from "./intake";
import { DEFAULT_PAGE, PageSchema, resolvePage, type PageConfig } from "./campaignPage";

/**
 * Campaign settings an organizer controls, and platform settings only OptiMaxProAI controls.
 * Defaults reproduce the 2026 Christmas angel tree exactly, so nothing changes until someone edits a setting.
 */

export type MotifId = "tree" | "gift" | "star" | "heart" | "snow" | "lantern" | "candle" | "sun";
/** `ready` motifs are available to every organizer. The rest need the platform switch "More artwork". */
export const MOTIFS: { id: MotifId; name: string; note: string; child: string; cta: string; ready: boolean }[] = [
  { id: "tree", name: "Tree", note: "Round ornaments on a tree", child: "Angel", cta: "Adopt an Angel", ready: true },
  { id: "gift", name: "Gift boxes", note: "Wrapped boxes to open", child: "Gift", cta: "Pick a Gift Box", ready: true },
  { id: "star", name: "Stars", note: "A sky of stars", child: "Star", cta: "Choose a Star", ready: true },
  { id: "heart", name: "Hearts", note: "Simple and year-round", child: "Heart", cta: "Pick a Heart", ready: false },
  { id: "snow", name: "Snowflakes", note: "Winter, no holiday tie", child: "Snowflake", cta: "Pick a Snowflake", ready: false },
  { id: "lantern", name: "Lanterns", note: "Festival of lights style", child: "Lantern", cta: "Light a Lantern", ready: false },
  { id: "candle", name: "Candles", note: "Menorah or Kwanzaa style", child: "Candle", cta: "Light a Candle", ready: false },
  { id: "sun", name: "Sunbursts", note: "Spring, back to school", child: "Sunburst", cta: "Pick a Sunburst", ready: false },
];
export const MOTIF_IDS = MOTIFS.map((m) => m.id) as [MotifId, ...MotifId[]];

export const TRADITIONS = [
  { id: "christmas", name: "Christmas", greeting: "Merry Christmas" },
  { id: "hanukkah", name: "Hanukkah", greeting: "Happy Hanukkah" },
  { id: "kwanzaa", name: "Kwanzaa", greeting: "Happy Kwanzaa" },
  { id: "diwali", name: "Diwali", greeting: "Happy Diwali" },
  { id: "eid", name: "Eid", greeting: "Eid Mubarak" },
  { id: "lunar", name: "Lunar New Year", greeting: "Happy New Year" },
  { id: "winter", name: "Winter / non-religious", greeting: "Happy Holidays" },
  { id: "none", name: "No celebration", greeting: "Thinking of you" },
] as const;
export const TRADITION_IDS = TRADITIONS.map((t) => t.id) as [string, ...string[]];

/** Color sets. `bg` is the deep header color, `accent` the highlight (buttons, ornaments). */
export const PALETTES = [
  { id: "evergreen", name: "Evergreen & gold", bg: "#14573a", deep: "#0c2a20", accent: "#e6b440" },
  { id: "berry", name: "Berry & cream", bg: "#7a1233", deep: "#3d0a1a", accent: "#f2c14e" },
  { id: "midnight", name: "Midnight & silver", bg: "#13214a", deep: "#0a1228", accent: "#cfd8e8" },
  { id: "violet", name: "Purple & green", bg: "#4b2a7a", deep: "#26163f", accent: "#7ddc9a" },
  { id: "sunrise", name: "Sunrise", bg: "#b8481a", deep: "#5e230c", accent: "#ffd27a" },
] as const;
export const PALETTE_IDS = PALETTES.map((p) => p.id) as [string, ...string[]];

export const CAMPAIGN_TYPES = [
  { id: "season", name: "Seasonal giving", note: "December holiday drive", ready: true },
  { id: "school", name: "Back to school", note: "Supplies and clothing", ready: true },
  { id: "care", name: "Children in care", note: "Hospital or long-term illness", ready: true },
  { id: "agingout", name: "Youth aging out of foster care", note: "Launch kits for young adults leaving care", ready: true },
  { id: "relief", name: "Disaster relief", note: "Families rebuilding", ready: true },
  { id: "food", name: "Food & essentials", note: "Pantry and household needs", ready: true },
  { id: "custom", name: "Custom campaign", note: "Build your own", ready: true },
] as const;
export const CAMPAIGN_TYPE_IDS = CAMPAIGN_TYPES.map((t) => t.id) as [string, ...string[]];

const text = (max: number, min = 0) => z.string().trim().min(min).max(max);
const day = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-12-10.")]);

export const CampaignConfigSchema = z.object({
  type: z.enum(CAMPAIGN_TYPE_IDS),
  name: text(120, 1),
  year: z.number().int().min(2024).max(2100),
  organization: text(160),
  welcome: text(300),
  heroHeadline: text(120, 1),
  dates: z.object({ registerFrom: day, registerUntil: day, treeOpens: day, giftsDue: day, eventDay: day }),
  motif: z.enum(MOTIF_IDS),
  tradition: z.enum(TRADITION_IDS),
  greeting: text(60, 1),
  childWord: text(24, 1),
  sponsorWord: text(24, 1),
  /** What the campaign itself is called in headings and emails: "Virtual Angel Tree", "Giving Tree", "Launch Fund". */
  programWord: text(40, 1),
  ctaWord: text(40, 1),
  palette: z.enum(PALETTE_IDS),
  gifts: z.object({
    dropOffLocation: text(160),
    dropOffAddress: text(240),
    dropOffHours: text(160),
    dropOffInstructions: text(300),
    minGifts: text(12, 1),
    /** How gifts get back to the organization: handed in, mailed/shipped (for example bought on Amazon), or either. */
    returnMethod: z.enum(["dropoff", "mail", "both"]),
    mailTo: text(160),
    mailAddress: text(240),
    /** Last day a package may arrive. Earlier than the gifts-due date so late packages never miss it. */
    shipBy: day,
    mailInstructions: text(300),
  }),
  sponsors: z.object({ showOnTree: z.boolean(), maxPerSponsor: z.number().int().min(0).max(500) }),
  messages: z.object({ notifyEmails: z.array(z.string().trim().email().max(200)).max(10) }),
  page: PageSchema,
  intake: IntakeConfigSchema,
  /** Uploaded artwork. 0 = none; a number is the version, so a new upload is never served from a stale cache. */
  design: z.object({ ornament: z.number().int().min(0), scene: z.number().int().min(0), logo: z.number().int().min(0), banner: z.number().int().min(0) }),
  termsAcceptedBy: text(200),
  termsAcceptedAt: text(40),
});
export type CampaignConfig = z.infer<typeof CampaignConfigSchema>;

export const DEFAULT_CAMPAIGN: CampaignConfig = {
  type: "season",
  name: "Christmas Gift Drive 2026",
  year: 2026,
  organization: "Paradigm & Oh MyMy's Gift & Glam",
  welcome: "Thank you for helping make Christmas brighter for a child!",
  heroHeadline: "Help us bless a child this Christmas.",
  dates: { registerFrom: "", registerUntil: "", treeOpens: "", giftsDue: "2026-12-10", eventDay: "2026-12-12" },
  motif: "tree",
  tradition: "christmas",
  greeting: "Merry Christmas",
  childWord: "Angel",
  sponsorWord: "Sponsor",
  programWord: "Virtual Angel Tree",
  ctaWord: "Adopt an Angel",
  palette: "evergreen",
  gifts: {
    dropOffLocation: "Oh MyMy Nail & Beauty Bar",
    dropOffAddress: "4960 Redan Road, Suite F, Stone Mountain, GA 30088",
    dropOffHours: "M–S 9:00 AM – 7:00 PM",
    dropOffInstructions: "",
    minGifts: "3–4",
    returnMethod: "both",
    mailTo: "Oh MyMy Nail & Beauty Bar",
    mailAddress: "4960 Redan Road, Suite F, Stone Mountain, GA 30088",
    shipBy: "2026-12-08",
    mailInstructions: "",
  },
  sponsors: { showOnTree: true, maxPerSponsor: 0 },
  messages: { notifyEmails: [] },
  page: DEFAULT_PAGE,
  intake: DEFAULT_INTAKE,
  design: { ornament: 0, scene: 0, logo: 0, banner: 0 },
  termsAcceptedBy: "",
  termsAcceptedAt: "",
};

/** Locked settings. Only a platform user (OptiMaxProAI) can read or change these. */
export const PlatformConfigSchema = z.object({
  plan: z.enum(["community", "standard", "pro"]),
  limits: z.object({
    maxChildren: z.number().int().min(1).max(100000),
    maxOrganizers: z.number().int().min(1).max(1000),
    emailsPerMonth: z.number().int().min(0).max(10000000),
  }),
  features: z.object({
    moreCampaignTypes: z.boolean(),
    moreArtwork: z.boolean(),
    textMessages: z.boolean(),
    aiHelpers: z.boolean(),
    partnerAgencies: z.boolean(),
  }),
  poweredBy: z.boolean(),
  paused: z.boolean(),
  pauseMessage: text(300),
  legalText: text(1500),
  requireTerms: z.boolean(),
});
export type PlatformConfig = z.infer<typeof PlatformConfigSchema>;

export const DEFAULT_PLATFORM: PlatformConfig = {
  plan: "community",
  limits: { maxChildren: 300, maxOrganizers: 5, emailsPerMonth: 5000 },
  features: { moreCampaignTypes: false, moreArtwork: false, textMessages: false, aiHelpers: false, partnerAgencies: false },
  poweredBy: true,
  paused: false,
  pauseMessage: "This campaign is taking a short break. Please check back soon.",
  legalText: "Child information is used only to run this campaign, is shown to the public by first name and age only, and is removed on the date the organizers choose.",
  requireTerms: true,
};

/** Merge saved JSON over the defaults so a field added later never breaks an older saved campaign. */
export function resolveCampaign(saved: unknown): CampaignConfig {
  const merged = { ...DEFAULT_CAMPAIGN, ...(saved && typeof saved === "object" ? saved : {}) } as CampaignConfig;
  merged.dates = { ...DEFAULT_CAMPAIGN.dates, ...(merged.dates || {}) };
  merged.gifts = { ...DEFAULT_CAMPAIGN.gifts, ...(merged.gifts || {}) };
  merged.sponsors = { ...DEFAULT_CAMPAIGN.sponsors, ...(merged.sponsors || {}) };
  merged.messages = { ...DEFAULT_CAMPAIGN.messages, ...(merged.messages || {}) };
  merged.page = resolvePage(merged.page);
  merged.intake = resolveIntake(merged.intake);
  merged.design = { ...DEFAULT_CAMPAIGN.design, ...(merged.design || {}) };
  const ok = CampaignConfigSchema.safeParse(merged);
  return ok.success ? ok.data : DEFAULT_CAMPAIGN;
}
export function resolvePlatform(saved: unknown): PlatformConfig {
  const base = saved && typeof saved === "object" ? (saved as Partial<PlatformConfig>) : {};
  const merged = { ...DEFAULT_PLATFORM, ...base, limits: { ...DEFAULT_PLATFORM.limits, ...(base.limits || {}) }, features: { ...DEFAULT_PLATFORM.features, ...(base.features || {}) } };
  const ok = PlatformConfigSchema.safeParse(merged);
  return ok.success ? ok.data : DEFAULT_PLATFORM;
}

/** What this organizer may choose, given the platform switches. Enforced on the server, mirrored in the form. */
export function allowedChoices(platform: PlatformConfig) {
  return {
    types: CAMPAIGN_TYPES.filter((t) => t.ready || platform.features.moreCampaignTypes).map((t) => t.id as string),
    motifs: MOTIFS.filter((m) => m.ready || platform.features.moreArtwork).map((m) => m.id as string),
  };
}
export function violatesPlatform(cfg: CampaignConfig, platform: PlatformConfig): string | null {
  const a = allowedChoices(platform);
  if (!a.types.includes(cfg.type)) return "That campaign type isn't available yet.";
  if (!a.motifs.includes(cfg.motif)) return "That artwork isn't available yet.";
  return null;
}

export const paletteFor = (id: string) => PALETTES.find((p) => p.id === id) ?? PALETTES[0];

/** CSS variable overrides for the chosen palette. Empty for the default so the original look is untouched. */
export function paletteCss(id: string): string {
  if (id === "evergreen") return "";
  const p = paletteFor(id);
  return `:root{--pine:${p.bg};--night:${p.deep};--gold:${p.accent}}`;
}

/** Whole-date label such as "Dec 10" from an ISO day, or null when no date is set. */
export function dayLabel(iso: string, long = false): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const text = d.toLocaleDateString("en-US", { month: long ? "long" : "short", day: "numeric", timeZone: "UTC" });
  if (!long) return text;
  const n = d.getUTCDate(), suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] || "th";
  return `${text}${suffix}`; // "December 10th", the way the page has always read
}

/** The sentence an organizer confirms before going live. Needs a lawyer's review before real customers see it. */
export const RESPONSIBILITY_TEXT = "I will review the Privacy Policy and Terms of Use with my organization's council, and I accept responsibility for how this campaign collects and uses families' information.";

export type GoLiveCheck = {
  label: string;
  ok: boolean;
  hint?: string;
  /** Required checks block going live. Recommended ones are nudges only. */
  required: boolean;
  /** Where "Fix" goes: a wizard step, a Settings tab, or another page. */
  fix: { step?: number; tab?: import("./settingsTabs").Tab; href?: string };
};

/** Is a way for gifts to come back fully entered? Drop-off needs a place, address and hours; mail needs a ship-to, address and date. */
export function returnReady(g: CampaignConfig["gifts"]): boolean {
  const drop = !!(g.dropOffLocation.trim() && g.dropOffAddress.trim() && g.dropOffHours.trim());
  const mail = !!(g.mailTo.trim() && g.mailAddress.trim() && g.shipBy);
  return g.returnMethod === "dropoff" ? drop : g.returnMethod === "mail" ? mail : drop && mail;
}

/**
 * Real checks against the saved settings. Nothing here is a guess: each one is true or false from data.
 * Only the essentials are required; everything else is a recommendation, so going live is never held up by nice-to-haves.
 */
export function goLiveChecks(c: CampaignConfig, platform: PlatformConfig | null, ctx: { organizers: number; approvedChildren: number }): GoLiveCheck[] {
  void platform;
  const d = c.dates, g = c.gifts;
  const returnLabel = g.returnMethod === "mail" ? "Mail-in address and order-by date entered" : g.returnMethod === "both" ? "Drop-off (location, address, hours) and mail-in (address, order-by date) entered" : "Drop-off location, address and hours entered";
  return [
    { required: true, label: "Campaign name set", ok: !!c.name.trim(), fix: { step: 0 } },
    { required: true, label: "Gifts-due date entered", ok: !!d.giftsDue, hint: "Set it under Dates & gifts back.", fix: { step: 1 } },
    { required: true, label: returnLabel, ok: returnReady(g), hint: "Set it under Dates & gifts back.", fix: { step: 1 } },
    { required: true, label: "Responsibility confirmed (privacy policy and terms)", ok: !!c.termsAcceptedAt, hint: "Tick the box on the last step.", fix: { step: 6 } },
    { required: false, label: "Your organization's name entered", ok: !!c.organization.trim(), fix: { step: 0 } },
    { required: false, label: "Headline and welcome message set", ok: !!(c.heroHeadline && c.welcome), fix: { step: 0 } },
    { required: false, label: "Giveaway day entered", ok: !!d.eventDay, fix: { step: 1 } },
    { required: false, label: "Your logo added", ok: c.design.logo > 0, fix: { step: 3 } },
    { required: false, label: "Your own ornament artwork added", ok: c.design.ornament > 0, fix: { step: 3 } },
    { required: false, label: "At least two organizers can sign in", ok: ctx.organizers >= 2, hint: "So you are never locked out.", fix: { tab: "team" } },
    { required: false, label: "At least one child approved and on the tree", ok: ctx.approvedChildren > 0, hint: "You can go live first and add families after.", fix: { href: "/admin/households" } },
  ];
}
/** True when every required check passes. */
export const readyToGoLive = (checks: GoLiveCheck[]) => checks.filter((k) => k.required).every((k) => k.ok);

/** The same dates one year later, for starting next year's campaign from this one. */
export function nextYear(c: CampaignConfig): CampaignConfig {
  const bump = (iso: string) => (/^\d{4}-/.test(iso) ? String(+iso.slice(0, 4) + 1) + iso.slice(4) : iso);
  const year = c.year + 1;
  const name = c.name.includes(String(c.year)) ? c.name.replace(String(c.year), String(year)) : c.name;
  return { ...c, year, name, dates: { registerFrom: bump(c.dates.registerFrom), registerUntil: bump(c.dates.registerUntil), treeOpens: bump(c.dates.treeOpens), giftsDue: bump(c.dates.giftsDue), eventDay: bump(c.dates.eventDay) }, termsAcceptedAt: "", termsAcceptedBy: "" };
}
