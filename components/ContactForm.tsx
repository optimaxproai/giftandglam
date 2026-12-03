"use client";
import { useState } from "react";
import { TOPICS } from "@/lib/contactMessage";

export default function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(f)) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) setError(out.error || "Couldn't send your message. Please try again.");
      else setSent(true);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <div className="panel" role="status"><h3>Thank you! Your message was sent.</h3><p className="muted">The organizers will reply to the email address you gave. You can close this page.</p></div>;
  return (
    <form onSubmit={submit} className="panel">
      <div className="two aligned-fields">
        <label className="field"><span className="lbl">Your name</span><input name="name" required maxLength={120} autoComplete="name" /></label>
        <label className="field"><span className="lbl">Email</span><input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <label className="field"><span className="lbl">Phone (optional)</span><input name="phone" type="tel" maxLength={40} autoComplete="tel" /></label>
        <label className="field"><span className="lbl">What is this about?</span><select name="topic" defaultValue="question">{Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
      <label className="field"><span className="lbl">Message</span><textarea name="message" required minLength={5} maxLength={3000} rows={6} /></label>
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {error && <div className="err" role="alert">{error}</div>}
      <div className="acts"><button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send message"}</button></div>
    </form>
  );
}
