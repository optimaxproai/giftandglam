import { ageText, ageShort } from "@/lib/age";
import { browserReviewAdoptions, getSponsorStore } from "@/lib/review-sponsorship";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteShell } from "@/components/Festive";
import { Ornament } from "@/components/Ornament";
import MineActions from "@/components/MineActions";
import SponsorSizes from "@/components/SponsorSizes";
import MineAngels from "@/components/MineAngels";
import SponsorChecklist from "@/components/SponsorChecklist";
import { sponsorInstructions } from "@/lib/sponsorMail";
import { toPublic, pad, sponsorChildName } from "@/lib/child";
import { DRIVE, daysUntil, giftDropOff } from "@/lib/drive";
import { loadConfig } from "@/lib/campaignView";
import { wordsFor } from "@/lib/words";
import { giftCounts } from "@/lib/giftItems";
import { STATUS_LABEL, STATUS_ORDER } from "@/lib/types";

export const dynamic = "force-dynamic";
export async function generateMetadata() { const { campaign } = await loadConfig(); return { title: wordsFor(campaign).original ? "My Angels | Gift & Glam" : `My ${wordsFor(campaign).children} | ${campaign.organization || campaign.programWord}`, referrer: "no-referrer" as const }; }

export default async function Mine({ params, searchParams }: { params: { token: string }; searchParams?: { already?: string } }) {
  const { campaign: cfg } = await loadConfig();
  const w = wordsFor(cfg);
  const store = await getSponsorStore();
  const sponsor = await store.sponsorByToken(params.token);
  if (!sponsor) {
    if (browserReviewAdoptions()) redirect("/mine?preview=expired");
    notFound();
  }
  const all = await store.list();
  const mine = all.filter((c) => c.sponsor_id === sponsor.id);
  const gifts=await store.listGiftItems(mine.map(c=>c.id));
  const dl = daysUntil(DRIVE.returnBy);

  return (
    <SiteShell>
      {searchParams?.already === "1" && <p className="ok" role="status" style={{ marginBottom: 14 }}>You already {w.original?"adopted":"chose"} this {w.childLc}. Your checklist is below.</p>}
      <div className="page-h">
        <div>
          <h2>My {w.children}</h2>
          <p className="muted">{sponsor.name === "Anonymous sponsor" ? (w.original ? "Thank you for sponsoring." : "Thank you for giving.") : `Hello ${sponsor.name.split(" ")[0]}.`} Return gifts unwrapped by <b>{DRIVE.returnByLabel}</b>{dl >= 0 ? ` (${dl} days left)` : ""}.</p>
        </div>
        <form action={`/mine/${params.token}/resume`} method="post">
          <button type="submit" className="btn ghost sm">{cfg.ctaWord.split(" ")[0]} Another {w.child}</button>
        </form>
      </div>
      {mine.length > 0 && (
        <section className="panel" aria-labelledby="gift-drop-off" style={{ marginBottom: 16 }}>
          <h3 id="gift-drop-off">{DRIVE.returnMethod==="mail"?"Where to Send Gifts":"Gift Drop-Off"}</h3>
          <p style={{ whiteSpace: "pre-line" }}>{giftDropOff()}</p><p style={{marginTop:8}}>Giveaway: {DRIVE.giveawayLabel}. Return all gifts unwrapped, labelled with the {w.childLc} code. {w.original?"Sponsoring means you’re providing this child’s Christmas, so please buy a minimum of 3–4 gifts (more is wonderful).":<>Choosing {w.aChild.toLowerCase()} means you’re providing their gifts, so please buy a minimum of {cfg.gifts.minGifts} gifts (more is wonderful).</>} If your plans change, <a href="mailto:paradigmgiftdrive@gmail.com">contact the organizer</a>.</p>
        </section>
      )}
      {mine.length === 0 ? (
        <div className="empty"><h3>No {w.childrenLc} yet</h3><p>When you {w.original?"adopt":"choose"} {w.aChild.toLowerCase()} it shows up here.</p></div>
      ) : (
        <MineAngels labels={mine.map((r) => sponsorChildName(r) || r.angel_code || w.child)}>
          {mine.map((row) => {
            const c = toPublic(row, all);
            const idx = STATUS_ORDER.indexOf(row.status);
            return (
              <div key={c.id} className="orn mine-card"><div className="mine-side">
                <Ornament id={c.id} name="★" photo={false} />
                <div className="no" style={{ textAlign: "center" }}>{w.child} · <span className={`pill ${row.status}`}>{STATUS_LABEL[row.status]}</span></div>
                <h3 className="numeric-text">{sponsorChildName(row) ? `${sponsorChildName(row)} · ${c.code}` : c.firstName}<span>{[c.age == null ? "Age not stated" : ageText(c.age, c.ageMonths), c.gender].filter(Boolean).join(" · ")}</span></h3>
                <div style={{ display: "flex", gap: 4 }} aria-hidden="true">
                  {STATUS_ORDER.slice(1).map((s, i) => <i key={s} style={{ flex: 1, height: 6, borderRadius: 99, background: i < idx ? "var(--pine)" : "var(--line)" }} />)}
                </div>
                <SponsorSizes child={c} /></div><div className="mine-main">
                <SponsorChecklist token={params.token} items={gifts.filter(g=>g.child_id===c.id&&g.active)} editable={row.status==="claimed"||row.status==="purchased"} code={c.code} instructions={sponsorInstructions(c,sponsorChildName(row))} afterList={<MineActions words={w} token={params.token} childId={c.id} status={row.status} bought={giftCounts(gifts.filter(g=>g.child_id===c.id)).purchased} total={giftCounts(gifts.filter(g=>g.child_id===c.id)).total} />}/>
                {c.siblings.some(s=>s.available) && (
                  <div className="muted" style={{ fontSize: ".84rem", textAlign: "center" }}>
                    Available siblings: {c.siblings.filter(s=>s.available).map(s=><form key={s.id} action={`/mine/${params.token}/resume`} method="post" style={{display:"inline-block",margin:4}}><input type="hidden" name="angel" value={s.firstName}/><button className="btn ghost sm">{s.firstName}</button></form>)}
                  </div>
                )}
                </div>
              </div>
            );
          })}
        </MineAngels>
      )}
    </SiteShell>
  );
}
