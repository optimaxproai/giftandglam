"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

async function call(body: unknown): Promise<string | null> {
  try {
    const res = await fetch("/api/admin/settings-lock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return null;
    return (await res.json().catch(() => ({}))).error || "That didn't work.";
  } catch { return "Couldn't reach the server."; }
}

/** Shown instead of the campaign settings until the code is entered (or created, the very first time). */
export function SettingsLockPanel({ hasCode }: { hasCode: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState(""), [again, setAgain] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!hasCode && code !== again) return setErr("The two codes don't match.");
    setBusy(true);
    const problem = await call({ action: hasCode ? "unlock" : "set", code });
    setBusy(false);
    if (problem) return setErr(problem);
    router.refresh();
  }
  return (
    <section className="panel" style={{ maxWidth: 520 }}>
      <h3>🔒 Campaign settings are locked</h3>
      <p className="muted">{hasCode ? "Enter the settings code to open the campaign name, dates, look, home page, intake form and artwork. Organizers without the code can still manage families, gifts and their own account." : "Create a settings code. After that, the campaign settings stay hidden until someone enters it. Choose something only the owner knows, and keep it safe."}</p>
      <form onSubmit={submit} style={{ display: "grid", gap: 10, marginTop: 10 }}>
        <label className="field"><span className="lbl">{hasCode ? "Settings code" : "New code (at least 6 characters)"}</span><input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} required /></label>
        {!hasCode && <label className="field"><span className="lbl">Type it again</span><input type="password" autoComplete="off" value={again} onChange={(e) => setAgain(e.target.value)} required /></label>}
        {err && <div className="err" role="alert">{err}</div>}
        <div><button className="btn" type="submit" disabled={busy}>{busy ? "Checking…" : hasCode ? "Unlock settings" : "Create code and unlock"}</button></div>
      </form>
    </section>
  );
}

/** Shown above the unlocked settings: lock again, or change the code. */
export function SettingsLockBar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(""), [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function lock() { await call({ action: "lock" }); router.refresh(); }
  async function change(e: React.FormEvent) {
    e.preventDefault();
    if (code !== again) return setMsg({ ok: false, t: "The two codes don't match." });
    const problem = await call({ action: "set", code });
    if (problem) return setMsg({ ok: false, t: problem });
    setMsg({ ok: true, t: "Code changed. Every other browser is locked out." }); setCode(""); setAgain("");
  }
  return (
    <div className="panel" style={{ marginBottom: 12, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <span>🔓 Campaign settings are unlocked in this browser for 8 hours.</span>
        <span className="acts"><button type="button" className="btn ghost sm" onClick={() => setOpen(!open)}>{open ? "Close" : "Change code"}</button><button type="button" className="btn sm" onClick={lock}>Lock now</button></span>
      </div>
      {open && <form onSubmit={change} className="acts" style={{ alignItems: "end" }}>
        <label className="field"><span className="lbl">New code</span><input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} required minLength={6} /></label>
        <label className="field"><span className="lbl">Again</span><input type="password" autoComplete="off" value={again} onChange={(e) => setAgain(e.target.value)} required /></label>
        <button className="btn sm" type="submit">Save new code</button>
        {msg && <span role="status" className={msg.ok ? "ok" : "err"}>{msg.t}</span>}
      </form>}
    </div>
  );
}
