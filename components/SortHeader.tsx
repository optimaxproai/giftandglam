"use client";
import Link from "next/link";
import { useState } from "react";
import { nextSort, sortRows, type Dir, type SortKey, type SortState } from "@/lib/sorting";

function ariaSort(dir?: Dir): "ascending" | "descending" | "none" {
  return dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none";
}
const arrow = (dir?: Dir) => <span className="sort-arrow" aria-hidden="true">{dir === "asc" ? "▲" : dir === "desc" ? "▼" : "↕"}</span>;

/** Client-side sorting: columns maps a column id to the value to sort by. */
export function useSort<T>(rows: readonly T[], columns: Record<string, (row: T) => SortKey>, initial: SortState = null) {
  const [sort, setSort] = useState<SortState>(initial);
  const sorted = sort ? sortRows(rows, columns[sort.by], sort.dir) : [...rows];
  // A plain function (not a component) so the header buttons keep keyboard focus across re-renders.
  const th = (id: string, children: React.ReactNode, title?: string) => {
    const dir = sort?.by === id ? sort.dir : undefined;
    return (
      <th key={id} scope="col" aria-sort={ariaSort(dir)} title={title}>
        <button type="button" className={`th-sort${dir ? " on" : ""}`} onClick={() => setSort((s) => nextSort(s, id))}>{children}{arrow(dir)}</button>
      </th>
    );
  };
  return { sorted, th };
}

/** Server-rendered header: a link that sets ?sort=&dir= and keeps the other query params. */
export function SortLinkTh({ id, base, params, current, children, title }: { id: string; base: string; params: Record<string, string>; current: SortState; children: React.ReactNode; title?: string }) {
  const dir = current?.by === id ? current.dir : undefined;
  const next = nextSort(current, id)!;
  const q = new URLSearchParams({ ...params, sort: next.by, dir: next.dir });
  return (
    <th scope="col" aria-sort={ariaSort(dir)} title={title}>
      <Link className={`th-sort${dir ? " on" : ""}`} href={`${base}?${q}`}>{children}{arrow(dir)}</Link>
    </th>
  );
}
