import { SiteShell } from "@/components/Festive";
import CampaignSettings from "@/components/admin/CampaignSettings";
import { platformUser, requireAdmin } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";

export const dynamic = "force-dynamic";

export default async function CampaignSettingsPage() {
  await requireAdmin();
  const { store } = await getCampaign();
  const cfg = await store.getConfig();
  const isPlatform = !!(await platformUser());
  return (
    <SiteShell admin>
      <div className="page-h"><div><h2>Campaign settings</h2><p className="muted">Name, dates, look and wording for this campaign.</p></div></div>
      <CampaignSettings initialCampaign={cfg.campaign} initialPlatform={isPlatform ? cfg.platform : null} />
    </SiteShell>
  );
}
