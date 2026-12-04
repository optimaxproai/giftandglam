import { SiteShell } from "@/components/Festive";
import CampaignSettings from "@/components/admin/CampaignSettings";
import { isTab } from "@/lib/settingsTabs";
import { adminEmails, platformUser, requireAdmin } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { goLiveChecks } from "@/lib/campaignConfig";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams?: { tab?: string } }) {
  const user = await requireAdmin();
  const { store } = await getCampaign();
  const cfg = await store.getConfig();
  const isPlatform = !!(await platformUser());
  const [rows, archive, season] = await Promise.all([store.list(), store.listArchive(), store.getSettings()]);
  const ctx = { email: user.email, maxAge: season.maxAge, maxAgeConfirmed: season.maxAgeConfirmed, organizers: adminEmails(), approvedChildren: rows.filter((r) => r.approved).length, archive };
  return (
    <SiteShell admin>
      <div className="page-h"><div><h2>Settings</h2><p className="muted">Campaign, look, home page, intake form and your account. Signed in as {user.email}.</p></div></div>
      <CampaignSettings initialTab={isTab(searchParams?.tab) ? searchParams.tab : "campaign"} initialCampaign={cfg.campaign} initialPlatform={isPlatform ? cfg.platform : null} ctx={ctx} checks={goLiveChecks(cfg.campaign, cfg.platform, { organizers: ctx.organizers.length, approvedChildren: ctx.approvedChildren })} />
    </SiteShell>
  );
}
