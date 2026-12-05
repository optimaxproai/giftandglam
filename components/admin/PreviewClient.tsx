"use client";
import Link from "next/link";
import { useState } from "react";

const WIDTHS = [["Desktop", "100%"], ["Tablet", "820px"], ["Phone", "390px"]] as const;

/** The preview window plus the three choices: make it live, keep editing, or throw the draft away. */
export default function PreviewClient({ changes, savedAt, savedBy, needsCode, intakeChanged, blocked = [] }: { blocked?: string[]; changes: string[]; savedAt: string; savedBy: string; needsCode: boolean; intakeChanged: boolean }) {
  const [view, setView] = useState<"tree" | "intake">("tree");
  const [width, setWidth] = useState<string>("100%");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"live" | "discarded" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  async function act(action: "publish" | "discard_draft") {
    if (action === "publish" && !window.confirm("Make these changes live? Sponsors will see them straight away.")) return;
    if (action === "discard_draft" && !window.confirm("Throw away this draft? The live page stays as it is and your unpublished changes are lost.")) return;
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setErr(body.error || "That didn't work. Please try again.");
      else setDone(action === "publish" ? "live" : "discarded");
    } catch { setErr("Couldn't reach the server. Try again."); } finally { setBusy(false); }
  }

  if (done) return (
    <section className="panel" role="status">
      <h3>{done === "live" ? "It's live." : "Draft discarded."}</h3>
      <p className="muted">{done === "live" ? "Sponsors now see these changes. You can keep adjusting in Settings; nothing goes live again until you make it live from this page." : "The public page was not changed."}</p>
      <div className="acts">{done === "live" && <a className="btn sm" href="/" target="_blank" rel="noopener noreferrer">View the live page</a>}<Link className="btn ghost sm" href="/admin/settings">Back to settings</Link></div>
    </section>
  );

  return (
    <>
      <section className="panel" aria-label="What is different">
        <h3>What changes when you make this live</h3>
        <ul className="list" style={{ paddingLeft: 18, margin: "6px 0" }}>{changes.map((c) => <li key={c}>{c}</li>)}</ul>
        <p className="muted" style={{ fontSize: 13 }}>Draft saved {savedAt ? new Date(savedAt).toLocaleString() : ""}{savedBy ? ` by ${savedBy}` : ""}. The live page has not changed.</p>
        {needsCode && <p className="banner-warn" role="note">These changes include campaign settings that are locked. Enter your settings code on the <Link href="/admin/settings">Settings page</Link>, then come back to make them live.</p>}
        {blocked.length > 0 && <p className="banner-warn" role="note">Before you can go live: {blocked.join("; ")}. <Link href="/admin/settings">Finish these in the setup guide</Link>.</p>}
        {err && <p className="err" role="alert">{err}</p>}
        <div className="acts" style={{ flexWrap: "wrap" }}>
          <button type="button" className="btn" disabled={busy || needsCode || blocked.length > 0} onClick={() => act("publish")}>{busy ? "Working…" : "Make this live"}</button>
          <Link className="btn ghost sm" href="/admin/settings">Keep editing</Link>
          <button type="button" className="btn ghost sm" disabled={busy} onClick={() => act("discard_draft")}>Discard draft</button>
        </div>
      </section>

      <section className="panel" aria-label="Draft preview" style={{ padding: 0, overflow: "hidden" }}>
        <div className="acts" style={{ padding: "10px 12px", flexWrap: "wrap", justifyContent: "space-between", borderBottom: "1px solid var(--line, #d7ddd9)" }}>
          <div className="acts" role="tablist" aria-label="What to preview">
            <button type="button" role="tab" aria-selected={view === "tree"} className={`btn sm ${view === "tree" ? "" : "ghost"}`} onClick={() => setView("tree")}>The home page</button>
            <button type="button" role="tab" aria-selected={view === "intake"} className={`btn sm ${view === "intake" ? "" : "ghost"}`} onClick={() => setView("intake")}>Intake form{intakeChanged ? " (changed)" : ""}</button>
          </div>
          <div className="acts" role="group" aria-label="Screen size">
            {WIDTHS.map(([name, w]) => <button key={name} type="button" aria-pressed={width === w} className={`btn sm ${width === w ? "" : "ghost"}`} onClick={() => setWidth(w)}>{name}</button>)}
            <button type="button" className="btn ghost sm" onClick={() => setNonce((n) => n + 1)}>Refresh</button>
          </div>
        </div>
        <div style={{ background: "#e9efec", padding: width === "100%" ? 0 : 12, overflowX: "auto" }}>
          <iframe key={`${view}-${nonce}`} title="Draft preview" src={`/admin/preview/frame${view === "intake" ? "?view=intake" : ""}`} style={{ width, maxWidth: "100%", height: 820, border: 0, display: "block", margin: "0 auto", background: "#fff" }} />
        </div>
      </section>
    </>
  );
}
