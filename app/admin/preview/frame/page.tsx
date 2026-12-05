import { SiteShell } from "@/components/Festive";
import HouseholdForm from "@/components/admin/HouseholdForm";
import PublicHome from "@/components/PublicHome";
import { requireStaff } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { loadConfig } from "@/lib/campaignView";

export const dynamic = "force-dynamic";

/**
 * What the organizer sees inside the preview window: the real public page, or the real intake form, built from the
 * unpublished draft. Organizers only. Nothing here can adopt a child or save a family.
 */
export default async function PreviewFrame({ searchParams }: { searchParams?: { view?: string } }) {
  await requireStaff("config");
  if (searchParams?.view === "intake") {
    const [{ campaign }, season] = await Promise.all([loadConfig({ draft: true }), getCampaign().then((c) => c.store.getSettings())]);
    return (
      <SiteShell admin draft>
        <section className="panel" aria-label="Intake form preview">
          <p className="banner-warn" role="note">Preview only. This is the family intake form as it will look once your draft is live. Nothing here is saved.</p>
          <fieldset disabled style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <HouseholdForm maxAge={season.maxAge} confirmed={season.maxAgeConfirmed} intake={campaign.intake} />
          </fieldset>
        </section>
      </SiteShell>
    );
  }
  return <PublicHome draft />;
}
