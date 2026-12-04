"use client";
import type { ReactNode } from "react";

/** Add, remove and reorder rows. The caller renders the fields of one row. */
export default function ListEditor<T>({ items, onChange, render, blank, max, addLabel, itemLabel, hideAdd }: {
  items: T[]; onChange: (next: T[]) => void; render: (item: T, set: (patch: Partial<T>) => void, i: number) => ReactNode; blank: T; max: number; addLabel: string; itemLabel: string; hideAdd?: boolean;
}) {
  const move = (i: number, d: number) => { const n = [...items]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {items.length === 0 && <p className="muted" style={{ margin: 0 }}>Nothing added yet.</p>}
      {items.map((it, i) => (
        <div key={i} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 10, display: "grid", gap: 8 }}>
          {render(it, (patch) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))), i)}
          <div className="acts">
            <button type="button" className="btn ghost sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${itemLabel} ${i + 1} up`}>↑</button>
            <button type="button" className="btn ghost sm" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${itemLabel} ${i + 1} down`}>↓</button>
            <button type="button" className="btn ghost sm" onClick={() => onChange(items.filter((_, k) => k !== i))}>Remove</button>
          </div>
        </div>
      ))}
      {!hideAdd && <div><button type="button" className="btn ghost sm" disabled={items.length >= max} onClick={() => onChange([...items, blank])}>+ {addLabel}</button>{items.length >= max && <small className="muted"> Limit of {max} reached.</small>}</div>}
    </div>
  );
}
