"use client";
import { confetti } from "@/lib/confetti";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Status } from "@/lib/types";

type Gift = "none" | "pledged" | "received";
type Sponsor = { id: string; name: string; email: string; phone: string | null; adopted: string | null } | null;

const STEPS: { status: Exclude<Status, "available">; title: string; detail: string }[] = [
  { status: "claimed", title: "Sponsored", detail: "A sponsor has adopted this angel." },
  { status: "purchased", title: "Shopping complete", detail: "The sponsor says they are done shopping." },
  { status: "returned", title: "Gifts checked-in", detail: "You checked the gifts in at drop-off (due Dec 10)." },
  { status: "given", title: "Given out", detail: "Handed to the family at the giveaway (Dec 12)." },
];
const ORDER: Status[] = ["available", "claimed", "purchased", "returned", "given"];
const LABEL: Record<Status, string> = { available: "Available", claimed: "Sponsored", purchased: "Shopping complete", returned: "Gifts checked-in", given: "Given out" };

/** Sponsorship and gift progress as switches. Turning a step on turns on the steps before it; turning it off turns off the steps after it. */
export default function SponsorshipPanel({ id, status, gift, sponsor }: { id: string; status: Status; gift: Gift; sponsor: Sponsor }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: sponsor?.name ?? "", email: sponsor?.email ?? "", phone: sponsor?.phone ?? "" });
  const level = ORDER.indexOf(status);

  async function post(body: unknown) {
    setBusy(true);
    setErr("");
    setNote("");
    try {
      const res = await fetch("/api/admin/child", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't save.");
      router.refresh();
      return true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveSponsor() {
    if (!sponsor) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/sponsor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: sponsor.id, name: form.name, email: form.email, phone: form.phone || null }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't save.");
      setEditing(false);
      setNote("Sponsor details saved.");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  const flipStep = (i: number) => {
    const on = level >= i + 1;
    // Turning a step off goes back to the step before it (or Available, which also releases the sponsor).
    const next = on ? ORDER[i] : ORDER[i + 1];
    // A smaller burst for the team when shopping becomes complete (only on the change, never on page load).
    void post({ action: "status", id, status: next }).then((ok) => { if (ok && next === "purchased" && status !== "purchased") confetti(90); });
  };
  const setGift = (value: Gift) => void post({ action: "gift", id, value });

  async function clearAll() {
    if (await post({ action: "clear_all", id })) {
      setConfirm(false);
      setNote("Cleared. Status is Available, no sponsor, gift cards off. The tree setting was not changed.");
    }
  }

  const Switch = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch${on ? " on" : ""}`} disabled={busy} onClick={onClick}><i aria-hidden="true" /></button>
  );

  return (
    <div className="panel sponsorship-panel" aria-labelledby="sg-title">
      <h3 id="sg-title" style={{ marginBottom: 4 }}>Sponsorship and gifts</h3>
      <p className="muted" style={{ marginBottom: 8 }}>Status: <span className={`pill ${status}`}>{LABEL[status]}</span></p>
      {sponsor && editing ? (
        <form className="sponsor-box sponsor-edit" onSubmit={(e) => { e.preventDefault(); void saveSponsor(); }}>
          <label>Name<input value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label>Email<input type="email" value={form.email} maxLength={200} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
          <label>Phone<input value={form.phone} maxLength={40} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Optional" /></label>
          <div className="acts"><button type="submit" className="btn sm" disabled={busy}>{busy ? "Saving…" : "Save"}</button><button type="button" className="btn ghost sm" disabled={busy} onClick={() => { setEditing(false); setErr(""); setForm({ name: sponsor.name, email: sponsor.email, phone: sponsor.phone ?? "" }); }}>Cancel</button></div>
        </form>
      ) : sponsor ? (
        <div className="sponsor-box"><b>{sponsor.name}</b><span>{sponsor.email}</span><span>{sponsor.phone || "No phone"}</span>{sponsor.adopted && <span className="muted">Adopted {sponsor.adopted}</span>}<button type="button" className="sponsor-pencil" aria-label="Edit sponsor details" title="Edit sponsor details" onClick={() => { setForm({ name: sponsor.name, email: sponsor.email, phone: sponsor.phone ?? "" }); setEditing(true); setNote(""); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg></button></div>
      ) : (
        <div className="sponsor-box"><b>Sponsor TBD</b><span className="muted">Sponsors adopt on the public tree. You can also turn on Sponsored yourself.</span></div>
      )}
      <ul className="step-list">
        {STEPS.map((s, i) => (
          <li key={s.status} className="step-row">
            <Switch on={level >= i + 1} label={s.title} onClick={() => flipStep(i)} />
            <div><div className="step-title">{s.title}</div><div className="step-detail">{s.detail}</div></div>
          </li>
        ))}
      </ul>
      <h4 className="step-group">Gift cards (optional)</h4>
      <ul className="step-list">
        <li className="step-row">
          <Switch on={gift !== "none"} label="Gift card pledged" onClick={() => setGift(gift === "none" ? "pledged" : "none")} />
          <div><div className="step-title">Gift card pledged</div><div className="step-detail">The sponsor promised a gift card.</div></div>
        </li>
        <li className="step-row">
          <Switch on={gift === "received"} label="Gift card received" onClick={() => setGift(gift === "received" ? "pledged" : "received")} />
          <div><div className="step-title">Gift card received</div><div className="step-detail">You have the card in hand.</div></div>
        </li>
      </ul>
      {err && <div className="err" role="alert">{err}</div>}
      <div className="step-clear">
        <h4 className="step-group">Start over</h4>
        {!confirm ? (
          <button type="button" className="btn ghost sm" disabled={busy} onClick={() => { setConfirm(true); setNote(""); }}>Clear all settings</button>
        ) : (
          <div className="err" role="alertdialog" aria-label="Confirm clear all" style={{ display: "grid", gap: 8 }}>
            <p><b>Reset this angel?</b> This removes the sponsor, turns every step and gift card off, and sets the status back to Available. The tree setting is left as it is. Gifts already received are not undone, so check first.</p>
            <div className="acts"><button type="button" className="btn sm" disabled={busy} onClick={clearAll}>Yes, clear everything</button><button type="button" className="btn ghost sm" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button></div>
          </div>
        )}
        {note && <p className="ok" role="status" style={{ marginTop: 8 }}>{note}</p>}
      </div>
      <p className="muted" style={{ fontSize: ".78rem", marginTop: 10 }}>Given out means the gifts were handed to the family at the giveaway.</p>
    </div>
  );
}
