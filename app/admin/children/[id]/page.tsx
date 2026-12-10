import Link from "next/link";
import { readGiftCards } from "@/lib/giftCards";
import { ageShort } from "@/lib/age";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/Festive";
import { Ornament } from "@/components/Ornament";
import ChildEditor from "@/components/admin/ChildEditor";
import { loadConfig } from "@/lib/campaignView";
import SponsorshipPanel from "@/components/admin/SponsorshipPanel";
import { getCampaign } from "@/lib/campaign";
import { displaySponsorName, donorNames } from "@/lib/sponsorDisplay";
import { requireAdmin } from "@/lib/auth";
import { allChildren } from "@/lib/data";
import { onTree, pad } from "@/lib/child";
import TreeToggle from "@/components/admin/TreeToggle";
import { STATUS_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminChild({ params }: { params: { id: string } }) {
  await requireAdmin();
  const all = await allChildren();
  const c = all.find((x) => x.id === params.id);
  if (!c) notFound();
  const fam = c.family;
  const store = (await getCampaign()).store;
  const donors = donorNames(await store.listDonationOffers());
  const gifts = (await store.listGiftItems([c.id])).filter((g) => g.active);
  const onPublicTree = onTree(c);
  const sibs = all.filter((x) => x.family_id === c.family_id && x.id !== c.id);

  return (
    <SiteShell admin>
      <div className="page-h">
        <div>
          <Link href="/admin/children" className="btn ghost sm">← All children</Link>
          <h2 style={{ marginTop: 10 }}>{c.full_name} <span className="muted" style={{ fontFamily: "var(--font-body)", fontSize: "1rem" }}>No. {pad(c.no)}</span></h2>
          <div className="chips" style={{ marginTop: 6 }}>
            <span className={`pill ${c.status}`}>{STATUS_LABEL[c.status]}</span>
            <TreeToggle childId={c.id} on={c.approved} canPublish={c.decision === "approved" && !!c.angel_code} />
            {onPublicTree ? <Link href={`/angel/${c.id}`} className="chip">See the public page</Link> : <span className="muted">Not on the tree, so there is no public page yet.</span>}
          </div>
        </div>
      </div>
      <div className="cols">
        <ChildEditor
          child={{ id: c.id, fullName: c.full_name, age: c.age, ageMonths: c.age_months ?? null, gender: c.gender, tops: c.tops || "", coatSize: c.coat_size || "", bottoms: c.bottoms || "", shoes: c.shoes || "", wants: c.wants, needs: c.needs, faves: c.faves, favColor: c.fav_color || "", giftCards: readGiftCards(c), photo: !!c.photo_path, photoPublic: c.photo_public, approved: c.approved, notes: c.organizer_notes || "", extra: c.extra || {} }}
          family={{ parentName: fam?.parent_name || "", phone: fam?.phone || "", email: fam?.email || "", story: fam?.story || "", extra: fam?.extra || {} }}
          intake={(await loadConfig()).campaign.intake}
          gifts={gifts}
        />
        <div style={{ display: "grid", gap: 16 }}>
          <div className="panel private">
            <h3 style={{ marginBottom: 10 }}>{sibs.length ? `Other children in this family (${sibs.length})` : "Other children in this family"}</h3>
            {sibs.length === 0 ? (
              <p className="muted">{c.first_name} is the only child on this request. A second email from the same parent joins this family automatically when the phone or email matches.</p>
            ) : (
              <div className="sibs">
                {sibs.map((s) => (
                  <Link key={s.id} href={`/admin/children/${s.id}`} className="sib">
                    <Ornament id={s.id} name={s.first_name} photo={!!s.photo_path} />
                    <div style={{ flex: 1 }}><b>{s.full_name}</b> <span className="muted">{s.age != null ? `· ${ageShort(s.age, s.age_months)}` : ""}</span></div>
                    <span className={`pill ${s.status}`}>{STATUS_LABEL[s.status]}</span>
                  </Link>
                ))}
              </div>
            )}
            {fam && <p className="muted" style={{ marginTop: 10, fontSize: ".8rem" }}>Received {new Date(fam.created_at).toLocaleDateString()}{fam.source_label ? ` from ${fam.source_label}` : ""}</p>}
          </div>
          <SponsorshipPanel id={c.id} status={c.status} gift={c.gift_card_status as "none" | "pledged" | "received"} sponsor={c.sponsor ? { id: c.sponsor.id, name: displaySponsorName(c.sponsor, donors).name, email: c.sponsor.email, phone: c.sponsor.phone, adopted: c.claimed_at ? new Date(c.claimed_at).toLocaleDateString() : null } : null} />
          {readGiftCards(c).length > 0 && <div className="panel"><h3 style={{ marginBottom: 6 }}>Gift cards requested</h3><ul className="list">{readGiftCards(c).map((gift, i) => <li key={i}>${gift.amount} {gift.store}</li>)}</ul></div>}
        </div>
      </div>
    </SiteShell>
  );
}
