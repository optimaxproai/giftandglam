import { SiteShell } from "@/components/Festive";
import CampaignSettings from "@/components/admin/CampaignSettings";
import { SettingsLockInline, SettingsUnlockedInline } from "@/components/admin/SettingsLock";
import { adminEmails, assistantEmails, platformUser, requireStaff } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { goLiveChecks, readyToGoLive } from "@/lib/campaignConfig";
import { hasChanges, workingCopy } from "@/lib/campaignDraft";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { isLockedTab, isTab } from "@/lib/settingsTabs";

export const dynamic = "force-dynamic";

/** Gifts, sponsors, privacy, team, go-live and account are always open. The tabs that define the campaign itself open with the code. */
export default async function SettingsPage({ searchParams }: { searchParams?: { tab?: string } }) {
  const user = await requireStaff("config");
  const { store } = await getCampaign();
  const [season, unlocked, lock] = await Promise.all([store.getSettings(), settingsUnlocked(), store.getLock()]);
  const cfg = await store.getConfig();
  const work = await workingCopy(store);
  const isPlatform = unlocked && !!(await platformUser());
  const [rows, archive] = await Promise.all([store.list(), store.listArchive()]);
  const access = await store.getAssistantAccess();
  const ctx = { role: user.role, assistants: user.role === "organizer" ? assistantEmails() : [], assistantFamilies: access.families, assistantGrantedBy: access.grantedBy, assistantGrantedAt: access.grantedAt, email: user.email, maxAge: season.maxAge, maxAgeConfirmed: season.maxAgeConfirmed, organizers: adminEmails(), approvedChildren: rows.filter((r) => r.approved).length, archive };
  const wanted = isTab(searchParams?.tab) ? searchParams.tab : unlocked ? "campaign" : "gifts";
  return (
    <SiteShell admin>
      <div className="page-h">
        <div><h2>Settings</h2><p className="muted">Signed in as {user.email}.</p></div>
        {unlocked ? <SettingsUnlockedInline /> : <SettingsLockInline hasCode={!!lock} />}
      </div>
      <CampaignSettings unlocked={unlocked} initialTab={!unlocked && isLockedTab(wanted) ? "gifts" : wanted} hasDraft={!!work.draft && hasChanges(work.live, work.campaign)} initialCampaign={work.campaign} initialPlatform={isPlatform ? cfg.platform : null} ctx={ctx} initialMode={searchParams?.tab || readyToGoLive(goLiveChecks(work.campaign, cfg.platform, { organizers: ctx.organizers.length, approvedChildren: ctx.approvedChildren })) ? "all" : "wizard"} />
    </SiteShell>
  );
}
