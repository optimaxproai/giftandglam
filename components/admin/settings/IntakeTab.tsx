"use client";
import ListEditor from "./ListEditor";
import type { CampaignConfig } from "@/lib/campaignConfig";
import { INTAKE_FIELDS, newCustomId, customScope, customSponsor, type CustomField, type IntakeConfig, type IntakeMode, type IntakeScope } from "@/lib/intake";

const ALWAYS = ["Child's name (private) and age", "Gender", "Shirt, coat, pants and shoe sizes", "Wants, needs and up to 3 interests", "Gift cards (optional)", "Family name, phone, email and story (private)"];

const who = (sponsor: boolean) => (sponsor ? "Sponsors see it" : "Organizers only");
const placeOf = (id: string) => (customScope(id) === "family" ? "Family · organizers only" : customSponsor(id) ? "Child · sponsors see it" : "Child · organizers only");

export default function IntakeTab({ c, update }: { c: CampaignConfig; update: (fn: (i: IntakeConfig) => IntakeConfig) => void }) {
  const intake = c.intake;
  const groups = Array.from(new Set(INTAKE_FIELDS.map((f) => f.group)));
  const setMode = (id: string, mode: IntakeMode) => update((i) => ({ ...i, fields: { ...i.fields, [id]: mode } }));
  const addCustom = (scope: IntakeScope, sponsor: boolean) => update((i) => ({ ...i, custom: [...i.custom, { id: newCustomId(scope, sponsor), label: "", kind: "text", options: [], required: false }] }));
  const setCustom = (id: string, patch: Partial<CustomField>) => update((i) => ({ ...i, custom: i.custom.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  return (
    <>
      <section className="panel">
        <h3>What you ask every family</h3>
        <p className="muted">These are always collected.</p>
        <ul className="list" style={{ paddingLeft: 18 }}>{ALWAYS.map((a) => <li key={a}>{a}</li>)}</ul>
      </section>
      {groups.map((g) => (
        <section className="panel" key={g}>
          <h3>{g}</h3>
          <div className="tw"><table><thead><tr><th>Question</th><th>Who sees it</th><th>On the form</th></tr></thead><tbody>
            {INTAKE_FIELDS.filter((f) => f.group === g).map((f) => (
              <tr key={f.id}><td><b>{f.label}</b>{f.hint && <><br /><small className="muted">{f.hint}</small></>}</td><td>{who(f.sponsor)}</td>
                <td><select aria-label={`${f.label} on the form`} value={intake.fields[f.id] ?? "off"} onChange={(e) => setMode(f.id, e.target.value as IntakeMode)}><option value="off">Off</option><option value="optional">Optional</option><option value="required">Required</option></select></td></tr>
            ))}
          </tbody></table></div>
        </section>
      ))}
      <section className="panel">
        <h3>Your own questions</h3>
        <p className="muted">Add a question this campaign needs. Choose who may see the answer now: it can't be changed later, so private answers stay private. Up to 12.</p>
        <ListEditor items={intake.custom} max={12} itemLabel="question" addLabel="Add a question" blank={{ id: "", label: "", kind: "text", options: [], required: false }} hideAdd
          onChange={(custom) => update((i) => ({ ...i, custom }))}
          render={(q) => <div style={{ display: "grid", gap: 8 }}>
            <div className="two aligned-fields">
              <label className="field"><span className="lbl">Question</span><input value={q.label} maxLength={80} onChange={(e) => setCustom(q.id, { label: e.target.value })} /></label>
              <label className="field"><span className="lbl">Answer type</span><select value={q.kind} onChange={(e) => setCustom(q.id, { kind: e.target.value as CustomField["kind"] })}><option value="text">Short text</option><option value="choice">Pick one</option><option value="yesno">Yes / No</option></select></label>
            </div>
            {q.kind === "choice" && <label className="field"><span className="lbl">Choices (separate with commas)</span><input defaultValue={q.options.join(", ")} onBlur={(e) => setCustom(q.id, { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 12) })} /></label>}
            <label className="check" style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={q.required} onChange={(e) => setCustom(q.id, { required: e.target.checked })} />Required</label>
            <small className="muted">{placeOf(q.id)}</small>
          </div>} />
        <div className="acts" style={{ marginTop: 10 }}>
          <button type="button" className="btn ghost sm" disabled={intake.custom.length >= 12} onClick={() => addCustom("child", true)}>+ Child question sponsors will see</button>
          <button type="button" className="btn ghost sm" disabled={intake.custom.length >= 12} onClick={() => addCustom("child", false)}>+ Child question, organizers only</button>
          <button type="button" className="btn ghost sm" disabled={intake.custom.length >= 12} onClick={() => addCustom("family", false)}>+ Family question, organizers only</button>
        </div>
        <p className="muted" style={{ marginTop: 8 }}>Removing a question hides it from the form. Answers already collected are kept.</p>
      </section>
    </>
  );
}
