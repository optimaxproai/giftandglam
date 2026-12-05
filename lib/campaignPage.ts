import { z } from "zod";

/**
 * Everything on The Tree page an organizer can edit or hide. The defaults are the 2026 wording, written with
 * {tokens} so a change to the child word, dates or gifts-per-child flows through. Unknown tokens are left as typed.
 *
 *   {child} Angel · {child_lc} angel · {a_child} an Angel · {a_child_lc} an angel
 *   {due} Dec 10 · {due_long} December 10th · {event} Dec 12 · {event_long} December 12th
 *   {min} 3–4 · {dropoff} location + address · {hours} · {mailto} ship-to · {ship_by} · {org} · {campaign} · {greeting}
 */
const t = (max: number) => z.string().trim().max(max);
export const PageSchema = z.object({
  eventLine1: t(120), eventLine2: t(120),
  intro: z.array(t(600)).max(4),
  info: t(600),
  finderTitle: t(80), finderHint: t(160),
  scoreLine: t(120),
  waysTitle: t(80),
  ways: z.array(z.object({ icon: t(4), title: t(80), text: t(240) })).max(8),
  waysButton: t(40), waysUrl: t(300).refine((u) => u === "" || /^(\/(?!\/)|https:\/\/)/.test(u), "The button link must start with / or https://"),
  treeTitle: t(80), treeSubtitle: t(160), treeEmpty: t(160),
  stepsTitle: t(80),
  steps: z.array(z.object({ title: t(80), note: t(80) })).max(8),
  giftMessages: z.array(t(400)).max(8),
  show: z.object({
    banner: z.boolean(), logo: z.boolean(), eventLines: z.boolean(), intro: z.boolean(), info: z.boolean(), infoFacts: z.boolean(), finder: z.boolean(), scoreboard: z.boolean(),
    ways: z.boolean(), waysButton: z.boolean(), tree: z.boolean(), legend: z.boolean(), giftMessage: z.boolean(), steps: z.boolean(),
    thanks: z.boolean(), impact: z.boolean(), share: z.boolean(),
  }),
});
export type PageConfig = z.infer<typeof PageSchema>;
export type PageShow = PageConfig["show"];

export const DEFAULT_PAGE: PageConfig = {
  eventLine1: "Paradigm & Oh MyMy’s Gift & Glam",
  eventLine2: "10th Annual Holiday Giving Celebration",
  intro: [
    "For 10 years, we have helped make Christmas a little brighter for children and families in our community. This year, we’ve partnered with Oh MyMy Nail & Beauty Bar to continue that tradition of giving.",
    "Together, we can make sure more children experience the joy of Christmas. Choose an angel, make a donation or give the gift of your time.",
  ],
  info: "Sponsor {a_child_lc} and you provide that child’s Christmas: shop their wish list (a minimum of {min} gifts, more if you’d like) and bring the gifts back unwrapped.",
  finderTitle: "Find Your {child}", finderHint: "Use the filters or choose an ornament.",
  scoreLine: "{left} of {total} still need a sponsor",
  waysTitle: "Ways to Donate",
  ways: [
    { icon: "♡", title: "Sponsor {a_child}", text: "Provide a child’s Christmas: a minimum of {min} gifts from their list." },
    { icon: "$", title: "Make a Donation", text: "Give any amount to support our celebration." },
    { icon: "🎁", title: "Donate Toys", text: "Not sponsoring a child? Drop off at least 3 new, unwrapped toys." },
    { icon: "★", title: "Become a Volunteer", text: "Give your time and help us spread joy." },
  ],
  waysButton: "♥ Ways to Donate", waysUrl: "/donate",
  treeTitle: "Our {child} Tree", treeSubtitle: "Choose an ornament to make Christmas bright.", treeEmpty: "The tree is being decorated",
  stepsTitle: "How to participate",
  steps: [
    { title: "Choose {a_child_lc}", note: "" },
    { title: "Shop their wish list", note: "{min} gifts minimum" },
    { title: "Return unwrapped gifts", note: "{due}" },
    { title: "Giveaway", note: "{event}" },
  ],
  giftMessages: [
    "Every child on this tree has a wish, and you can be the one who makes it come true. Choose {a_child_lc} today and give a child a Christmas to remember.",
    "For ten years, this community has shown up for its children. This Christmas, we’re asking you to help us do it again.",
    "These {child_lc}s are our neighbors’ children, right here in our community. Click an ornament to meet one and find the perfect way to bless them.",
    "Sponsor {a_child_lc} and you provide that child’s Christmas. Shop their wish list, with at least {min} gifts, and watch a small gift become a big memory.",
    "Little faces will light up on Christmas morning, and it all begins with someone like you. Pick an ornament and start a child’s story of joy.",
  ],
  show: { banner: true, logo: true, eventLines: true, intro: true, info: true, infoFacts: true, finder: true, scoreboard: true, ways: true, waysButton: true, tree: true, legend: true, giftMessage: true, steps: true, thanks: true, impact: true, share: true },
};

export function resolvePage(saved: unknown): PageConfig {
  const s = saved && typeof saved === "object" ? (saved as Partial<PageConfig>) : {};
  const merged = { ...DEFAULT_PAGE, ...s, show: { ...DEFAULT_PAGE.show, ...(s.show && typeof s.show === "object" ? s.show : {}) } };
  const ok = PageSchema.safeParse(merged);
  return ok.success ? ok.data : DEFAULT_PAGE;
}

export type TokenVars = Record<string, string>;
export const fillTokens = (s: string, v: TokenVars) => s.replace(/\{([a-z_]+)\}/g, (m, k: string) => (k in v ? v[k] : m));
