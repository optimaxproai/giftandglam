"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isLockedTab, type Tab } from "@/lib/settingsTabs";
import TreePageTab from "./settings/TreePageTab";
import IntakeTab from "./settings/IntakeTab";
import DesignTab from "./settings/DesignTab";
import AccountSection from "./AccountSection";
import { applyPreset } from "@/lib/campaignPresets";
import { LAST_STEP, WIZARD_STEPS, missingItems, wizardProgress } from "@/lib/wizard";
import {
  CAMPAIGN_TYPES, MOTIFS, PALETTES, RESPONSIBILITY_TEXT, TRADITIONS, allowedChoices, paletteFor, resolvePlatform,
  goLiveChecks, readyToGoLive, type CampaignConfig, type GoLiveCheck, type MotifId, type PlatformConfig,
} from "@/lib/campaignConfig";

export type SettingsContext = { role: "organizer" | "assistant"; assistants: string[]; assistantFamilies: boolean; assistantGrantedBy: string; assistantGrantedAt: string; email: string; maxAge: number; maxAgeConfirmed: boolean; organizers: string[]; approvedChildren: number; archive: { year: number; name: string; savedAt: string; children: number; sponsored: number }[] };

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

export default function CampaignSettings({ initialCampaign, initialPlatform, ctx, initialTab = "campaign", initialMode = "all", unlocked = true, hasDraft = false }: { hasDraft?: boolean; initialCampaign: CampaignConfig; initialPlatform: PlatformConfig | null; ctx: SettingsContext; initialMode?: "wizard" | "all"; initialTab?: Tab; unlocked?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab === "platform" && !initialPlatform ? "campaign" : initialTab);
  const [c, setC] = useState(initialCampaign);
  const [p, setP] = useState<PlatformConfig | null>(initialPlatform ? resolvePlatform(initialPlatform) : null);
  const [busy, setBusy] = useState(false);
  if (!unlocked && isLockedTab(tab)) setTab("gifts");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState(hasDraft);
  const [mode, setMode] = useState<"wizard" | "all">(initialMode);
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);
  const [showMiss, setShowMiss] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [autoErr, setAutoErr] = useState(false);
  const wiz = mode === "wizard";
  const checks: GoLiveCheck[] = goLiveChecks(c, p, { organizers: ctx.organizers.length, approvedChildren: ctx.approvedChildren });
  const progress = wizardProgress(c, checks, seen);
  const missing = missingItems(checks);
  const canGoLive = readyToGoLive(checks);
  /** A settings area is on screen: the chosen tab in All settings, or the areas the current wizard step uses. Locked areas stay hidden until the code is entered. */
  const on = (t: Tab) => (wiz ? WIZARD_STEPS[step].tabs.includes(t) : tab === t) && (unlocked || !isLockedTab(t));
  const campOn = (part: "type" | "dates") => on("campaign") && (!wiz || (part === "dates" ? step === 1 : step === 0));
  const stepLocked = wiz && !unlocked && WIZARD_STEPS[step].tabs.some(isLockedTab);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("angel-wizard-seen") || "[]"); if (Array.isArray(v)) setSeen(v.filter((n) => Number.isInteger(n))); } catch { /* private mode: progress simply starts fresh */ } }, []);
  useEffect(() => { if (!wiz) return; setSeen((x) => { if (x.includes(step)) return x; const n = [...x, step]; try { localStorage.setItem("angel-wizard-seen", JSON.stringify(n)); } catch { /* ignore */ } return n; }); }, [wiz, step]);
  useEffect(() => { setAutoErr(false); }, [c]);
  const allowed = allowedChoices(p ?? resolvePlatform(null));
  // Organizers cannot see the platform flags, so their allowed list comes from what is saved server-side; the server enforces it either way.
  const motifsAllowed = (id: string) => (p ? allowed.motifs.includes(id) : MOTIFS.find((m) => m.id === id)?.ready || id === c.motif);
  const typesAllowed = (id: string) => (p ? allowed.types.includes(id) : CAMPAIGN_TYPES.find((t) => t.id === id)?.ready || id === c.type);

  function set<K extends keyof CampaignConfig>(key: K, value: CampaignConfig[K]) { setC((x) => ({ ...x, [key]: value })); setDirty(true); setMsg(null); }
  function pickType(id: string) {
    if (id === c.type) return;
    if (window.confirm("Fill in suggested wording, home-page text and intake questions for this type?\n\nOK replaces those words (your dates, drop-off, sponsors and artwork stay). Cancel only switches the type.")) { setC((x) => applyPreset(x, id)); setDirty(true); setMsg(null); }
    else set("type", id);
  }
  function setDate(key: keyof CampaignConfig["dates"], value: string) { setC((x) => ({ ...x, dates: { ...x.dates, [key]: value } })); setDirty(true); setMsg(null); }
  function setGifts<K extends keyof CampaignConfig["gifts"]>(key: K, value: CampaignConfig["gifts"][K]) { setC((x) => ({ ...x, gifts: { ...x.gifts, [key]: value } })); setDirty(true); setMsg(null); }
  const [emails, setEmails] = useState(initialCampaign.messages.notifyEmails.join("\n"));
  function setNotify(text: string) { setEmails(text); setC((x) => ({ ...x, messages: { notifyEmails: text.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean) } })); setDirty(true); setMsg(null); }
  async function act(action: "accept_terms" | "start_next_year") {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setMsg({ ok: false, text: body.error || "Couldn't do that." });
      else { if (action === "accept_terms") setC((x) => ({ ...x, termsAcceptedBy: ctx.email, termsAcceptedAt: new Date().toISOString() })); setMsg({ ok: true, text: action === "accept_terms" ? "Thank you. Your confirmation is saved." : "Saved. The settings now show next year's campaign." }); router.refresh(); if (action === "start_next_year") setTimeout(() => window.location.reload(), 600); }
    } catch { setMsg({ ok: false, text: "Couldn't reach the server." }); } finally { setBusy(false); }
  }
  function setPlat(next: PlatformConfig) { setP(next); setDirty(true); setMsg(null); }

  async function save(thenPreview = false, quiet = false) {
    setBusy(true); if (!quiet) setMsg(null);
    const plat = !wiz && tab === "platform" && p;
    try {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plat ? { platform: p } : { campaign: c }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ ok: false, text: body.error || "Couldn't save. Please try again." }); setAutoErr(true); }
      else if (quiet) { setDirty(false); setDraft(true); setPreviewKey((k) => k + 1); }
      else { setMsg({ ok: true, text: plat ? "Saved. Platform controls apply to the live site right away." : "Saved as a draft. The live page has not changed." }); setDirty(false); if (!plat) setDraft(true); if (thenPreview) router.push("/admin/preview"); else router.refresh(); }
    } catch { setMsg({ ok: false, text: "Couldn't reach the server. Try again." }); setAutoErr(true); }
    finally { setBusy(false); }
  }
  // The guided setup saves as you go (as a draft: the live page never changes until you make it live).
  useEffect(() => {
    if (!wiz || !dirty || busy || autoErr) return;
    const t = setTimeout(() => { void save(false, true); }, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wiz, dirty, busy, autoErr, c]);

  function goStep(i: number) { setStep(Math.max(0, Math.min(LAST_STEP, i))); setMode("wizard"); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); }
  function fix(k: GoLiveCheck) { if (k.fix.step !== undefined) goStep(k.fix.step); else if (k.fix.tab) { setTab(k.fix.tab); setMode("all"); } else if (k.fix.href) router.push(k.fix.href); }
  async function finish() { if (!canGoLive) return; if (dirty) await save(true); else router.push("/admin/preview"); }

  const pal = paletteFor(c.palette);
  const [famHelp, setFamHelp] = useState(ctx.assistantFamilies);
  async function setHelp(on: boolean) {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/assistant-access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ families: on }) });
      if (res.ok) { setFamHelp(on); setMsg({ ok: true, text: on ? "Your assistant can now help with families." : "Your assistant can no longer see families." }); }
      else setMsg({ ok: false, text: (await res.json().catch(() => ({}))).error || "Couldn't change that." });
    } catch { setMsg({ ok: false, text: "Couldn't reach the server." }); } finally { setBusy(false); }
  }
  const responsibility = (
    <section className="panel" aria-labelledby="resp-h">
      <h3 id="resp-h">Your responsibility</h3>
      {ctx.role !== "organizer" && !c.termsAcceptedAt
        ? <p className="muted">Only the church organizer can confirm this. Ask them to open Settings and tick the box on the last step.</p>
        : c.termsAcceptedAt
        ? <p className="ok">Confirmed by {c.termsAcceptedBy} on {new Date(c.termsAcceptedAt).toLocaleDateString()}: {RESPONSIBILITY_TEXT}</p>
        : <label className="ack" style={{ display: "flex", gap: 10, alignItems: "flex-start" }}><input type="checkbox" disabled={busy} onChange={(e) => { if (e.target.checked) act("accept_terms"); }} /><span>{RESPONSIBILITY_TEXT}<small className="muted" style={{ display: "block" }}>Required to go live. Your name and today's date are saved. <Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms of Use</Link></small></span></label>}
    </section>
  );
  const missRow = (k: GoLiveCheck) => <div key={k.label} className="wiz-miss-row"><span>{k.label}{k.hint ? <small className="muted"> · {k.hint}</small> : null}</span><span className="wiz-miss-act"><span className={`pill ${k.required ? "need" : ""}`}>{k.required ? "Required" : "Recommended"}</span><button type="button" className="btn ghost sm" onClick={() => fix(k)}>Fix</button></span></div>;
  const missList = <div className="wiz-miss">{missing.required.length > 0 && <><h4>Required to go live</h4>{missing.required.map(missRow)}</>}{missing.recommended.length > 0 && <><h4>Recommended</h4>{missing.recommended.map(missRow)}</>}{missing.required.length + missing.recommended.length === 0 && <p className="muted">Nothing missing.</p>}</div>;
  const allTabs: [Tab, string][] = [["campaign", "Campaign & dates"], ["look", "Look & wording"], ["design", "Design & artwork"], ["treepage", "The Tree page"], ["intake", "Intake form"], ["gifts", "Gifts & drop-off"], ["sponsors", "Sponsors & messages"], ["safety", "Children & privacy"], ["team", "Team"], ["account", "Account & sign-in"], ["golive", "Go live"], ...(p ? [["platform", "Platform (OptiMaxProAI only)"] as [Tab, string]] : [])];
  const tabs = allTabs.filter(([id]) => unlocked || !isLockedTab(id));

  return (
    <>
      <div className="acts" role="group" aria-label="How to work on settings" style={{ marginBottom: 12 }}>
        <button type="button" className={`btn sm ${wiz ? "" : "ghost"}`} aria-pressed={wiz} onClick={() => setMode("wizard")}>Setup guide</button>
        <button type="button" className={`btn sm ${wiz ? "ghost" : ""}`} aria-pressed={!wiz} onClick={() => setMode("all")}>All settings</button>
      </div>

      {wiz && <section className="panel wiz-prog" aria-label="Setup progress">
        <div className="wiz-prog-top">
          <b>{progress.count} of {progress.total} steps done · {progress.percent}%</b>
          <span className="wiz-prog-right">
            <span className={missing.required.length ? "wiz-need" : "ok"}>{missing.required.length ? `${missing.required.length} required left` : "Ready to go live"}</span>
            <button type="button" className="btn ghost sm" aria-expanded={showMiss} onClick={() => setShowMiss((v) => !v)}>{missing.required.length + missing.recommended.length} missing {showMiss ? "▴" : "▾"}</button>
          </span>
        </div>
        <div className="wiz-bar" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress"><i style={{ width: `${progress.percent}%` }} /></div>
        {showMiss && missList}
      </section>}

      {!wiz && <div className="acts" role="tablist" aria-label="Settings sections" style={{ marginBottom: 14 }}>
        {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={`btn sm ${tab === id ? "" : "ghost"}`} onClick={() => setTab(id)}>{label}</button>)}
      </div>}

      <div className={wiz ? "wiz" : undefined}>
      {wiz && <nav className="wiz-rail" aria-label="Setup steps">
        {WIZARD_STEPS.map((st, i) => {
          const done = progress.done[i], bad = !done && seen.includes(i) && i !== step && checks.some((k) => k.required && !k.ok && k.fix.step === i);
          return <button key={st.id} type="button" className={done ? "done" : bad ? "warn" : ""} aria-current={i === step ? "step" : undefined} onClick={() => goStep(i)}><span className="wiz-dot" aria-hidden="true">{done ? "✓" : bad ? "!" : i + 1}</span>{st.label}</button>;
        })}
      </nav>}
      <div className={wiz ? "wiz-main" : undefined}>
      {wiz && <div className="wiz-head"><h3 style={{ margin: 0 }}>{WIZARD_STEPS[step].title}</h3>
        <label className="wiz-jump"><span className="muted">Jump to</span> <select value={step} onChange={(e) => goStep(Number(e.target.value))}>{WIZARD_STEPS.map((st, i) => <option key={st.id} value={i}>{st.label}</option>)}</select></label></div>}
      {stepLocked && <section className="panel"><h4>This step is protected by your settings code</h4><p className="muted">Use <b>Set code</b> or <b>Unlock</b> at the top of the page to edit it. {step === 1 ? "You can still enter your drop-off or mail-in details below." : ""}</p></section>}

      <>
        {campOn("type") && <section className="panel">
          <h3>What kind of campaign is this?</h3>
          <p className="muted">Pick the kind of campaign. We offer to fill in suggested wording, home-page text and intake questions for it. Your dates, drop-off, sponsors and artwork are never touched, and everything stays editable.</p>
          <div className="acts" style={{ flexWrap: "wrap", marginTop: 8 }}>
            {CAMPAIGN_TYPES.map((t) => {
              const ok = typesAllowed(t.id);
              return <button key={t.id} type="button" disabled={!ok} aria-pressed={c.type === t.id} className={`btn sm ${c.type === t.id ? "" : "ghost"}`} onClick={() => pickType(t.id)}>{t.name}</button>;
            })}
          </div>
        </section>}
        {campOn("type") && <section className="panel">
          <h3>Basics</h3>
          <div className="two aligned-fields">
            <label className="field"><span className="lbl">Campaign name</span><input value={c.name} maxLength={120} onChange={(e) => set("name", e.target.value)} /></label>
            <label className="field"><span className="lbl">Campaign year</span><input type="number" value={c.year} onChange={(e) => set("year", Number(e.target.value) || c.year)} /></label>
            <label className="field"><span className="lbl">Organization</span><input value={c.organization} maxLength={160} onChange={(e) => set("organization", e.target.value)} /></label>
            <label className="field"><span className="lbl">Home page headline</span><input value={c.heroHeadline} maxLength={120} onChange={(e) => set("heroHeadline", e.target.value)} /></label>
          </div>
          <label className="field"><span className="lbl">Thank-you message on the home page</span><textarea value={c.welcome} maxLength={300} onChange={(e) => set("welcome", e.target.value)} /></label>
        </section>}
        {campOn("dates") && <section className="panel">
          <h3>Key dates</h3>
          <p className="muted">Shown on the home page. Leave a date blank if it doesn't apply.</p>
          <div className="two aligned-fields">
            {([["registerFrom", "Families can register from"], ["registerUntil", "Registration closes"], ["treeOpens", "Tree opens to sponsors"], ["giftsDue", "Gifts due back"], ["eventDay", "Giveaway / event day"]] as const).map(([k, label]) =>
              <label className="field" key={k}><span className="lbl">{label}</span><input type="date" value={c.dates[k]} onChange={(e) => setDate(k, e.target.value)} /></label>)}
          </div>
        </section>}
      </>

      {on("look") && <div className="two" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,320px)", alignItems: "start", gap: 16 }}>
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
              <label className="field"><span className="lbl">The campaign is called</span><input value={c.programWord} maxLength={40} onChange={(e) => set("programWord", e.target.value)} placeholder="Giving Tree, Angel Tree, Launch Fund" /></label>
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


      {on("design") && <DesignTab c={c} onChange={(design) => { setC((x) => ({ ...x, design })); setDraft(true); }} />}

      {on("treepage") && <TreePageTab c={c} update={(fn) => { setC((x) => ({ ...x, page: fn(x.page) })); setDirty(true); setMsg(null); }} setSponsors={(v) => { setC((x) => ({ ...x, sponsors: { ...x.sponsors, showOnTree: v } })); setDirty(true); setMsg(null); }} />}

      {on("intake") && <IntakeTab c={c} update={(fn) => { setC((x) => ({ ...x, intake: fn(x.intake) })); setDirty(true); setMsg(null); }} />}

      {on("account") && <AccountSection email={ctx.email} maxAge={ctx.maxAge} maxAgeConfirmed={ctx.maxAgeConfirmed} />}

      {on("gifts") && <>
        <section className="panel">
          <h3>Where gifts come back</h3>
          <p className="muted">Used on the home page, adoption emails, My Angels pages and the printed gift sheets.</p>
          <div className="field"><span className="lbl">How do sponsors get gifts to you?</span>
            <div className="chips" role="group" aria-label="How gifts come back">{([["dropoff", "Drop off in person"], ["mail", "Mail or ship to us"], ["both", "Both"]] as const).map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={c.gifts.returnMethod === k} onClick={() => setGifts("returnMethod", k)}>{l}</button>)}</div>
            <small>Choose "Mail or ship" so sponsors can order online (Amazon, Target, Walmart) and send gifts straight to you.</small></div>
          {c.gifts.returnMethod !== "mail" && <div className="panel" style={{ background: "var(--bg, #f7f7f2)", marginBottom: 12 }}>
            <h4>Drop-off</h4>
            <div className="two aligned-fields">
              <label className="field"><span className="lbl">Drop-off location <b className="req">required</b></span><input value={c.gifts.dropOffLocation} maxLength={160} onChange={(e) => setGifts("dropOffLocation", e.target.value)} /></label>
              <label className="field"><span className="lbl">Address <b className="req">required</b></span><input value={c.gifts.dropOffAddress} maxLength={240} onChange={(e) => setGifts("dropOffAddress", e.target.value)} /></label>
              <label className="field"><span className="lbl">Drop-off hours <b className="req">required</b></span><input value={c.gifts.dropOffHours} maxLength={160} onChange={(e) => setGifts("dropOffHours", e.target.value)} placeholder="Mon–Fri 9 AM – 5 PM, Sat 10 AM – 2 PM" /><small>Shown on the home page, in the sponsor's confirmation email and on every list.</small></label>
            </div>
            <label className="field"><span className="lbl">Extra instructions (optional)</span><textarea value={c.gifts.dropOffInstructions} maxLength={300} onChange={(e) => setGifts("dropOffInstructions", e.target.value)} placeholder="For example: unwrapped, with the label attached to the bag" /></label>
          </div>}
          {c.gifts.returnMethod !== "dropoff" && <div className="panel" style={{ background: "var(--bg, #f7f7f2)", marginBottom: 12 }}>
            <h4>Mail-in address</h4>
            <p className="muted">Use a staffed address, not a home. Sponsors are told to write the angel code on the package or in the gift note, and never to use a child's name.</p>
            <div className="two aligned-fields">
              <label className="field"><span className="lbl">Ship to (name on the package) <b className="req">required</b></span><input value={c.gifts.mailTo} maxLength={160} onChange={(e) => setGifts("mailTo", e.target.value)} /></label>
              <label className="field"><span className="lbl">Mailing address <b className="req">required</b></span><input value={c.gifts.mailAddress} maxLength={240} onChange={(e) => setGifts("mailAddress", e.target.value)} placeholder="Street, city, state ZIP" /></label>
              <label className="field"><span className="lbl">Packages must arrive by <b className="req">required</b></span><input type="date" value={c.gifts.shipBy} onChange={(e) => setGifts("shipBy", e.target.value)} /><small>Set this a few days before the gifts-due date so late packages never miss it.</small></label>
            </div>
            <label className="field"><span className="lbl">Extra mail-in instructions (optional)</span><textarea value={c.gifts.mailInstructions} maxLength={300} onChange={(e) => setGifts("mailInstructions", e.target.value)} placeholder="For example: ask the carrier for a signature-free delivery" /></label>
          </div>}
          <label className="field"><span className="lbl">Gifts per child (minimum)</span><input value={c.gifts.minGifts} maxLength={12} onChange={(e) => setGifts("minGifts", e.target.value)} /><small>Shown as "a minimum of 3–4 gifts".</small></label>
        </section>
        <section className="panel"><h3>Labels &amp; printing</h3><p className="muted">Label paper, design and what prints on each label.</p><Link className="btn ghost sm" href="/admin/print">Open Print Gift Labels</Link></section>
      </>}

      {on("sponsors") && <>
        <section className="panel">
          <h3>Sponsor experience</h3>
          <label className="check" style={{ display: "flex", gap: 8, margin: "8px 0" }}><input type="checkbox" checked={c.sponsors.showOnTree} onChange={(e) => { setC((x) => ({ ...x, sponsors: { ...x.sponsors, showOnTree: e.target.checked } })); setDirty(true); }} />Show the Our Donors section on the home page (only donors marked to show on The Tree page appear)</label>
          <label className="field" style={{ maxWidth: 260 }}><span className="lbl">Most children one sponsor can adopt</span><input type="number" min={0} value={c.sponsors.maxPerSponsor} onChange={(e) => { setC((x) => ({ ...x, sponsors: { ...x.sponsors, maxPerSponsor: Math.max(0, Number(e.target.value) || 0) } })); setDirty(true); }} /><small>0 means no limit. Checked when someone adopts.</small></label>
          <p className="muted">Manage individual sponsors, logos and Display under <Link href="/admin/sponsors">Sponsors &amp; Donations</Link>.</p>
        </section>
        <section className="panel">
          <h3>Who is emailed</h3>
          <label className="field"><span className="lbl">Organizer notification addresses</span><textarea value={emails} onChange={(e) => setNotify(e.target.value)} placeholder={"one email per line\nleave empty to use the current default list"} /><small>Receives adoption notices, progress reports, done-shopping notes and Contact Us messages. Up to 10.</small></label>
        </section>
      </>}

      {on("safety") && <>
        <section className="panel">
          <h3>What the public can see</h3>
          <ul className="list" style={{ paddingLeft: 18 }}>
            <li>Children appear by code, age and gender only. Never a last name, address or school.</li>
            <li>Child photos are never shown on the public tree.</li>
            <li>Family contact details and hardship stories stay organizer-only.</li>
          </ul>
          <p className="muted">These protections are built in and cannot be turned off.</p>
        </section>
        {responsibility}
        <section className="panel">
          <h3>Who can be on the tree</h3>
          <p className="muted">The season age limit and approvals are managed on the Families page.</p>
          <Link className="btn ghost sm" href="/admin/households">Open Families</Link>
        </section>
        <section className="panel">
          <h3>After the event</h3>
          <p className="muted">Download what you need from Children &amp; Gifts and Sponsors &amp; Donations, then remove children's details so nothing lingers. Starting next year's campaign (under Go live) keeps your settings and never copies children or sponsors.</p>
        </section>
      </>}

      {on("team") && <section className="panel">
        <h3>Organizers</h3>
        <p className="muted">These accounts can sign in to the organizer console. Everyone listed has full organizer access.</p>
        <div className="tw"><table><thead><tr><th>Email</th></tr></thead><tbody>{ctx.organizers.map((e) => <tr key={e}><td>{e}</td></tr>)}</tbody></table></div>
        <p className="muted" style={{ marginTop: 10 }}>To add or remove an organizer, an owner updates the ANGEL_ADMIN_EMAILS setting in Vercel.</p>
      </section>}

      {on("team") && ctx.role === "organizer" && <section className="panel">
        <h3>OptiMaxProAI assistant</h3>
        <p className="muted">An assistant from OptiMaxProAI can help you set up. By default an assistant can open <b>Settings, Preview and Go live only</b>. They can never see families, children, sponsors, donations or gifts.</p>
        {ctx.assistants.length > 0
          ? <p>Assistant accounts: {ctx.assistants.join(", ")}</p>
          : <p className="muted">No assistant has been given an account on this site.</p>}
        {ctx.assistants.length > 0 && <label className="ack" style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <input type="checkbox" checked={famHelp} disabled={busy} onChange={(e) => void setHelp(e.target.checked)} />
          <span><b>Let our assistant help with families</b> (managed support). This lets them open Families and Import, which show children's names and parents' details. They still cannot see sponsors, donations or gifts. Switch it off any time.{ctx.assistantGrantedAt && <small className="muted" style={{ display: "block" }}>Last changed by {ctx.assistantGrantedBy} on {new Date(ctx.assistantGrantedAt).toLocaleDateString()}.</small>}</span>
        </label>}
      </section>}

      {on("golive") && <>
        <section className="panel">
          <h3>Ready to go live?</h3>
          <p className="muted">Only the essentials are required. Everything else is a recommendation, so you can go live now and finish the rest later.</p>
          {([[true, "Required to go live"], [false, "Recommended"]] as const).map(([req, title]) => <div key={title} style={{ margin: "10px 0" }}><h4>{title}</h4><div style={{ display: "grid", gap: 8, marginTop: 6 }}>{checks.filter((k) => k.required === req).map((k) => <div key={k.label} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}><span aria-hidden="true" style={{ flex: "none", width: 18, height: 18, borderRadius: "50%", marginTop: 2, border: "2px solid " + (k.ok ? "var(--pine)" : "var(--line)"), background: k.ok ? "var(--pine)" : "transparent" }} /><span><b>{k.ok ? "Done" : req ? "Needed" : "To do"}:</b> {k.label}{!k.ok && k.hint && <small className="muted"> · {k.hint}</small>}</span></div>)}</div></div>)}
          <p className={checks.filter((k) => k.required).every((k) => k.ok) ? "ok" : "muted"}>{checks.filter((k) => k.required).every((k) => k.ok) ? "Your essentials are done. You are ready to go live." : `${checks.filter((k) => k.required && !k.ok).length} required item${checks.filter((k) => k.required && !k.ok).length > 1 ? "s" : ""} left.`}</p>
          <div className="acts">
            {draft ? <Link className="btn sm" href="/admin/preview">Preview your draft &amp; make it live</Link> : <a className="btn ghost sm" href="/" target="_blank" rel="noopener noreferrer">View the live page</a>}
          </div>
          {responsibility}
        </section>
        <section className="panel">
          <h3>Past campaigns</h3>
          {ctx.archive.length ? <div className="tw"><table><thead><tr><th>Campaign</th><th>Children</th><th>Sponsored</th><th>Saved</th></tr></thead><tbody>{ctx.archive.map((a) => <tr key={a.savedAt}><td>{a.name}</td><td>{a.children}</td><td>{a.sponsored}</td><td>{new Date(a.savedAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <p className="muted">No past campaigns saved yet.</p>}
          <p className="muted">Starting next year saves this campaign's numbers and settings, then moves the year and every date forward by one. It never copies children or sponsors and does not delete anything.</p>
          <button type="button" className="btn ghost sm" disabled={busy || dirty} onClick={() => act("start_next_year")}>Save this campaign and start {c.year + 1}</button>{dirty && <small className="muted"> Save your changes first.</small>}
        </section>
      </>}

      {!wiz && tab === "platform" && p && <section className="panel" style={{ background: "#1b1630", color: "#e9e4f7", borderColor: "#3a3260" }}>
        <p style={{ margin: 0 }}><span style={{ background: "#a98bff", color: "#1b1630", borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase" }}>OptiMaxProAI only</span></p>
        <h3 style={{ color: "#fff", marginTop: 8 }}>Platform controls</h3>
        <p style={{ color: "#b3abd1", margin: "0 0 8px" }}>Unlike the other tabs, these apply to the live site as soon as you save. They are not part of the draft.</p>
        <p style={{ color: "#b3abd1", margin: "0 0 12px" }}>Organizers never see this tab, and the server refuses any change from an organizer account.</p>
        <div className="two aligned-fields" style={{ color: "#fff" }}>
          <label className="field"><span className="lbl">Plan</span><select value={p.plan} onChange={(e) => setPlat({ ...p, plan: e.target.value as PlatformConfig["plan"] })}><option value="community">Community (free pilot)</option><option value="standard">Standard</option><option value="pro">Pro</option></select></label>
          <label className="field"><span className="lbl">Max children</span><input type="number" value={p.limits.maxChildren} onChange={(e) => setPlat({ ...p, limits: { ...p.limits, maxChildren: Number(e.target.value) || 1 } })} /></label>
          <label className="field"><span className="lbl">Max organizers</span><input type="number" value={p.limits.maxOrganizers} onChange={(e) => setPlat({ ...p, limits: { ...p.limits, maxOrganizers: Number(e.target.value) || 1 } })} /></label>
          <label className="field"><span className="lbl">Emails per month</span><input type="number" value={p.limits.emailsPerMonth} onChange={(e) => setPlat({ ...p, limits: { ...p.limits, emailsPerMonth: Number(e.target.value) || 0 } })} /></label>
        </div>
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Feature switches</h4>
        {([["moreArtwork", "More artwork choices (hearts, snowflakes, lanterns, candles, sunbursts)"], ["textMessages", "Text messages (not built yet)"], ["aiHelpers", "AI helpers (not built yet)"], ["partnerAgencies", "Partner agencies registering for families (not built yet)"]] as const).map(([k, label]) =>
          <label className="check" key={k} style={{ display: "flex", gap: 8, margin: "6px 0" }}><input type="checkbox" checked={p.features[k]} onChange={(e) => setPlat({ ...p, features: { ...p.features, [k]: e.target.checked } })} />{label}</label>)}
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Branding</h4>
        <label className="check" style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={p.poweredBy} onChange={(e) => setPlat({ ...p, poweredBy: e.target.checked })} />Show "Powered by OptiMaxProAI" in the footer</label>
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Pause this campaign</h4>
        <label className="check" style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={p.paused} onChange={(e) => setPlat({ ...p, paused: e.target.checked })} />Show the notice below instead of the public tree (organizers still get in)</label>
        <label className="field" style={{ marginTop: 8 }}><span className="lbl">Notice text</span><textarea value={p.pauseMessage} maxLength={300} onChange={(e) => setPlat({ ...p, pauseMessage: e.target.value })} /></label>
        <h4 style={{ color: "#fff", margin: "14px 0 6px" }}>Locked legal text</h4>
        <label className="field"><span className="lbl">Privacy summary shown on the registration page</span><textarea value={p.legalText} maxLength={1500} onChange={(e) => setPlat({ ...p, legalText: e.target.value })} /></label>
      </section>}

      {wiz && step === LAST_STEP && <>
        <section className="panel">
          <h3>Your campaign at a glance</h3>
          <div className="wiz-sum"><div><span>Campaign</span><b>{c.name || "Not set"}</b></div><div><span>Gifts due</span><b>{c.dates.giftsDue || "Not set"}</b></div><div><span>Gifts come back</span><b>{c.gifts.returnMethod === "dropoff" ? "Drop-off" : c.gifts.returnMethod === "mail" ? "Mailed" : "Drop-off or mailed"}</b></div><div><span>Colors</span><b>{pal.name}</b></div></div>
        </section>
        {!canGoLive && <section className="panel"><h4>{missing.required.length} required item{missing.required.length > 1 ? "s" : ""} to finish first</h4>{missList}</section>}
        {responsibility}
      </>}

      {wiz && <div className="panel wiz-foot">
        <span role="status" className={msg && !msg.ok ? "err" : "muted"}>{msg && !msg.ok ? msg.text : busy ? "Saving…" : dirty ? "Saving soon…" : draft ? "✓ Saved as a draft · not live yet" : "Changes save as you go"}</span>
        <span className="acts">
          <button type="button" className="btn ghost" disabled={step === 0} onClick={() => goStep(step - 1)}>Back</button>
          {step < LAST_STEP
            ? <button type="button" className="btn" onClick={() => goStep(step + 1)}>Continue</button>
            : <button type="button" className="btn" disabled={busy || !canGoLive} onClick={() => void finish()}>{canGoLive ? "Preview & make live" : `Finish ${missing.required.length} required item${missing.required.length > 1 ? "s" : ""} first`}</button>}
        </span>
      </div>}
      </div>
      {wiz && <aside className="wiz-pv" aria-label="Live preview"><h4>What sponsors will see</h4><div className="wiz-frame-box"><iframe key={previewKey} title="Preview of your draft" src="/admin/preview/frame" className="wiz-frame" /></div><p className="muted" style={{ fontSize: ".8rem", marginTop: 6 }}>Updates as you save. <Link href="/admin/preview">Open the full preview</Link></p></aside>}
      </div>

      {!wiz && tab !== "account" && tab !== "design" && <div className="panel" style={{ position: "sticky", bottom: 8, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
        <span role="status" className={msg ? (msg.ok ? "ok" : "err") : "muted"}>{msg ? msg.text : dirty ? "Unsaved changes" : draft ? "Draft saved · not live yet" : "Nothing changed · matches the live page"}</span>
        <span className="acts">
          {(draft || dirty) && <button type="button" className="btn ghost sm" disabled={busy} onClick={() => (dirty ? save(true) : router.push("/admin/preview"))}>{dirty ? "Save draft & preview" : "Preview & make live"}</button>}
          <button type="button" className="btn" disabled={busy || !dirty} onClick={() => save()}>{busy ? "Saving…" : "Save draft"}</button>
        </span>
      </div>}
    </>
  );
}
