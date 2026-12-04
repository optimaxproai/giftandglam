"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CAMPAIGN_TYPES, MOTIFS, PALETTES, TRADITIONS, allowedChoices, paletteFor, resolvePlatform,
  type CampaignConfig, type MotifId, type PlatformConfig,
} from "@/lib/campaignConfig";

type Tab = "campaign" | "look" | "platform";

/** Little inline picture for each artwork choice, also used in the live preview. */
export function MotifIcon({ id, size = 28 }: { id: MotifId; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true, fill: "currentColor" } as const;
  switch (id) {
    case "tree": return <svg {...common}><path d="M12 2l6 8h-3l5 7H4l5-7H6z" /><rect x="10.5" y="17" width="3" height="5" /></svg>;
    case "gift": return <svg {...common}><rect x="3" y="9" width="18" height="12" rx="1" /><rect x="2" y="6" width="20" height="4" rx="1" /></svg>;
    case "star": return <svg {...common}><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" /></svg>;
    case "heart": return <svg {...common}><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.7-8 11-8 11z" /></svg>;
    case "snow": return <svg {...common} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" /></svg>;
    case "lantern": return <svg {...common}><rect x="7" y="5" width="10" height="14" rx="4" /><rect x="10" y="2" width="4" height="2" /></svg>;
    case "candle": return <svg {...common}><rect x="9" y="10" width="6" height="12" rx="1" /><path d="M12 2c2 3 2 5 0 6-2-1-2-3 0-6z" /></svg>;
    default: return <svg {...common}><circle cx="12" cy="12" r="5" /></svg>;
  }
}

