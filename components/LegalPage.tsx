import type { ReactNode } from "react";
import { SiteShell } from "@/components/Festive";

export const LEGAL_UPDATED = "December 2, 2026";

/** Shared layout for the Terms of Use and Privacy Policy. */
export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SiteShell>
      <article className="panel legal">
        <h1>{title}</h1>
        <p className="muted">Last updated: {LEGAL_UPDATED}</p>
        {children}
      </article>
    </SiteShell>
  );
}
