import { describe, expect, it } from "vitest";
import { ageInputValue, ageShort, ageText, parseAgeInput } from "./age";

describe("ages under one year", () => {
  it("reads years and months", () => {
    expect(parseAgeInput("")).toEqual({ ok: true, age: null, months: null });
    expect(parseAgeInput("7")).toEqual({ ok: true, age: 7, months: null });
    expect(parseAgeInput("7 years old")).toEqual({ ok: true, age: 7, months: null });
    expect(parseAgeInput("6 months")).toEqual({ ok: true, age: 0, months: 6 });
    expect(parseAgeInput("6 Months Old")).toEqual({ ok: true, age: 0, months: 6 });
    expect(parseAgeInput("1 mo")).toEqual({ ok: true, age: 0, months: 1 });
    expect(parseAgeInput("11m")).toEqual({ ok: true, age: 0, months: 11 });
    expect(parseAgeInput("0")).toEqual({ ok: true, age: 0, months: null });
  });
  it("converts 12+ months to years and accepts 0.5", () => {
    expect(parseAgeInput("12 months")).toEqual({ ok: true, age: 1, months: null });
    expect(parseAgeInput("18 months")).toEqual({ ok: true, age: 1, months: null });
    expect(parseAgeInput("0.5")).toEqual({ ok: true, age: 0, months: 6 });
    expect(parseAgeInput(".25")).toEqual({ ok: true, age: 0, months: 3 });
  });
  it("rejects nonsense", () => {
    for (const bad of ["abc", "-1", "7.5", "1.5", "200", "6 weeks", "3 months 2 days"]) expect(parseAgeInput(bad).ok).toBe(false);
  });
  it("words it for people", () => {
    expect(ageText(0, 6)).toBe("6 months old");
    expect(ageText(0, 1)).toBe("1 month old");
    expect(ageText(0, null)).toBe("under 1 year old");
    expect(ageText(1)).toBe("1 year old");
    expect(ageText(7)).toBe("7 years old");
    expect(ageText(null)).toBe("");
    expect(ageShort(0, 6)).toBe("6 mo");
    expect(ageShort(7)).toBe("7");
    expect(ageInputValue(0, 6)).toBe("6 months");
    expect(ageInputValue(7)).toBe("7");
    expect(parseAgeInput(ageInputValue(0, 1))).toEqual({ ok: true, age: 0, months: 1 });
  });
});
