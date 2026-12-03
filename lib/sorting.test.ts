import { describe, expect, it } from "vitest";
import { compareKeys, nextSort, parseSort, sortRows } from "./sorting";

describe("sorting", () => {
  it("sorts numbers numerically and text naturally, ignoring case", () => {
    expect(sortRows([10, 9, 100], (n) => n)).toEqual([9, 10, 100]);
    expect(sortRows(["b2", "B10", "a1"], (s) => s)).toEqual(["a1", "b2", "B10"]);
    expect(sortRows([1, 3, 2], (n) => n, "desc")).toEqual([3, 2, 1]);
  });
  it("keeps empty values last in both directions", () => {
    const rows = [{ v: null }, { v: "b" }, { v: "" }, { v: "a" }] as { v: string | null }[];
    expect(sortRows(rows, (r) => r.v).map((r) => r.v)).toEqual(["a", "b", null, ""]);
    expect(sortRows(rows, (r) => r.v, "desc").map((r) => r.v)).toEqual(["b", "a", null, ""]);
  });
  it("is stable for ties", () => {
    const rows = [{ k: 1, n: "x" }, { k: 1, n: "y" }, { k: 0, n: "z" }];
    expect(sortRows(rows, (r) => r.k).map((r) => r.n)).toEqual(["z", "x", "y"]);
  });
  it("toggles direction on the same column", () => {
    expect(nextSort(null, "a")).toEqual({ by: "a", dir: "asc" });
    expect(nextSort({ by: "a", dir: "asc" }, "a")).toEqual({ by: "a", dir: "desc" });
    expect(nextSort({ by: "a", dir: "desc" }, "b")).toEqual({ by: "b", dir: "asc" });
  });
  it("parses only known columns", () => {
    expect(parseSort("x", "desc", ["a"])).toBeNull();
    expect(parseSort("a", "bogus", ["a"])).toEqual({ by: "a", dir: "asc" });
    expect(compareKeys(undefined, undefined)).toBe(0);
  });
});
