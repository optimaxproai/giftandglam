"use client";
import { Children, useState, type ReactNode } from "react";

/**
 * One adopted angel shows at a time, with "Next · 2 of 3" links when a sponsor has more than one.
 * Printing shows every angel (each on its own pages), so nothing is hidden from a printout.
 */
export default function MineAngels({ labels, children }: { labels: string[]; children: ReactNode }) {
  const slides = Children.toArray(children);
  const [i, setI] = useState(0);
  const n = slides.length;
  if (n <= 1) return <div className="mine-slide on">{slides[0]}</div>;
  const prev = (i - 1 + n) % n, next = (i + 1) % n;
  return (
    <div>
      <nav className="mine-pager no-print" aria-label="Your angels">
        <button type="button" className="btn ghost sm" onClick={() => setI(prev)} aria-label={`Previous angel: ${labels[prev]}`}>← {labels[prev]}</button>
        <span className="mine-pager-count" role="status" aria-live="polite">Angel <b>{i + 1}</b> of <b>{n}</b></span>
        <button type="button" className="btn gold sm" onClick={() => setI(next)} aria-label={`Next angel: ${labels[next]}`}>Next · {labels[next]} →</button>
      </nav>
      {slides.map((s, k) => (
        <div key={k} className={`mine-slide${k === i ? " on" : ""}`} hidden={k !== i}>{s}</div>
      ))}
    </div>
  );
}
