"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { DESIGN_SPECS, type DesignKind, type DesignSpec } from "@/lib/designAssets";
import type { CampaignConfig } from "@/lib/campaignConfig";

/** A blank guide at exactly the right size, so a designer (or Canva) can start from the right canvas. */
function downloadGuide(s: DesignSpec) {
  const cv = document.createElement("canvas");
  cv.width = s.width; cv.height = s.height;
  const g = cv.getContext("2d")!;
  g.fillStyle = s.transparent ? "rgba(0,0,0,0)" : "#f4efe3";
  g.fillRect(0, 0, s.width, s.height);
  g.strokeStyle = "#8a6d1d"; g.lineWidth = Math.max(2, s.width / 400); g.setLineDash([12, 8]);
  g.strokeRect(4, 4, s.width - 8, s.height - 8);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(s.width, s.height); g.moveTo(s.width, 0); g.lineTo(0, s.height); g.globalAlpha = .35; g.stroke(); g.globalAlpha = 1;
  g.fillStyle = "#3b3b3b"; g.font = `bold ${Math.max(16, Math.round(s.width / 28))}px sans-serif`; g.textAlign = "center";
  g.fillText(`${s.label}: ${s.width} × ${s.height} px`, s.width / 2, s.height / 2 - 6);
  g.font = `${Math.max(12, Math.round(s.width / 44))}px sans-serif`;
  g.fillText(s.transparent ? "Keep the background see-through. Delete this guide layer." : "Cover the whole canvas. Delete this guide layer.", s.width / 2, s.height / 2 + Math.round(s.width / 30));
  const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = `${s.id}-${s.width}x${s.height}-guide.png`; a.click();
}

const readFile = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("read")); r.readAsDataURL(f); });

export default function DesignTab({ c, onChange }: { c: CampaignConfig; onChange: (design: CampaignConfig["design"]) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, { ok: boolean; text: string }>>({});
  async function send(kind: DesignKind, dataUrl: string | null) {
    setBusy(kind);
    try {
      const res = await fetch("/api/admin/design", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, dataUrl }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setMsg((m) => ({ ...m, [kind]: { ok: false, text: body.error || "Couldn't save that image." } }));
      else { setMsg((m) => ({ ...m, [kind]: { ok: true, text: dataUrl ? "Added to your draft. Preview it, then make it live." : "Removed from your draft." } })); onChange({ ...c.design, [kind]: body.version ?? 0 }); }
    } catch { setMsg((m) => ({ ...m, [kind]: { ok: false, text: "Couldn't reach the server." } })); }
    finally { setBusy(null); }
  }
  async function pick(spec: DesignSpec, f: File | undefined) {
    if (!f) return;
    try { await send(spec.id, await readFile(f)); } catch { setMsg((m) => ({ ...m, [spec.id]: { ok: false, text: "Couldn't read that file." } })); }
  }
  return (
    <>
      <section className="panel">
        <h3>Your own design</h3>
        <p className="muted">Upload artwork to make the home page yours. Each piece saves into your draft the moment you upload it. Nothing goes live until you preview it and press Make this live. Anything you leave empty keeps the standard look. Only upload artwork you own or have the right to use.</p>
      </section>
      {DESIGN_SPECS.map((s) => {
        const v = c.design[s.id], m = msg[s.id];
        return (
          <section className="panel" key={s.id}>
            <h3>{s.label}</h3>
            <p className="muted">{s.where}</p>
            <div className="two" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,260px)", alignItems: "start", gap: 16 }}>
              <div>
                <ul className="list" style={{ paddingLeft: 18, marginBottom: 10 }}>
                  <li><b>Best size:</b> {s.width} × {s.height} px{s.transparent ? ", see-through background" : ""}</li>
                  <li><b>Smallest we accept:</b> {s.minWidth} × {s.minHeight} px</li>
                  <li><b>Files:</b> {s.formats}, up to {Math.round(s.maxBytes / 1024)} KB</li>
                </ul>
                <div className="acts">
                  <label className="btn sm" style={{ cursor: busy ? "wait" : "pointer" }}>{busy === s.id ? "Uploading…" : v ? "Replace image" : "Upload image"}
                    <input type="file" hidden disabled={!!busy} accept={s.transparent ? "image/png,image/webp" : "image/png,image/jpeg,image/webp"} onChange={(e) => { pick(s, e.target.files?.[0]); e.target.value = ""; }} /></label>
                  {v > 0 && <button type="button" className="btn ghost sm" disabled={!!busy} onClick={() => send(s.id, null)}>Remove</button>}
                  <button type="button" className="btn ghost sm" onClick={() => downloadGuide(s)}>Download size guide</button>
                </div>
                {m && <p role="status" className={m.ok ? "ok" : "err"} style={{ marginTop: 8 }}>{m.text}</p>}
              </div>
              <div style={{ border: "1px dashed var(--line)", borderRadius: 12, minHeight: 90, display: "grid", placeItems: "center", background: s.transparent ? "#3a5d4e" : "var(--frost)", padding: 8 }}>
                {v > 0 ? <img src={`/api/design/${s.id}?v=${v}&draft=1`} alt={`${s.label} preview`} style={{ maxWidth: "100%", maxHeight: 160, objectFit: "contain" }} /> : <small className="muted" style={{ color: s.transparent ? "#d8efe2" : undefined }}>Standard look</small>}
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