export default function CampaignSettings({ initialCampaign, initialPlatform }: { initialCampaign: CampaignConfig; initialPlatform: PlatformConfig | null }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("campaign");
  const [c, setC] = useState(initialCampaign);
  const [p, setP] = useState<PlatformConfig | null>(initialPlatform ? resolvePlatform(initialPlatform) : null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const allowed = allowedChoices(p ?? resolvePlatform(null));
  // Organizers cannot see the platform flags, so their allowed list comes from what is saved server-side; the server enforces it either way.
  const motifsAllowed = (id: string) => (p ? allowed.motifs.includes(id) : MOTIFS.find((m) => m.id === id)?.ready || id === c.motif);
  const typesAllowed = (id: string) => (p ? allowed.types.includes(id) : CAMPAIGN_TYPES.find((t) => t.id === id)?.ready || id === c.type);

  function set<K extends keyof CampaignConfig>(key: K, value: CampaignConfig[K]) { setC((x) => ({ ...x, [key]: value })); setDirty(true); setMsg(null); }
  function setDate(key: keyof CampaignConfig["dates"], value: string) { setC((x) => ({ ...x, dates: { ...x.dates, [key]: value } })); setDirty(true); setMsg(null); }
  function setPlat(next: PlatformConfig) { setP(next); setDirty(true); setMsg(null); }

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaign: c, ...(p ? { platform: p } : {}) }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setMsg({ ok: false, text: body.error || "Couldn't save. Please try again." });
      else { setMsg({ ok: true, text: "Saved. The public pages now use these settings." }); setDirty(false); router.refresh(); }
    } catch { setMsg({ ok: false, text: "Couldn't reach the server. Try again." }); }
    finally { setBusy(false); }
  }

  const pal = paletteFor(c.palette);
  const tabs: [Tab, string][] = [["campaign", "Campaign & dates"], ["look", "Look & wording"], ...(p ? [["platform", "Platform (OptiMaxProAI only)"] as [Tab, string]] : [])];

  return (
    <>
      <div className="acts" role="tablist" aria-label="Settings sections" style={{ marginBottom: 14 }}>
        {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={`btn sm ${tab === id ? "" : "ghost"}`} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {tab === "campaign" && <>
        <section className="panel">
          <h3>What kind of campaign is this?</h3>
          <p className="muted">It sets sensible defaults. Other campaign types are coming soon.</p>
          <div className="acts" style={{ flexWrap: "wrap", marginTop: 8 }}>
            {CAMPAIGN_TYPES.map((t) => {
              const ok = typesAllowed(t.id);
              return <button key={t.id} type="button" disabled={!ok} aria-pressed={c.type === t.id} className={`btn sm ${c.type === t.id ? "" : "ghost"}`} onClick={() => set("type", t.id)}>{t.name}{!ok && " · coming soon"}</button>;
            })}
          </div>
        </section>
        <section className="panel">
          <h3>Basics</h3>
          <div className="two aligned-fields">
            <label className="field"><span className="lbl">Campaign name</span><input value={c.name} maxLength={120} onChange={(e) => set("name", e.target.value)} /></label>
            <label className="field"><span className="lbl">Campaign year</span><input type="number" value={c.year} onChange={(e) => set("year", Number(e.target.value) || c.year)} /></label>
            <label className="field"><span className="lbl">Organization</span><input value={c.organization} maxLength={160} onChange={(e) => set("organization", e.target.value)} /></label>
            <label className="field"><span className="lbl">Home page headline</span><input value={c.heroHeadline} maxLength={120} onChange={(e) => set("heroHeadline", e.target.value)} /></label>
          </div>
          <label className="field"><span className="lbl">Thank-you message on the home page</span><textarea value={c.welcome} maxLength={300} onChange={(e) => set("welcome", e.target.value)} /></label>
        </section>
        <section className="panel">
          <h3>Key dates</h3>
          <p className="muted">Shown on the home page. Leave a date blank if it doesn't apply.</p>
          <div className="two aligned-fields">
            {([["registerFrom", "Families can register from"], ["registerUntil", "Registration closes"], ["treeOpens", "Tree opens to sponsors"], ["giftsDue", "Gifts due back"], ["eventDay", "Giveaway / event day"]] as const).map(([k, label]) =>
              <label className="field" key={k}><span className="lbl">{label}</span><input type="date" value={c.dates[k]} onChange={(e) => setDate(k, e.target.value)} /></label>)}
          </div>
        </section>
      </>}

      {tab === "look" && <div className="two" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,320px)", alignItems: "start", gap: 16 }}>
        <div>
          <section className="panel">
            <h3>What do sponsors pick from?</h3>
            <p className="muted">Each child shows as one of these. Choosing one fills in the words below; you can still change them.</p>
            <div className="acts" style={{ flexWrap: "wrap", marginTop: 8 }}>
              {MOTIFS.map((m) => {
                const ok = motifsAllowed(m.id);
                return <button key={m.id} type="button" disabled={!ok} aria-pressed={c.motif === m.id} className={`btn sm ${c.motif === m.id ? "" : "ghost"}`}
                  onClick={() => { set("motif", m.id); setC((x) => ({ ...x, motif: m.id, childWord: m.child, ctaWord: m.cta })); }}>
                  <span style={{ verticalAlign: "middle", marginRight: 6, display: "inline-block" }}><MotifIcon id={m.id} size={16} /></span>{m.name}{!ok && " · coming soon"}
                </button>;
              })}
            </div>
          </section>
          <section className="panel">
            <h3>Celebration &amp; greeting</h3>
            <div className="acts" style={{ flexWrap: "wrap", margin: "8px 0" }}>
              {TRADITIONS.map((t) => <button key={t.id} type="button" aria-pressed={c.tradition === t.id} className={`btn sm ${c.tradition === t.id ? "" : "ghost"}`}
                onClick={() => { setC((x) => ({ ...x, tradition: t.id, greeting: t.greeting })); setDirty(true); }}>{t.name}</button>)}
            </div>
            <label className="field"><span className="lbl">Greeting used in emails and on labels</span><input value={c.greeting} maxLength={60} onChange={(e) => set("greeting", e.target.value)} /></label>
          </section>
          <section className="panel">
            <h3>Words we use</h3>
            <div className="two aligned-fields">
              <label className="field"><span className="lbl">A child on the tree is called</span><input value={c.childWord} maxLength={24} onChange={(e) => set("childWord", e.target.value)} /></label>
              <label className="field"><span className="lbl">The sponsor is called</span><input value={c.sponsorWord} maxLength={24} onChange={(e) => set("sponsorWord", e.target.value)} /></label>
              <label className="field"><span className="lbl">The main button says</span><input value={c.ctaWord} maxLength={40} onChange={(e) => set("ctaWord", e.target.value)} /></label>
            </div>
          </section>
          <section className="panel">
            <h3>Colors</h3>
            <div className="acts" style={{ flexWrap: "wrap", marginTop: 8 }}>
              {PALETTES.map((x) => <button key={x.id} type="button" aria-pressed={c.palette === x.id} className={`btn sm ${c.palette === x.id ? "" : "ghost"}`} onClick={() => set("palette", x.id)}>
                <span aria-hidden="true" style={{ display: "inline-flex", gap: 3, marginRight: 6, verticalAlign: "middle" }}><i style={{ width: 12, height: 12, borderRadius: "50%", background: x.bg, display: "inline-block" }} /><i style={{ width: 12, height: 12, borderRadius: "50%", background: x.accent, display: "inline-block" }} /></span>{x.name}</button>)}
            </div>
          </section>
        </div>
        <aside className="panel" aria-label="Live preview" style={{ position: "sticky", top: 12, padding: 0, overflow: "hidden" }}>
          <div style={{ background: pal.bg, color: "#fff", padding: "18px 14px", textAlign: "center" }}>
            <small style={{ opacity: .8 }}>{c.organization}</small>
            <h4 style={{ margin: "6px 0", fontSize: 20 }}>{c.name}</h4>
            <p style={{ margin: "0 0 10px", fontSize: 13, opacity: .9 }}>{c.welcome}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 8, maxWidth: 240, margin: "10px auto", color: pal.accent }}>
              {Array.from({ length: 15 }, (_, i) => <span key={i} style={{ aspectRatio: "1", display: "grid", placeItems: "center", background: "rgba(255,255,255,.14)", borderRadius: 8, opacity: [2, 6, 11].includes(i) ? .35 : 1 }}><MotifIcon id={c.motif} size={22} /></span>)}
            </div>
            <span style={{ display: "inline-block", background: pal.accent, color: "#1d1d1d", borderRadius: 8, padding: "8px 16px", fontWeight: 700, fontSize: 13 }}>{c.ctaWord}</span>
          </div>
          <p className="muted" style={{ margin: 0, padding: "10px 12px", fontSize: 12 }}>Sponsors tap one <b>{c.childWord}</b>. Taken ones fade out. {c.greeting}!</p>
        </aside>
      </div>}

      {tab === "platform" && p && <section className="panel" style={{ background: "#1b1630", color: "#e9e4f7", borderColor: "#3a3260" }}>
        <p style={{ margin: 0 }}><span style={{ background: "#a98bff", color: "#1b1630", borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase" }}>OptiMaxProAI only</span></p>
        <h3 style={{ color: "#fff", marginTop: 8 }}>Platform controls</h3>
        <p style={{ color: "#b3abd1", margin: "0 0 12px" }}>Organizers never see this tab, and the server refuses any change from an organizer account.</p>
        <div className="two aligned-fields" style={{ color: "#fff" }}>
          <label className="field"><span className="lbl">Plan</span><select value={p.plan} onChange={(e) => setPlat({ ...p, plan: e.target.value as PlatformConfig["plan"] })}><option value="community">Community (free pilot)</option><option value="standard">Standard</option><option value="pro">Pro</option></select></label>
          <label className="field"><span className="lbl">Max children</span><input type="number" value={p.limits.maxChildren} onChange={(e) => setPlat({ ...p, limits: { ...p.limits, maxChildren: Number(e.target.value) || 1 } })} /></label>
          <label className="field"><span className="lbl">Max organizers</span><input type="number" value={p.limits.maxOrganizers} onChange={(e) => setPlat({ ...p, limits: { ...p.limits, maxOrganizers: Number(e.target.value) || 1 } })} /></label>
          <label className="field"><span className="lbl">Emails per month</span><input type="number" value={p.limits.emailsPerMonth} onChange={(e) => setPlat({ ...p, limits: { ...p.limits, emailsPerMonth: Number(e.target.value) || 0 } })} /></label>
        </div>
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Feature switches</h4>
        {([["moreCampaignTypes", "Campaign types beyond Seasonal"], ["moreArtwork", "More artwork choices (hearts, snowflakes, lanterns, candles, sunbursts)"], ["textMessages", "Text messages (not built yet)"], ["aiHelpers", "AI helpers (not built yet)"], ["partnerAgencies", "Partner agencies registering for families (not built yet)"]] as const).map(([k, label]) =>
          <label className="check" key={k} style={{ display: "flex", gap: 8, margin: "6px 0" }}><input type="checkbox" checked={p.features[k]} onChange={(e) => setPlat({ ...p, features: { ...p.features, [k]: e.target.checked } })} />{label}</label>)}
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Branding</h4>
        <label className="check" style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={p.poweredBy} onChange={(e) => setPlat({ ...p, poweredBy: e.target.checked })} />Show "Powered by OptiMaxProAI" in the footer</label>
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Pause this campaign</h4>
        <label className="check" style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={p.paused} onChange={(e) => setPlat({ ...p, paused: e.target.checked })} />Show the notice below instead of the public tree (organizers still get in)</label>
        <label className="field" style={{ marginTop: 8 }}><span className="lbl">Notice text</span><textarea value={p.pauseMessage} maxLength={300} onChange={(e) => setPlat({ ...p, pauseMessage: e.target.value })} /></label>
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Locked legal text</h4>
        <label className="field"><span className="lbl">Privacy summary shown on the registration page</span><textarea value={p.legalText} maxLength={1500} onChange={(e) => setPlat({ ...p, legalText: e.target.value })} /></label>
      </section>}

      <div className="panel" style={{ position: "sticky", bottom: 8, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
        <span role="status" className={msg ? (msg.ok ? "ok" : "err") : "muted"}>{msg ? msg.text : dirty ? "Unsaved changes" : "All changes saved"}</span>
        <button type="button" className="btn" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </>
  );
}
