import { sponsorFacts } from "@/lib/extraLabels";
import { ageText, ageShort } from "@/lib/age";
import { getSponsorStore } from "@/lib/review-sponsorship";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/Festive";
import { Ornament } from "@/components/Ornament";
import ClaimForm from "@/components/ClaimForm";
import { toPublic, onTree } from "@/lib/child";
import { DRIVE } from "@/lib/drive";
import { loadConfig } from "@/lib/campaignView";
import { wordsFor, takenLabel } from "@/lib/words";
import { sponsorSession } from "@/lib/sponsor-session";

export const dynamic = "force-dynamic";

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="lbl" style={{ marginBottom: 4 }}>{title}</div>
      {items.length ? <ul className="list">{items.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="muted">None listed</p>}
    </div>
  );
}

export default async function AngelPage({ params }: { params: { id: string } }) {
  const { campaign: cfg } = await loadConfig();
  const w = wordsFor(cfg);
  const store = await getSponsorStore();
  const all = await store.list();
  const row = all.find((c) => c.id === params.id && onTree(c));
  if (!row) notFound();
  const c = toPublic(row, all);
  const token=sponsorSession(); const hasSponsorSession=token ? !!(await store.sponsorByToken(token)) : false;

  return (
    <SiteShell>
      <div className="page-h">
        <Link href="/" className="btn ghost sm">← Back to the tree</Link>
      </div>
      <div className="cols">
        <div className="panel" style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
            <Ornament id={c.id} name="★" photo={false} big />
            <div>
              <span className="no">{w.child}</span>
              <h2 className="numeric-text" style={{ fontSize: "2.6rem", color: "var(--pine)" }}>{c.firstName}</h2>
              <p className="muted">{[c.age != null ? ageText(c.age, c.ageMonths) : "", c.gender || ""].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          <div className="facts">
            {c.coat_size && <div className="fact"><small>Coat</small>{c.coat_size}</div>}
            {c.tops && <div className="fact"><small>Shirt</small>{c.tops}</div>}
            {c.bottoms && <div className="fact"><small>Pants</small>{c.bottoms}</div>}
            {c.shoes && <div className="fact"><small>Shoes</small>{c.shoes}</div>}
            {c.favColor && <div className="fact"><small>Favorite color</small>{c.favColor}</div>}
            {sponsorFacts(c).map(([k, v]) => <div className="fact" key={k}><small>{k}</small>{v}</div>)}
          </div>
          <div className="two">
            <List title="Wants" items={c.wants} />
            <List title="Needs" items={c.needs} />
          </div>
          {c.gifts.length > 0 && <List title="Optional gift cards" items={c.gifts.map((gift) => `$${gift.amount} ${gift.store}`)} />}
          {c.faves.length > 0 && <div className="chips">{c.faves.map((f) => <span key={f} className="chip">{f}</span>)}</div>}
          {c.siblings.length > 0 && (
            <div>
              <h3 style={{ marginBottom: 8 }}>{c.firstName} also has siblings on the tree</h3>
              <p className="muted" style={{ marginBottom: 10, fontSize: ".88rem" }}>{w.original?"Sponsoring":"Choosing"} brothers and sisters together means one family opens gifts side by side.</p>
              <div className="sibs">
                {c.siblings.map((s) => (
                  <Link key={s.id} href={`/angel/${s.id}`} className="sib">
                    <Ornament id={s.id} name="★" photo={false} />
                    <div style={{ flex: 1 }}><b>{s.firstName}</b> <span className="muted">{s.age != null ? `· ${ageShort(s.age, s.ageMonths)}` : ""}</span></div>
                    <span className={`pill ${s.available ? "available" : "claimed"}`}>{s.available ? "Available" : takenLabel(w)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="panel">
          {c.available ? (
            <>
              <div className="ribbon" />
              <h3 style={{ marginBottom: 6 }}>Adopt {c.firstName}</h3>
              <p className="muted" style={{ marginBottom: 14, fontSize: ".88rem" }}>Return the gifts unwrapped by {DRIVE.returnByLabel}. The giveaway is {DRIVE.giveawayLabel}.</p>
              <ClaimForm child={c} hasSponsorSession={hasSponsorSession} words={w} />
            </>
          ) : (
            <>
              <h3>{c.firstName} has {w.aGiver.toLowerCase()}</h3>
              <p className="muted" style={{ margin: "8px 0 14px" }}>Thank you for looking. Another {w.childLc} is waiting for you{w.original?" on the tree":""}.</p>
              <Link href="/" className="btn">See available {w.childrenLc}</Link>
            </>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
