import { sponsorFacts } from "@/lib/extraLabels";
import { sponsorExtras } from "@/lib/intake";
import { ageText, ageShort } from "@/lib/age";
import Link from "next/link";
import { SiteShell } from "@/components/Festive";
import PrintButton from "@/components/admin/PrintButton";
import { requireAdmin } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { openGiftGroups, openTotals } from "@/lib/doneShopping";
import { GIFT_KIND, giftLabel } from "@/lib/giftItems";

export const dynamic = "force-dynamic";

/** Organizer-only: gifts nobody has bought, grouped by angel code, for Dec 10-12 shopping. Never linked or exposed publicly. */
export default async function Shopping({ searchParams }: { searchParams?: { scope?: string } }) {
  await requireAdmin();
  const c = await getCampaign();
  const [all, items] = await Promise.all([c.store.list(), c.store.listGiftItems()]);
  const scope = searchParams?.scope === "done" ? "done" : "all";
  const every = openGiftGroups(all, items);
  const groups = scope === "done" ? every.filter((g) => g.donorDone) : every;
  const t = openTotals(groups);
  return (
    <SiteShell admin>
      <div className="page-h">
        <div><h2>Shopping list</h2><p className="muted">Gifts nobody has bought yet, by angel. Organizer only.</p></div>
        <div className="acts"><Link href="/admin" className="btn ghost">Overview</Link><Link href="/admin/gift-report" className="btn ghost">Gift report</Link><PrintButton /></div>
      </div>
      <div className="acts no-print" style={{ marginBottom: 12 }}>
        <Link href="/admin/shopping" className={`btn sm ${scope === "all" ? "" : "ghost"}`}>All adopted angels ({every.length})</Link>
        <Link href="/admin/shopping?scope=done" className={`btn sm ${scope === "done" ? "" : "ghost"}`}>Donor finished shopping ({openTotals(every).doneAngels})</Link>
      </div>
      <p style={{ marginBottom: 12 }}><b>{t.gifts}</b> open gift{t.gifts === 1 ? "" : "s"} across <b>{t.angels}</b> angel{t.angels === 1 ? "" : "s"}.</p>
      {groups.length === 0 ? <div className="empty"><h3>Nothing to shop for</h3><p>Every requested gift is covered.</p></div> : (
        <div className="shop-list">
          {groups.map(({ child: k, open, bought, total, donorDone }) => {
            const sizes = [k.tops && `Shirt ${k.tops}`, k.coat_size && `Coat ${k.coat_size}`, k.bottoms && `Pants ${k.bottoms}`, k.shoes && `Shoes ${k.shoes}`, k.fav_color && `Favorite color ${k.fav_color}`, ...sponsorFacts({ extras: sponsorExtras(k.extra) }).map(([a, b]) => `${a} ${b}`)].filter(Boolean).join(" · ");
            return (
              <section key={k.id} className="shop-angel">
                <h3>{k.angel_code} · {(k.first_name || "").trim().split(/\s+/)[0]}<span className={`shop-badge ${donorDone ? "" : "wait"}`}>{donorDone ? "Donor finished" : "Donor still shopping"}</span></h3>
                <div className="meta">{[k.age == null ? "" : ageText(k.age, k.age_months), k.gender || ""].filter(Boolean).join(" · ")}{sizes ? ` · ${sizes}` : ""} · {bought} of {total} bought</div>
                <ul>{open.map((g) => <li key={g.id}><span>{giftLabel(g)} <span className="kind">{GIFT_KIND[g.kind]}</span></span></li>)}</ul>
              </section>
            );
          })}
        </div>
      )}
    </SiteShell>
  );
}
