import { getSponsorStore } from "@/lib/review-sponsorship";
import { SiteShell } from "@/components/Festive";
import InteractiveTree from "@/components/InteractiveTree";
import { publicTree } from "@/lib/child";
import { campaignImpact, type CampaignImpact as Totals } from "@/lib/campaignImpact";
import { sponsorSession } from "@/lib/sponsor-session";
import CampaignImpact from "@/components/CampaignImpact";
import { getCampaign } from "@/lib/campaign";
import SponsorsList from "@/components/SponsorsList";
import { adminUser } from "@/lib/auth";
import { loadConfig, treeWording } from "@/lib/campaignView";
import { paletteCss } from "@/lib/campaignConfig";
import { publicSponsors, type PublicSponsor } from "@/lib/sponsorContacts";
import ShareCampaign from "@/components/ShareCampaign";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
export async function generateMetadata() {
  const { campaign } = await loadConfig();
  const w = treeWording(campaign).page;
  return { title: [w.eventLine1, w.eventLine2].filter(Boolean).join(" — ") || campaign.name };
}

export default async function Home({searchParams}: {searchParams?: {angel?: string}}) {
  let kids: ReturnType<typeof publicTree> = [];
  let totals: Totals | null = null;
  let failed = false;
  let hasSponsorSession = false;
  try {
    const store = await getSponsorStore();
    const rows = await store.list();
    kids = publicTree(rows);
    const token = sponsorSession();
    const [stats, session] = await Promise.allSettled([
      Promise.all([store.listGiftItems(),store.listDonationOffers()]).then(([items,offers])=>campaignImpact(rows,items,offers)),
      token ? store.sponsorByToken(token) : Promise.resolve(null),
    ]);
    if (stats.status === "fulfilled") totals = stats.value;
    hasSponsorSession = session.status === "fulfilled" && !!session.value;
  } catch { failed = true; }
  // Public: name, business and website only. Contact details and notes stay organizer-only.
  const { campaign: cfg, platform } = await loadConfig();
  let sponsors: PublicSponsor[] = [];
  try { sponsors = publicSponsors(await (await getCampaign()).store.listSponsorContacts()); } catch { sponsors = []; }
  if (platform.paused && !(await adminUser())) return <SiteShell><section className="panel" style={{ textAlign: "center", marginTop: 24 }}><h2>{cfg.name}</h2><p>{platform.pauseMessage}</p></section></SiteShell>;
  return <SiteShell hero={<InteractiveTree key={searchParams?.angel || "tree"} kids={kids} failed={failed} totals={totals} initialCode={searchParams?.angel} hasSponsorSession={hasSponsorSession} w={treeWording(cfg)}/> }>
    {paletteCss(cfg.palette) && <style>{paletteCss(cfg.palette)}</style>}
    {platform.paused && <div className="banner-warn" role="status">{platform.pauseMessage}</div>}
    {cfg.page.show.thanks && <p className="campaign-thanks">{cfg.welcome}</p>}
    {totals && cfg.page.show.impact && <CampaignImpact totals={totals} year={cfg.year} childWord={cfg.childWord} christmas={cfg.tradition === "christmas"}/>}
    {cfg.sponsors.showOnTree && (sponsors.length ? <SponsorsList sponsors={sponsors}/> : (await adminUser()) && <p className="banner-warn" role="note">Organizers only: the Our Sponsors section appears here once a sponsor is set to Display. Tick Display (and upload a logo) under <a href="/admin/sponsors">Sponsors &amp; Donations</a>, Sponsor contacts.</p>)}
    {cfg.page.show.share && <ShareCampaign/>}
  </SiteShell>;
}
