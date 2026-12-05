import type { PublicSponsor } from "@/lib/sponsorContacts";
import { DEFAULT_WORDS, type Words } from "@/lib/words";

/** Public thank-you list of our sponsors. Only sponsors an organizer ticked "Display" appear. Edited only by organizers under Sponsors & Donations. */
export default function SponsorsList({ sponsors, words }: { sponsors: PublicSponsor[]; words?: Words }) {
  const w = words ?? DEFAULT_WORDS;
  if (!sponsors.length) return null;
  return (
    <section className="panel sponsors-on-tree" aria-label={w.givers}>
      <h2>Our {w.givers}</h2>
      <p className="muted">Thank you to the businesses and neighbors who make this drive possible.</p>
      <ul className="sponsor-list">
        {sponsors.map((s) => (
          <li key={s.id}>
            {s.hasLogo && <div><img src={`/api/sponsor-logo/${s.id}`} alt={`${s.organization || s.name} logo`} className="sponsor-logo" loading="lazy" /></div>}
            {s.name && <b>{s.name}</b>}{s.organization && (s.name ? <span className="muted"> · {s.organization}</span> : <b>{s.organization}</b>)}
            {s.links.map((l, i) => { let host = l; try { host = new URL(l).hostname.replace(/^www\./, ""); } catch {} return <div key={i}><a href={l} target="_blank" rel="noopener noreferrer">{host}</a></div>; })}
          </li>
        ))}
      </ul>
    </section>
  );
}
