"use client";
import { useSort } from "@/components/SortHeader";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SponsorContact } from "@/lib/sponsorContacts";

export function ContactForm({ contact, close }: { contact: SponsorContact | null; close: () => void }) {
  const router = useRouter();
  const [links, setLinks] = useState(contact?.links ?? []);
  const [removeFlyer, setRemoveFlyer] = useState(false);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/sponsors", { method: "POST", body: new FormData(event.currentTarget) });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) setError(result.error || "Couldn't save donor.");
      else { router.refresh(); close(); }
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="panel private" style={{ marginBottom: 16 }}>
      <h3 style={{ marginBottom: 14 }}>{contact ? "Edit donor" : "Add donor"}</h3>
      <input type="hidden" name="id" value={contact?.id ?? ""} />
      <div className="two aligned-fields">
        <div className="field"><label className="lbl" htmlFor="sp-name">Sponsor or contact name</label><input id="sp-name" name="name" required maxLength={160} defaultValue={contact?.name ?? ""} /><label className="check show-on-tree"><input type="checkbox" name="showName" value="true" defaultChecked={contact?.show_name ?? true} />Show on The Tree page</label></div>
        <div className="field"><label className="lbl" htmlFor="sp-org">Business / organization</label><input id="sp-org" name="organization" maxLength={160} defaultValue={contact?.organization ?? ""} /><label className="check show-on-tree"><input type="checkbox" name="showOrg" value="true" defaultChecked={contact?.show_org ?? true} />Show on The Tree page</label></div>
        <label className="field"><span className="lbl">Email</span><input name="email" type="email" maxLength={200} defaultValue={contact?.email ?? ""} /></label>
        <label className="field"><span className="lbl">Phone</span><input name="phone" type="tel" maxLength={60} defaultValue={contact?.phone ?? ""} /></label>
      </div>
      <div className="field">
        <span className="lbl">Website, social media or other links</span>
        {links.map((link, index) => <div className="item-row" key={index}><input type="url" name="links" aria-label={`Sponsor link ${index + 1}`} placeholder="https://..." value={link} onChange={(e) => setLinks((current) => current.map((value, i) => i === index ? e.target.value : value))} /><button type="button" className="btn ghost sm" onClick={() => setLinks((current) => current.filter((_, i) => i !== index))}>Remove</button></div>)}
        <div><button type="button" className="btn ghost sm" disabled={links.length >= 10} onClick={() => setLinks([...links, ""])}>+ Add link</button></div>
        <label className="check show-on-tree"><input type="checkbox" name="showLinks" value="true" defaultChecked={contact?.show_links ?? true} />Show on The Tree page</label>
      </div>
      <label className="field"><span className="lbl">Notes (private)</span><textarea name="notes" maxLength={2000} defaultValue={contact?.notes ?? ""} placeholder="Donation commitments, preferred contact method or follow-up details" /></label>
      <label className="field"><span className="lbl">Sponsor flyer (optional)</span><input type="file" name="flyer" accept="application/pdf,image/jpeg,image/png" /><small>PDF, JPG or PNG, up to 2 MB. Organizer access only.</small></label>
      {contact?.flyer_name && <label className="check"><input type="checkbox" name="removeFlyer" value="true" checked={removeFlyer} onChange={(e) => setRemoveFlyer(e.target.checked)} />Remove the existing flyer ({contact.flyer_name})</label>}
      <label className="field"><span className="lbl">Sponsor logo (optional)</span><input type="file" name="logo" accept="image/png,image/jpeg,image/webp" /><small>PNG, JPG or WebP, up to 1 MB. Best at 600 × 200 px with a see-through background.</small><label className="check show-on-tree"><input type="checkbox" name="showLogo" value="true" defaultChecked={contact?.show_logo ?? true} />Show on The Tree page</label></label>
      {contact?.logo_type && <label className="check"><input type="checkbox" name="removeLogo" value="true" checked={removeLogo} onChange={(e) => setRemoveLogo(e.target.checked)} />Remove the existing logo</label>}
      <label className="check" style={{ background: "var(--pine-soft)", borderRadius: 10, padding: "8px 10px" }}><input type="checkbox" name="display" value="true" defaultChecked={contact?.display ?? false} /><span><b>Show this donor on The Tree page.</b> Only the parts ticked above appear, never your private notes, email or phone.</span></label>
      {error && <div className="err" role="alert">{error}</div>}
      <div className="acts"><button type="submit" className="btn" disabled={busy}>{busy ? "Saving…" : "Save donor"}</button><button className="btn ghost" type="button" disabled={busy} onClick={close}>Cancel</button></div>
    </form>
  );
}

