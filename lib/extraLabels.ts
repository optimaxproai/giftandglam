import { activeFields, type IntakeConfig } from "./intake";
import type { PublicChild } from "./types";

/**
 * Labels of the sponsor-visible extra intake fields that are switched on, set whenever settings sync
 * (same pattern as the drive details). Emails, PDFs and sponsor pages read it so they never need the settings passed in.
 */
let labels: Record<string, string> = {};
export function setExtraLabels(intake: IntakeConfig) {
  labels = Object.fromEntries(activeFields(intake, "child").filter((f) => f.sponsor && f.id !== "favColor").map((f) => [f.id, f.label]));
}
/** Extra sizes and notes a sponsor may see for this child, as [label, value] pairs. */
export function sponsorFacts(c: Pick<PublicChild, "extras">): [string, string][] {
  return Object.entries(c.extras ?? {}).filter(([k, v]) => v && labels[k]).map(([k, v]) => [labels[k], v]);
}
