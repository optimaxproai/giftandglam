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

/** Small code field on the Settings title line. Opens the campaign tabs; the first time it creates the code. */
export function SettingsLockInline({ hasCode }: { hasCode: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState(""), [again, setAgain] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!hasCode && code !== again) return setErr("Codes don't match");
    setBusy(true);
    const problem = await call({ action: hasCode ? "unlock" : "set", code });
    setBusy(false);
    if (problem) return setErr(problem);
    router.refresh();
  }
  return (
    <form className="lock-inline" onSubmit={submit}>
      <input type="password" autoComplete="off" aria-label={hasCode ? "Settings code" : "New code"} placeholder={hasCode ? "Code" : "New code"} value={code} onChange={(e) => setCode(e.target.value)} required />
      {!hasCode && <input type="password" autoComplete="off" aria-label="Repeat code" placeholder="Repeat" value={again} onChange={(e) => setAgain(e.target.value)} required />}
      <button className="btn sm" type="submit" disabled={busy}>{hasCode ? "Unlock settings" : "Set code"}</button>
      {err && <span className="lock-err" role="alert">{err}</span>}
    </form>
  );
}

/** Shown in the same spot once unlocked: lock again, or change the code. */
export function SettingsUnlockedInline() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(""), [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function lock() { await call({ action: "lock" }); router.refresh(); }
  async function change(e: React.FormEvent) {
    e.preventDefault();
    if (code !== again) return setMsg({ ok: false, t: "Codes don't match" });
    const problem = await call({ action: "set", code });
    if (problem) return setMsg({ ok: false, t: problem });
    setMsg({ ok: true, t: "Code changed" }); setCode(""); setAgain("");
  }
  return (
    <div className="lock-inline" style={{ flexWrap: "wrap", justifyContent: "flex-end" }}>
      {open && <form className="lock-inline" onSubmit={change}>
        <input type="password" autoComplete="off" aria-label="New code" placeholder="New code" value={code} onChange={(e) => setCode(e.target.value)} required minLength={6} />
        <input type="password" autoComplete="off" aria-label="Repeat code" placeholder="Repeat" value={again} onChange={(e) => setAgain(e.target.value)} required />
        <button className="btn ghost sm" type="submit">Save code</button>
        {msg && <span className={msg.ok ? "ok" : "lock-err"} role="status">{msg.t}</span>}
      </form>}
      <button type="button" className="btn ghost sm" onClick={() => setOpen(!open)}>{open ? "Close" : "Change code"}</button>
      <button type="button" className="btn sm" onClick={lock}>Lock settings</button>
    </div>
  );
}
