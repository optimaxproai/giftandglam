"use client";
import { useState } from "react";
import EditPencil from "@/components/EditPencil";
import type { SponsorContact } from "@/lib/sponsorContacts";
import { ContactForm } from "./SponsorContacts";

/** Organizer-only sponsor list shown on the tree page, with each sponsor's private notes. */
export default function SponsorsOnTree({ contacts }: { contacts: SponsorContact[] }) {
  const [editing, setEditing] = useState<SponsorContact | null>(null);
  return (
    <section className="panel private sponsors-on-tree" aria-label="Sponsors">
      <h2>Sponsors</h2>
      <p className="muted">Visible to organizers only. Use the pencil to update a sponsor&rsquo;s details or notes.</p>
      {editing && <ContactForm key={editing.id} contact={editing} close={() => setEditing(null)} />}
      {contacts.length === 0 ? <p className="muted">No sponsors recorded yet. Add them under Sponsors &amp; Donations.</p> : (
        <ul className="sponsor-list">
          {contacts.map((c) => (
            <li key={c.id}>
              <div className="sponsor-list-head">
                <b>{c.name}</b>{c.organization && <span className="muted"> · {c.organization}</span>}
                <EditPencil label={`Edit ${c.name}`} onClick={() => setEditing(c)} />
              </div>
              <div className="muted">{[c.email, c.phone].filter(Boolean).join(" · ") || "No contact details"}</div>
              <div className="sponsor-notes"><small className="lbl">Organizer&rsquo;s notes</small><p>{c.notes || "No notes."}</p></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
