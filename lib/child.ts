import type { ChildRow, PublicChild } from "./types";
import { readGiftCards } from "./giftCards";
import { sponsorExtras } from "./intake";

/** Children on the public tree: published (`approved`) AND decided "approved" AND holding an angel code. */
export const onTree = (c: ChildRow) => c.approved && c.decision === "approved" && !!c.angel_code;

/**
 * The ONLY place a ChildRow becomes something a sponsor can see.
 * The angel code stands in for every name. No photo, no parent or contact details, no hardship story,
 * no organizer notes, no sponsor identity. Siblings appear only as codes.
 */
export function toPublic(c: ChildRow, all: ChildRow[]): PublicChild {
  const code = c.angel_code || "";
  const gifts = readGiftCards(c);
  const siblings = all
    .filter((s) => s.family_id === c.family_id && s.id !== c.id && onTree(s))
    .map((s) => ({ id: s.id, firstName: s.angel_code || "", age: s.age, ageMonths: s.age_months ?? null, available: s.status === "available" }));
  return {
    id: c.id,
    no: c.no,
    code,
    firstName: code, // components that print firstName show the code: names never reach the public
    age: c.age,
    ageMonths: c.age_months ?? null,
    gender: c.gender,
    tops: c.tops,
    coat_size: c.coat_size ?? null,
    bottoms: c.bottoms,
    shoes: c.shoes,
    wants: c.wants,
    needs: c.needs,
    faves: c.faves,
    favColor: c.fav_color,
    extras: sponsorExtras(c.extra),
    gift: gifts[0] ?? null,
    gifts,
    available: c.status === "available",
    status: c.status,
    hasPhoto: false, // photos stay with organizers
    siblings,
  };
}

export function publicTree(all: ChildRow[]): PublicChild[] {
  return all.filter(onTree).map((c) => toPublic(c, all));
}

export function pad(no: number): string {
  return String(no).padStart(2, "0");
}

export function lines(t: string): string[] {
  return t
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function money(n: number): string {
  return "$" + n.toLocaleString();
}

/**
 * The child's FIRST NAME, for the sponsor who adopted that child only (their private My Angels page,
 * their adoption email and their gift-list PDF). Never use this on the public tree or in toPublic.
 */
export function sponsorChildName(c: Pick<ChildRow, "first_name">): string {
  return (c.first_name || "").trim().split(/\s+/)[0] || "";
}
