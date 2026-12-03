import { describe, expect, it } from "vitest";
import { fitSize, monogramInitial } from "./labelMonogram";

describe("monogram helpers", () => {
  it("uses the first letter of the child's first name", () => {
    expect(monogramInitial("taylor")).toBe("T");
    expect(monogramInitial("  Éloïse")).toBe("É");
    expect(monogramInitial("")).toBe("•");
    expect(monogramInitial("'Ana")).toBe("A");
  });
  it("shrinks long names to fit and never exceeds the maximum", () => {
    expect(fitSize("BELLA", 19, 212, 0.78)).toBe(19);
    expect(fitSize("ALEXANDRIANNA-MARIE", 19, 212, 0.78)).toBeLessThan(19);
    expect(fitSize("", 19, 212, 0.78)).toBe(19);
  });
});
