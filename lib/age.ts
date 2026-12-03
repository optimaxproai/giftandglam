/**
 * Ages under one year. A child's age is still stored as whole YEARS in `age` (0 for a baby), so the age limit,
 * filters and duplicate checks keep working; `age_months` (1-11) is stored only when age is 0.
 * Organizers type "6 months" (or "6 mo", "6m"); "0.5" is accepted and read as 6 months.
 */
export type AgeParts = { age: number | null; months: number | null };
export type AgeParse = ({ ok: true } & AgeParts) | { ok: false; error: string };

export const AGE_HINT = "e.g. 7, or 6 months";
const BAD = "Enter the age as whole years (7) or months for a baby (6 months). Leave blank if not stated.";

export function parseAgeInput(input: string): AgeParse {
  const t = (input || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!t) return { ok: true, age: null, months: null };
  const fromMonths = (m: number): AgeParse => {
    if (!Number.isInteger(m) || m < 0 || m > 1440) return { ok: false, error: BAD };
    return m < 12 ? { ok: true, age: 0, months: m === 0 ? null : m } : { ok: true, age: Math.floor(m / 12), months: null };
  };
  let m = t.match(/^(\d{1,3})\s*(?:y|yr|yrs|year|years)?(?:\s*old)?$/);
  if (m) { const y = Number(m[1]); return y > 120 ? { ok: false, error: BAD } : { ok: true, age: y, months: null }; }
  m = t.match(/^(\d{1,4})\s*(?:m|mo|mos|month|months)(?:\s*old)?$/);
  if (m) return fromMonths(Number(m[1]));
  m = t.match(/^(\d?)\.(\d{1,2})$/); // ".5" or "0.5": a fraction of a year, kept as whole months
  if (m && Number(m[1] || 0) === 0) return fromMonths(Math.round(Number(`0.${m[2]}`) * 12));
  return { ok: false, error: BAD };
}

/** "6 months old", "1 month old", "1 year old", "7 years old". Age 0 with no months is "under 1 year old". */
export function ageText(age: number | null | undefined, months?: number | null): string {
  if (age == null) return "";
  if (age === 0) return months ? `${months} month${months === 1 ? "" : "s"} old` : "under 1 year old";
  return `${age} year${age === 1 ? "" : "s"} old`;
}
/** Compact form for lists and labels: "6 mo", "7". */
export function ageShort(age: number | null | undefined, months?: number | null): string {
  if (age == null) return "";
  return age === 0 ? (months ? `${months} mo` : "<1") : String(age);
}
/** What to show in an age input when editing: "6 months" or "7". */
export function ageInputValue(age: number | null | undefined, months?: number | null): string {
  if (age == null) return "";
  return age === 0 && months ? `${months} month${months === 1 ? "" : "s"}` : String(age);
}
