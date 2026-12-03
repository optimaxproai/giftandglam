import type { PublicSponsor } from "@/lib/sponsorContacts";

/** Public thank-you list of our sponsors. Edited only by organizers under Sponsors & Donations. */
export default function SponsorsList({ sponsors }: { sponsors: PublicSponsor[] }) {
  if (!sponsors.length) return null;
  return (
    <section className="panel sponsors-on-tree" aria-label="Sponsors">
      <h2>Our Sponsors</h2>
      <p className="muted">Thank you to the businesses and neighbors who make this drive possible.</p>
      <ul className="sponsor-list">
        {sponsors.map((s) => (
          <li key={s.id}>
            <b>{s.name}</b>{s.organization && <span className="muted"> · {s.organization}</span>}
            {s.links.map((l, i) => { let host = l; try { host = new URL(l).hostname.replace(/^www\./, ""); } catch {} return <div key={i}><a href={l} target="_blank" rel="noopener noreferrer">{host}</a></div>; })}
          </li>
        ))}
      </ul>
    </section>
  );
}
