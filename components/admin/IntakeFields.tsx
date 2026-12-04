"use client";
import type { ActiveField } from "@/lib/intake";

/** The optional intake questions for one scope (child or family), grouped. Values are keyed by field id. */
export default function IntakeFields({ fields, values, onChange, idPrefix, disabled }: { fields: ActiveField[]; values: Record<string, string>; onChange: (id: string, value: string) => void; idPrefix: string; disabled?: boolean }) {
  if (!fields.length) return null;
  const groups = Array.from(new Set(fields.map((f) => f.group)));
  return (
    <>
      {groups.map((g) => (
        <fieldset key={g} className="intake-group" style={{ border: 0, padding: 0, margin: "10px 0 0" }}>
          <legend className="lbl" style={{ fontWeight: 700, marginBottom: 4 }}>{g}</legend>
          <div className="three aligned-fields">
            {fields.filter((f) => f.group === g).map((f) => {
              const id = `${idPrefix}-${f.id}`;
              const v = values[f.id] || "";
              return (
                <div className="field" key={f.id} style={f.kind === "area" ? { gridColumn: "1 / -1" } : undefined}>
                  <label htmlFor={id}>{f.label}{f.required ? " *" : ""}{!f.sponsor && f.scope === "child" ? " (private)" : ""}</label>
                  {f.kind === "area" ? <textarea id={id} style={{ minHeight: 60 }} maxLength={300} value={v} disabled={disabled} onChange={(e) => onChange(f.id, e.target.value)} placeholder={f.hint} />
                    : f.kind === "choice" ? <select id={id} value={v} disabled={disabled} onChange={(e) => onChange(f.id, e.target.value)}><option value="">Not stated</option>{(f.options || []).map((o) => <option key={o}>{o}</option>)}</select>
                    : <input id={id} maxLength={300} value={v} disabled={disabled} onChange={(e) => onChange(f.id, e.target.value)} placeholder={f.hint} />}
                  {f.sponsor && f.scope === "child" && f.id !== "favColor" && <small className="muted">Sponsors will see this.</small>}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </>
  );
}
