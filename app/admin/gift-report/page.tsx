import Link from "next/link";
import { SiteShell } from "@/components/Festive";
import PrintButton from "@/components/admin/PrintButton";
import { requireAdmin } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { donorNames } from "@/lib/sponsorDisplay";
import { giftReport, parseMode, parseScope, REPORT_MODES, REPORT_SCOPES } from "@/lib/giftReport";

export const dynamic = "force-dynamic";

/** Organizer-only. What sponsors say they bought, next to what is still outstanding. Never linked or exposed publicly. */
export default async function GiftReportPage({ searchParams }: { searchParams?: { mode?: string; scope?: string } }) {
  await requireAdmin();
  const mode = parseMode(searchParams?.mode), scope = parseScope(searchParams?.scope);
  const c = await getCampaign();
  const [all, items, offers] = await Promise.all([c.store.list(), c.store.listGiftItems(), c.store.listDonationOffers()]);
  const r = giftReport({ all, items, donors: donorNames(offers), mode, scope });
  const q = (m: string, s: string) => `?mode=${m}&scope=${s}`;
  return (
    <SiteShell admin>
      <div className="page-h">
        <div><h2>Gift report</h2><p className="muted">What sponsors say they bought, and what is still outstanding. Organizer only.</p></div>
        <div className="acts no-print"><Link href="/admin" className="btn ghost">Overview</Link><a className="btn ghost" href={`/api/admin/gift-report${q(mode, scope)}`}>Download CSV</a><PrintButton label="Print report" /></div>
      </div>
      <div className="acts no-print" style={{ marginBottom: 8 }}>
        {REPORT_MODES.map(([v, label]) => <Link key={v} href={q(v, scope)} className={`btn sm ${mode === v ? "" : "ghost"}`} aria-current={mode === v ? "true" : undefined}>{label}</Link>)}
      </div>
      <div className="acts no-print" style={{ marginBottom: 12 }}>
        {REPORT_SCOPES.map(([v, label]) => <Link key={v} href={q(mode, v)} className={`btn sm ${scope === v ? "" : "ghost"}`} aria-current={scope === v ? "true" : undefined}>{label}</Link>)}
      </div>
      <p style={{ marginBottom: 8 }}>
        {mode !== "open" && <><b>{r.saidTotal}</b> gift{r.saidTotal === 1 ? "" : "s"} sponsors say they bought. </>}
        {mode !== "said" && <><b>{r.openTotal}</b> outstanding. </>}
        <span className="muted">{r.groups.length} angel{r.groups.length === 1 ? "" : "s"}.</span>
      </p>
      <p className="muted" style={{ fontSize: ".85rem", marginBottom: 12 }}>“Sponsor says bought” is the sponsor’s own check-off. Confirm each gift as Received on the Gifts page when it arrives. Gifts an organizer bought or a donation covers are not listed.</p>
      {r.groups.length === 0 ? <div className="empty"><h3>Nothing to report</h3><p>No gifts match these choices.</p></div> : (
        <div className="shop-list">
          {r.groups.map((g) => (
            <section key={g.code} className="shop-angel">
              <h3>{g.code} · {g.first}<span className={`shop-badge ${g.donorDone ? "" : "wait"}`}>{g.donorDone ? "Donor finished" : "Donor still shopping"}</span></h3>
              <p className="muted" style={{ marginBottom: 6 }}>{g.sponsorName || "Sponsor"}{g.sponsorEmail ? ` · ${g.sponsorEmail}` : ""}</p>
              <ul className="list" style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}>
                {g.gifts.map((x, i) => <li key={i} style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", padding: "3px 0" }}>
                  <span className={`pill ${x.state === "said" ? "purchased" : "late"}`}>{x.state === "said" ? "Sponsor says bought" : "Outstanding"}</span>
                  <span>{x.label} <small className="muted">· {x.kind}{x.state === "said" && x.received ? " · received ✓" : ""}</small></span>
                </li>)}
              </ul>
            </section>
          ))}
        </div>
      )}
    </SiteShell>
  );
}
