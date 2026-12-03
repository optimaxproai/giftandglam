export type Dir = "asc" | "desc";
export type SortKey = string | number | boolean | null | undefined;

const empty = (v: SortKey) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");

/** Compare two values. Empty values always sort last, whichever way the column is sorted. */
export function compareKeys(a: SortKey, b: SortKey, dir: Dir = "asc"): number {
  const ea = empty(a), eb = empty(b);
  if (ea || eb) return ea && eb ? 0 : ea ? 1 : -1;
  let r: number;
  if (typeof a === "number" && typeof b === "number") r = a - b;
  else if (typeof a === "boolean" && typeof b === "boolean") r = Number(a) - Number(b);
  else r = String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  return dir === "desc" ? -r : r;
}

/** Stable sort that returns a new array. A missing key leaves the order untouched. */
export function sortRows<T>(rows: readonly T[], key: ((row: T) => SortKey) | undefined, dir: Dir = "asc"): T[] {
  if (!key) return [...rows];
  return rows.map((row, i) => ({ row, i, k: key(row) }))
    .sort((x, y) => compareKeys(x.k, y.k, dir) || x.i - y.i)
    .map((x) => x.row);
}

export type SortState = { by: string; dir: Dir } | null;

/** Clicking the active column flips its direction; a new column starts ascending. */
export function nextSort(current: SortState, by: string): SortState {
  return current?.by === by ? { by, dir: current.dir === "asc" ? "desc" : "asc" } : { by, dir: "asc" };
}

export function parseSort(by: unknown, dir: unknown, allowed: readonly string[]): SortState {
  return typeof by === "string" && allowed.includes(by) ? { by, dir: dir === "desc" ? "desc" : "asc" } : null;
}
