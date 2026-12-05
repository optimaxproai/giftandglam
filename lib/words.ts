import type { CampaignConfig } from "@/lib/campaignConfig";

/** "Angel" -> "Angels", "Family" -> "Families", "Wish" -> "Wishes". */
export function plural(w: string): string {
  if (/[^aeiou]y$/i.test(w)) return w.slice(0, -1) + "ies";
  if (/(s|x|z|ch|sh)$/i.test(w)) return w + "es";
  return w + "s";
}
export const articleFor = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");

/** The words an organizer chose, in every form the pages and emails need. Plain data, safe for client components. */
export type Words = {
  child: string; children: string; childLc: string; childrenLc: string; aChild: string;
  giver: string; givers: string; giverLc: string; giversLc: string; aGiver: string;
  program: string; programLc: string; org: string; name: string;
};
export function wordsFor(c: Pick<CampaignConfig, "childWord" | "sponsorWord" | "programWord" | "organization" | "name">): Words {
  const child = c.childWord, giver = c.sponsorWord;
  return {
    child, children: plural(child), childLc: child.toLowerCase(), childrenLc: plural(child).toLowerCase(), aChild: `${articleFor(child)} ${child}`,
    giver, givers: plural(giver), giverLc: giver.toLowerCase(), giversLc: plural(giver).toLowerCase(), aGiver: `${articleFor(giver)} ${giver}`,
    program: c.programWord, programLc: c.programWord.toLowerCase(), org: c.organization, name: c.name,
  };
}

export const DEFAULT_WORDS: Words = wordsFor({ childWord: "Angel", sponsorWord: "Sponsor", programWord: "Virtual Angel Tree", organization: "", name: "" });
/** Status word for a taken child. "Sponsored" is kept for the default giver word so existing pages read exactly as before. */
export const takenLabel = (w: Words) => (w.giver === "Sponsor" ? "Sponsored" : "Chosen");
