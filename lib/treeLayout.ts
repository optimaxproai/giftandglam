import type { PublicChild } from "./types";

export type TreeGender = "boy" | "girl" | "other";
export type TreeFilters = { query: string; age: string; gender: string; availableOnly: boolean };

export function treeGender(gender: string | null): TreeGender {
  const normalized = gender?.trim().toLowerCase();
  if (normalized === "boy" || normalized === "male") return "boy";
  if (normalized === "girl" || normalized === "female") return "girl";
  return "other";
}

export function treeColor(child: Pick<PublicChild, "available" | "gender">, selected = false) {
  return selected || !child.available ? "gold" : treeGender(child.gender);
}

export function treeMatches(child: PublicChild, filters: TreeFilters): boolean {
  if (filters.availableOnly && !child.available) return false;
  if (filters.gender && treeGender(child.gender) !== filters.gender) return false;
  if (filters.age) {
    if (child.age === null) return false;
    const [low, high] = filters.age.split("-");
    if (child.age < Number(low) || (high && child.age > Number(high))) return false;
  }
  const query = filters.query.trim().toLowerCase();
  return !query || [child.code, ...child.wants, ...child.needs, ...child.faves].join(" ").toLowerCase().includes(query);
}

/** A repeatable pseudo-random number in [0, 1) for a position and a purpose, so the "scatter" never changes between visits. */
function unit(index: number, salt: number) {
  let h = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Deterministic positions for the full campaign; applying filters never moves the remaining ornaments.
 * The ornaments sit on a triangular grid that fits the tree, then each is nudged a little in a repeatable way so the
 * tree looks hand-hung instead of laid out in rows. Nudges are small enough that neighbors never overlap, and ornaments
 * on the tree's edges only move inward so none hang off the branches.
 */
export function layoutAngelTree(count: number) {
  const rows = Math.max(1, Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2));
  const deficit = rows * (rows + 1) / 2 - count;
  const minWidth = Math.max(300, Math.ceil((rows - 1) * 64 / 0.8 + 68));
  const minHeight = Math.max(470, Math.ceil((rows - 1) * 76 / 0.62 + 24));
  const points: { x: number; y: number }[] = [];
  for (let row = 0; row < rows && points.length < count; row++) {
    const slots = row + 1 - (row > 0 && row <= deficit ? 1 : 0);
    const y = rows === 1 ? 47 : rows <= 3 ? 29 + (row / (rows - 1)) * 45 : 19 + (row / (rows - 1)) * 62;
    const pitch = rows <= 3 ? 21 : 80 / (rows - 1);
    for (let col = 0; col < slots && points.length < count; col++) {
      const i = points.length;
      let dx = (unit(i, 1) * 2 - 1) * pitch * 0.17;
      let dy = (unit(i, 2) * 2 - 1) * (rows <= 3 ? 5 : 62 / (rows - 1)) * 0.17;
      if (slots > 1 && col === 0) dx = Math.abs(dx);
      if (slots > 1 && col === slots - 1) dx = -Math.abs(dx);
      if (row === 0) dy = Math.abs(dy);
      if (row === rows - 1) dy = -Math.abs(dy);
      if (count <= 1) { dx = 0; dy = 0; }
      points.push({ x: +(50 + (col - (slots - 1) / 2) * pitch + dx).toFixed(2), y: +(y + dy).toFixed(2) });
    }
  }
  return { points, rows, minWidth, minHeight };
}
