import { z } from "zod";

/**
 * The intake form. Name, age, gender, shirt/coat/pants/shoe sizes, wants, needs and interests are always
 * collected. Everything below is a choice the organizer makes per campaign (off / optional / required).
 *
 * Privacy is decided here, in code, never by a setting an organizer could get wrong:
 *   sponsor: true  -> may be shown to a sponsor next to the child's code (sizes, colors, "please don't buy").
 *   sponsor: false -> organizer-only (allergies, grade, home address, language ...).
 * A custom field's visibility is fixed by its id prefix when it is created: cs_ = child, shown to sponsors,
 * cp_ = child, organizer-only, cf_ = family, organizer-only.
 */
export type IntakeMode = "off" | "optional" | "required";
export type IntakeScope = "child" | "family";
export type IntakeKind = "text" | "area" | "choice";
export type IntakeField = { id: string; label: string; scope: IntakeScope; sponsor: boolean; kind: IntakeKind; group: string; hint?: string; options?: string[]; builtIn: boolean };

export const INTAKE_FIELDS: IntakeField[] = [
  { id: "favColor", label: "Favorite color", scope: "child", sponsor: true, kind: "text", group: "Preferences", hint: "For example: purple", builtIn: true },
  { id: "socks", label: "Sock size", scope: "child", sponsor: true, kind: "text", group: "More sizes", hint: "For example: Kids M (9-2)", builtIn: true },
  { id: "underwear", label: "Underwear size", scope: "child", sponsor: true, kind: "text", group: "More sizes", hint: "For example: Youth 10", builtIn: true },
  { id: "pajamas", label: "Pajama size", scope: "child", sponsor: true, kind: "text", group: "More sizes", hint: "For example: Youth M", builtIn: true },
  { id: "hatGlove", label: "Hat & glove size", scope: "child", sponsor: true, kind: "text", group: "More sizes", hint: "For example: Child / one size", builtIn: true },
  { id: "avoid", label: "Please don't buy", scope: "child", sponsor: true, kind: "area", group: "Preferences", hint: "Allergies to materials, things they already have, anything the family would rather avoid", builtIn: true },
  { id: "allergies", label: "Allergies or sensitivities", scope: "child", sponsor: false, kind: "area", group: "Care (organizer only)", hint: "Food, skin or scent sensitivities", builtIn: true },
  { id: "grade", label: "Grade", scope: "child", sponsor: false, kind: "text", group: "Care (organizer only)", hint: "For example: 3rd", builtIn: true },
  { id: "special", label: "Special needs or accessibility", scope: "child", sponsor: false, kind: "area", group: "Care (organizer only)", hint: "Anything that helps us choose or hand over gifts well", builtIn: true },
  { id: "address", label: "Home address", scope: "family", sponsor: false, kind: "text", group: "Family contact", hint: "Only if you deliver or need to find the family", builtIn: true },
  { id: "language", label: "Preferred language", scope: "family", sponsor: false, kind: "text", group: "Family contact", builtIn: true },
  { id: "contactPref", label: "Best way to reach them", scope: "family", sponsor: false, kind: "choice", group: "Family contact", options: ["Call", "Text", "Email"], builtIn: true },
  { id: "householdSize", label: "People in the household", scope: "family", sponsor: false, kind: "text", group: "Family contact", builtIn: true },
  { id: "pickup", label: "Can the family pick up gifts?", scope: "family", sponsor: false, kind: "choice", group: "Family contact", options: ["Yes", "No", "Needs delivery"], builtIn: true },
];
export const INTAKE_IDS = INTAKE_FIELDS.map((f) => f.id);

export const DEFAULT_INTAKE_MODES: Record<string, IntakeMode> = {
  favColor: "optional", socks: "optional", underwear: "optional", pajamas: "optional", hatGlove: "optional", avoid: "optional",
  allergies: "optional", grade: "off", special: "off", address: "off", language: "optional", contactPref: "optional", householdSize: "off", pickup: "off",
};

const MODE = z.enum(["off", "optional", "required"]);
export const CustomFieldSchema = z.object({
  id: z.string().regex(/^c[spf]_[a-z0-9]{4,10}$/),
  label: z.string().trim().min(1).max(80),
  kind: z.enum(["text", "choice", "yesno"]),
  options: z.array(z.string().trim().min(1).max(60)).max(12),
  required: z.boolean(),
});
export const IntakeConfigSchema = z.object({
  fields: z.record(z.string().max(40), MODE),
  custom: z.array(CustomFieldSchema).max(12),
});
export type IntakeConfig = z.infer<typeof IntakeConfigSchema>;
export type CustomField = z.infer<typeof CustomFieldSchema>;
export const DEFAULT_INTAKE: IntakeConfig = { fields: { ...DEFAULT_INTAKE_MODES }, custom: [] };

