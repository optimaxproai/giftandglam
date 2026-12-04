import { SiteShell } from "@/components/Festive";
import CampaignSettings from "@/components/admin/CampaignSettings";
import AccountSection from "@/components/admin/AccountSection";
import { SettingsLockBar, SettingsLockPanel } from "@/components/admin/SettingsLock";
import { adminEmails, platformUser, requireAdmin } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { goLiveChecks } from "@/lib/campaignConfig";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { isTab } from "@/lib/settingsTabs";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams?: { tab?: string } }) {
  const user = await requireAdmin();
  const { store } = await getCampaign();
  const season = await store.getSettings();
  const head = <div className="page-h"><div><h2>Settings</h2><p className="muted">Signed in as {user.email}.</p></div></div>;

  // Locked: the campaign settings are neither shown nor sent to the browser. Account stays available.
  if (!(await settingsUnlocked())) {
    return (
      <SiteShell admin>
        {head}
        <SettingsLockPanel hasCode={!!(await store.getLock())} />
        <h3 style={{ margin: "18px 0 8px" }}>Account &amp; sign-in</h3>
        <AccountSection email={user.email} maxAge={season.maxAge} maxAgeConfirmed={season.maxAgeConfirmed} />
      </SiteShell>
    );
  }

  const cfg = await store.getConfig();
  const isPlatform = !!(await platformUser());
  const [rows, archive] = await Promise.all([store.list(), store.listArchive()]);
  const ctx = { email: user.email, maxAge: season.maxAge, maxAgeConfirmed: season.maxAgeConfirmed, organizers: adminEmails(), approvedChildren: rows.filter((r) => r.approved).length, archive };
  return (
    <SiteShell admin>
      {head}
      <SettingsLockBar />
      <CampaignSettings initialTab={isTab(searchParams?.tab) ? searchParams.tab : "campaign"} initialCampaign={cfg.campaign} initialPlatform={isPlatform ? cfg.platform : null} ctx={ctx} checks={goLiveChecks(cfg.campaign, cfg.platform, { organizers: ctx.organizers.length, approvedChildren: ctx.approvedChildren })} />
    </SiteShell>
  );
}
