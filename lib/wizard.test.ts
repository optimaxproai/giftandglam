import { describe, expect, it } from "vitest";
import { DEFAULT_CAMPAIGN, DEFAULT_PLATFORM, goLiveChecks, readyToGoLive } from "./campaignConfig";
import { WIZARD_STEPS, missingItems, stepDone, wizardProgress } from "./wizard";

const checks = (c = DEFAULT_CAMPAIGN) => goLiveChecks(c, DEFAULT_PLATFORM, { organizers: 1, approvedChildren: 0 });

describe("setup wizard", () => {
  it("has seven steps and every Settings area it promises", () => {
    expect(WIZARD_STEPS).toHaveLength(7);
    expect(WIZARD_STEPS.flatMap((s) => s.tabs).sort()).toEqual(["campaign", "campaign", "design", "gifts", "intake", "look", "treepage"]);
  });
  it("judges data steps from real data and choice steps by whether they were opened", () => {
    const c = { ...DEFAULT_CAMPAIGN, name: "" };
    expect(stepDone(0, c, checks(c), [])).toBe(false);
    expect(stepDone(0, DEFAULT_CAMPAIGN, checks(), [])).toBe(true);
    expect(stepDone(2, DEFAULT_CAMPAIGN, checks(), [])).toBe(false);
    expect(stepDone(2, DEFAULT_CAMPAIGN, checks(), [2])).toBe(true);
    const noHours = { ...DEFAULT_CAMPAIGN, gifts: { ...DEFAULT_CAMPAIGN.gifts, dropOffHours: "" } };
    expect(stepDone(1, noHours, checks(noHours), [1])).toBe(false);
  });
  it("the last step is done only when every required item is", () => {
    expect(stepDone(6, DEFAULT_CAMPAIGN, checks(), [])).toBe(false); // responsibility not confirmed
    const ok = { ...DEFAULT_CAMPAIGN, termsAcceptedAt: "now" };
    expect(readyToGoLive(checks(ok))).toBe(true);
    expect(stepDone(6, ok, checks(ok), [])).toBe(true);
  });
  it("progress counts steps and splits missing items into required and recommended", () => {
    const p = wizardProgress(DEFAULT_CAMPAIGN, checks(), [2, 3, 4, 5]);
    expect(p.total).toBe(7);
    expect(p.count).toBe(6); // campaign, dates, and the four opened choice steps; not the last
    expect(p.percent).toBe(86);
    const m = missingItems(checks());
    expect(m.required.map((k) => k.label)).toEqual(["Responsibility confirmed (privacy policy and terms)"]);
    expect(m.recommended.length).toBeGreaterThan(0);
    expect(m.recommended.every((k) => !k.required)).toBe(true);
  });
});