/** One-click Display and logo upload right in the table, so nobody has to open the edit form for the common case. */
function QuickShow({ contact }: { contact: SponsorContact }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function send(fields: Record<string, string | File>) {
    setBusy(true); setErr("");
    const fd = new FormData(); fd.set("quick", "true"); fd.set("id", contact.id);
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    try {
      const res = await fetch("/api/admin/sponsors", { method: "POST", body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setErr(body.error || "Couldn't save."); else router.refresh();
    } catch { setErr("Couldn't reach the server."); } finally { setBusy(false); }
  }
  return (
    <div style={{ display: "grid", gap: 6, minWidth: 150 }}>
      <label className="check" style={{ display: "flex", gap: 6 }}><input type="checkbox" disabled={busy} checked={contact.display} onChange={(e) => send({ display: String(e.target.checked) })} /><b>Display</b></label>
      <span className="muted" style={{ fontSize: ".8rem" }}>{contact.logo_type ? "Logo added" : "No logo yet"}</span>
      <label className="btn ghost sm" style={{ cursor: busy ? "wait" : "pointer", justifySelf: "start" }}>{contact.logo_type ? "Replace logo" : "Upload logo"}<input type="file" hidden disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) send({ logo: f }); e.target.value = ""; }} /></label>
      {err && <small className="err" role="alert">{err}</small>}
    </div>
  );
}

export default function SponsorContacts({ contacts }: { contacts: SponsorContact[] }) {
  const { sorted, th } = useSort(contacts, { name: (c) => c.name || c.organization, contact: (c) => c.email || c.phone, flyer: (c) => !!c.flyer_name, shown: (c) => c.display });
  const [entry, setEntry] = useState<SponsorContact | "new" | null>(null);
  return (
    <section style={{ marginBottom: 24 }}>
      <div className="page-h">
        <div><h3>Donors &amp; partners on The Tree</h3><p className="muted" style={{ margin: 0 }}>Tick <b>Display</b> to thank a donor, with their logo, at the bottom of The Tree page. You can also do this from the Donations tab. Use Edit to choose which parts show.</p></div>
        <button className="btn" onClick={() => setEntry("new")}>+ Add donor</button>
      </div>
      {entry && <ContactForm key={entry === "new" ? "new" : entry.id} contact={entry === "new" ? null : entry} close={() => setEntry(null)} />}
      {contacts.length === 0 ? <div className="panel muted">Add a donor or business partner you want to thank on The Tree page, with their logo and flyer.</div> : (
        <div className="tw"><table>
          <thead><tr>{th("name", "Name / organization")}{th("contact", "Contact")}<th>Links</th><th>Notes</th>{th("flyer", "Flyer")}{th("shown", "On Tree page")}<th></th></tr></thead>
          <tbody>{sorted.map((contact) => <tr key={contact.id}>
            <td><b>{contact.name}</b><br /><span className="muted">{contact.organization}</span></td>
            <td>{contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}<br />{contact.phone}</td>
            <td>{contact.links.map((link, i) => <div key={i}><a href={link} target="_blank" rel="noopener noreferrer">{new URL(link).hostname}</a></div>)}</td>
            <td style={{ maxWidth: 240, whiteSpace: "pre-wrap" }}>{contact.notes || "—"}</td>
            <td>{contact.flyer_name ? <a href={`/api/admin/sponsors?id=${contact.id}`}>Download flyer</a> : "—"}</td>
            <td><QuickShow contact={contact} /></td>
            <td><button type="button" className="btn ghost sm" onClick={() => setEntry(contact)}>Edit</button></td>
          </tr>)}</tbody>
        </table></div>
      )}
    </section>
  );
}
