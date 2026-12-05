import type { CampaignConfig, GoLiveCheck } from "./campaignConfig";
import { readyToGoLive } from "./campaignConfig";
import type { Tab } from "./settingsTabs";

/** The guided setup. Each step shows existing Settings sections, so nothing is built twice and nothing is left out. */
export type WizardStep = { id: string; label: string; title: string; tabs: Tab[] };
export const WIZARD_STEPS: WizardStep[] = [
  { id: "campaign", label: "Your campaign", title: "What are you collecting for?", tabs: ["campaign"] },
  { id: "dates", label: "Dates & gifts back", title: "When and how do gifts come back?", tabs: ["campaign", "gifts"] },
  { id: "look", label: "Look & words", title: "Pick your colors and wording", tabs: ["look"] },
  { id: "art", label: "Your artwork", title: "Add your logo and ornament", tabs: ["design"] },
  { id: "home", label: "The home page", title: "Choose what the home page shows", tabs: ["treepage"] },
  { id: "intake", label: "Family intake", title: "What do you ask families?", tabs: ["intake"] },
  { id: "live", label: "Review & go live", title: "Last look, then go live", tabs: [] },
];
export const LAST_STEP = WIZARD_STEPS.length - 1;

/**
 * Is a step finished? Steps with required data are judged from the data. Steps that are all choices count as done once the
 * organizer has opened them (their defaults are then a decision, not an oversight). Never a made-up percentage.
 */
export function stepDone(i: number, c: CampaignConfig, checks: GoLiveCheck[], seen: number[]): boolean {
  switch (i) {
    case 0: return !!(c.name.trim() && c.organization.trim());
    case 1: return checks.filter((k) => k.required && k.fix.step === 1).every((k) => k.ok);
    case 6: return readyToGoLive(checks);
    default: return seen.includes(i);
  }
}

export function wizardProgress(c: CampaignConfig, checks: GoLiveCheck[], seen: number[]) {
  const done = WIZARD_STEPS.map((_, i) => stepDone(i, c, checks, seen));
  const n = done.filter(Boolean).length;
  return { done, count: n, total: WIZARD_STEPS.length, percent: Math.round((n / WIZARD_STEPS.length) * 100) };
}

/** Missing items, required first, for the "N missing" panel. */
export function missingItems(checks: GoLiveCheck[]) {
  const miss = checks.filter((k) => !k.ok);
  return { required: miss.filter((k) => k.required), recommended: miss.filter((k) => !k.required) };
}
