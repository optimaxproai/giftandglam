import Link from "next/link";
import { SiteShell } from "@/components/Festive";
import PreviewClient from "@/components/admin/PreviewClient";
import { requireStaff } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { goLiveChecks } from "@/lib/campaignConfig";
import { describeChanges, hasChanges, lockedPartsEqual, workingCopy } from "@/lib/campaignDraft";
import { settingsUnlocked } from "@/lib/settingsAccess";

export const dynamic = "force-dynamic";

/** The preview page: your unpublished draft shown as sponsors will see it, with the only Make this live button. */
export default async function PreviewPage() {
  await requireStaff("config");
  const { store } = await getCampaign();
  const [{ live, draft }, unlocked] = await Promise.all([workingCopy(store), settingsUnlocked()]);
  const changed = draft && hasChanges(live, draft.campaign) ? draft : null;
  const cfg = await store.getConfig();
  const blocked = changed ? goLiveChecks({ ...changed.campaign, termsAcceptedAt: cfg.campaign.termsAcceptedAt || changed.campaign.termsAcceptedAt }, cfg.platform, { organizers: 0, approvedChildren: 0 }).filter((k) => k.required && !k.ok).map((k) => k.label) : [];
  return (
    <SiteShell admin>
      <div className="page-h">
        <div><h2>Preview</h2><p className="muted">This is your draft. Nothing here is live until you press Make this live.</p></div>
        <Link className="btn ghost sm" href="/admin/settings">← Back to settings</Link>
      </div>
      {changed ? (
        <PreviewClient
          changes={describeChanges(live, changed.campaign)}
          savedAt={changed.savedAt}
          savedBy={changed.savedBy}
          blocked={blocked}
          needsCode={!unlocked && !lockedPartsEqual(live, changed.campaign)}
          intakeChanged={describeChanges(live, changed.campaign).includes("Intake form questions")}
        />
      ) : (
        <section className="panel">
          <h3>No unpublished changes</h3>
          <p className="muted">What you see on the public page is exactly what is saved in Settings. Change something under Settings and it will appear here as a draft first.</p>
          <div className="acts"><Link className="btn sm" href="/admin/settings">Open Settings</Link><a className="btn ghost sm" href="/" target="_blank" rel="noopener noreferrer">View the live page</a></div>
        </section>
      )}
    </SiteShell>
  );
}