export const customScope = (id: string): IntakeScope => (id.startsWith("cf_") ? "family" : "child");
export const customSponsor = (id: string) => id.startsWith("cs_");
export const newCustomId = (scope: IntakeScope, sponsor: boolean) =>
  `${scope === "family" ? "cf" : sponsor ? "cs" : "cp"}_${Math.random().toString(36).slice(2, 8).padEnd(6, "x")}`;

export function resolveIntake(saved: unknown): IntakeConfig {
  const s = saved && typeof saved === "object" ? (saved as Partial<IntakeConfig>) : {};
  const merged = { fields: { ...DEFAULT_INTAKE.fields, ...(s.fields && typeof s.fields === "object" ? s.fields : {}) }, custom: Array.isArray(s.custom) ? s.custom : [] };
  const ok = IntakeConfigSchema.safeParse(merged);
  return ok.success ? ok.data : DEFAULT_INTAKE;
}

/** A field as the forms see it: built-in or custom, with its mode for this campaign. Off fields are left out. */
export type ActiveField = IntakeField & { required: boolean };
export function activeFields(intake: IntakeConfig, scope: IntakeScope): ActiveField[] {
  const built = INTAKE_FIELDS.filter((f) => f.scope === scope && (intake.fields[f.id] ?? "off") !== "off").map((f) => ({ ...f, required: intake.fields[f.id] === "required" }));
  const custom = intake.custom.filter((c) => customScope(c.id) === scope).map((c): ActiveField => ({
    id: c.id, label: c.label, scope, sponsor: customSponsor(c.id), group: scope === "family" ? "Family contact" : customSponsor(c.id) ? "More about the child" : "Care (organizer only)", builtIn: false, required: c.required,
    kind: c.kind === "text" ? "text" : "choice", options: c.kind === "yesno" ? ["Yes", "No"] : c.options,
  }));
  return [...built, ...custom];
}

/** Keep only values for active fields, trimmed and capped; a choice must be one of its options. Anything else is dropped. */
export function cleanExtra(input: Record<string, unknown> | null | undefined, intake: IntakeConfig, scope: IntakeScope): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of activeFields(intake, scope)) {
    if (f.id === "favColor") continue; // lives in its own column
    const raw = input?.[f.id];
    const v = typeof raw === "string" ? raw.trim().slice(0, 300) : "";
    if (!v) continue;
    if (f.kind === "choice" && f.options && !f.options.includes(v)) continue;
    out[f.id] = v;
  }
  return out;
}

/** The first required field that has no value, or null. `favColor` is read from its own column by the caller. */
export function missingRequired(values: Record<string, string | null | undefined>, intake: IntakeConfig, scope: IntakeScope): string | null {
  for (const f of activeFields(intake, scope)) if (f.required && !(values[f.id] || "").trim()) return f.label;
  return null;
}

/** The only extras a sponsor may ever see: built-in sponsor fields and cs_ custom fields. Everything else stays with organizers. */
const SPONSOR_BUILTIN = new Set(INTAKE_FIELDS.filter((f) => f.sponsor && f.scope === "child" && f.id !== "favColor").map((f) => f.id));
export function sponsorExtras(extra: Record<string, string> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(extra ?? {})) if (typeof v === "string" && v && (SPONSOR_BUILTIN.has(k) || k.startsWith("cs_"))) out[k] = v;
  return out;
}

/** Label/value pairs for sponsor-facing screens, only for fields that are still switched on. */
export function extraFacts(extras: Record<string, string> | undefined, intake: IntakeConfig): { id: string; label: string; value: string }[] {
  const on = new Map(activeFields(intake, "child").filter((f) => f.sponsor).map((f) => [f.id, f.label]));
  return Object.entries(extras ?? {}).filter(([k, v]) => v && on.has(k)).map(([k, v]) => ({ id: k, label: on.get(k)!, value: v }));
}

/** Apply an edit to saved answers: active fields take the new value (blank clears it); answers for fields that are switched off are kept, never lost. */
export function mergeExtra(current: Record<string, string> | null | undefined, input: Record<string, unknown>, intake: IntakeConfig, scope: IntakeScope): Record<string, string> {
  const out = { ...(current ?? {}) };
  const cleaned = cleanExtra(input, intake, scope);
  for (const f of activeFields(intake, scope)) {
    if (f.id === "favColor") continue;
    if (f.id in input) { if (cleaned[f.id]) out[f.id] = cleaned[f.id]; else delete out[f.id]; }
  }
  return out;
}
