import { getCampaign } from "@/lib/campaign";
import { DEFAULT_CAMPAIGN, DEFAULT_PLATFORM, dayLabel, type CampaignConfig, type PlatformConfig } from "@/lib/campaignConfig";
import { driveFor } from "@/lib/drive";
import { workingCopy } from "@/lib/campaignDraft";
import { fillTokens, type PageConfig } from "@/lib/campaignPage";
import { activeFields } from "@/lib/intake";
import { wordsFor, type Words } from "@/lib/words";

/** The saved settings, or the 2026 defaults if the database can't be reached, so a public page never fails over settings. */
export async function loadConfig(opts?: { draft?: boolean }): Promise<{ campaign: CampaignConfig; platform: PlatformConfig }> {
  try {
    const { store } = await getCampaign();
    const cfg = await store.getConfig();
    // The organizer's preview reads the draft (or live when there is none). Callers only pass draft after checking the organizer is signed in.
    return opts?.draft ? { campaign: (await workingCopy(store)).campaign, platform: cfg.platform } : cfg;
  } catch {
    return { campaign: DEFAULT_CAMPAIGN, platform: DEFAULT_PLATFORM };
  }
}

const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");
export function tokenVars(c: CampaignConfig): Record<string, string> {
  const d = driveFor(c);
  const w = wordsFor(c);
  return {
    children: w.children, children_lc: w.childrenLc, giver: w.giver, giver_lc: w.giverLc, givers: w.givers, givers_lc: w.giversLc, a_giver: w.aGiver, program: w.program,
    child: c.childWord, child_lc: c.childWord.toLowerCase(), a_child: `${article(c.childWord)} ${c.childWord}`, a_child_lc: `${article(c.childWord)} ${c.childWord.toLowerCase()}`,
    due: dayLabel(c.dates.giftsDue) ?? d.returnByLabel, due_long: dayLabel(c.dates.giftsDue, true) ?? d.returnByLong,
    event: dayLabel(c.dates.eventDay) ?? d.giveawayLabel, event_long: dayLabel(c.dates.eventDay, true) ?? d.giveawayLong,
    min: c.gifts.minGifts, dropoff: d.returnMethod === "mail" ? d.mailInline : d.dropOffInline, hours: d.returnMethod === "mail" ? "" : d.dropOffHours, mailto: d.mailInline, ship_by: d.shipByLabel, org: c.organization, campaign: c.name, greeting: c.greeting,
  };
}

/** What the public tree needs from the settings. Plain data, safe to hand to a client component. */
export type TreeWording = {
  words: Words; headline: string; childWord: string; ctaWord: string; motif: string;
  dueShort: string; dueLong: string; eventShort: string; eventLong: string;
  dropOff: string; hours: string; giftSuggestion: string;
  /** True in the organizer's preview: the page looks and clicks like the real one, but nobody can adopt from it. */
  preview: boolean;
  page: PageConfig; show: PageConfig["show"];
  ornamentUrl: string | null; sceneUrl: string | null; logoUrl: string | null; bannerUrl: string | null;
  /** id -> label for the sponsor-visible extra intake fields that are switched on. */
  extraLabels: Record<string, string>;
};
export function treeWording(c: CampaignConfig, opts?: { draft?: boolean }): TreeWording {
  const asset = (kind: string, v: number) => (v > 0 ? `/api/design/${kind}?v=${v}${opts?.draft ? "&draft=1" : ""}` : null);
  const v = tokenVars(c);
  const f = (s: string) => fillTokens(s, v);
  const p = c.page;
  const page: PageConfig = {
    ...p,
    eventLine1: f(p.eventLine1), eventLine2: f(p.eventLine2), intro: p.intro.map(f).filter(Boolean), info: f(p.info),
    finderTitle: f(p.finderTitle), finderHint: f(p.finderHint), scoreLine: f(p.scoreLine), waysTitle: f(p.waysTitle),
    ways: p.ways.map((w) => ({ icon: w.icon, title: f(w.title), text: f(w.text) })), waysButton: f(p.waysButton),
    treeTitle: f(p.treeTitle), treeSubtitle: f(p.treeSubtitle), treeEmpty: f(p.treeEmpty), stepsTitle: f(p.stepsTitle),
    steps: p.steps.map((s) => ({ title: f(s.title), note: f(s.note) })), giftMessages: p.giftMessages.map(f).filter(Boolean),
  };
  return {
    words: wordsFor(c), headline: c.heroHeadline, childWord: c.childWord, ctaWord: c.ctaWord, motif: c.motif,
    dueShort: v.due, dueLong: v.due_long, eventShort: v.event, eventLong: v.event_long, dropOff: v.dropoff, hours: v.hours, giftSuggestion: driveFor(c).giftSuggestion, preview: !!opts?.draft,
    page, show: p.show,
    ornamentUrl: asset("ornament", c.design.ornament), sceneUrl: asset("scene", c.design.scene), logoUrl: asset("logo", c.design.logo), bannerUrl: asset("banner", c.design.banner),
    extraLabels: Object.fromEntries(activeFields(c.intake, "child").filter((x) => x.sponsor && x.id !== "favColor").map((x) => [x.id, x.label])),
  };
}
