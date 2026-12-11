import type { ChildRow } from "./types";
import { readGiftCards } from "./giftCards";

export type GiftKind = "need" | "want" | "gift_card";
export type GiftSource = "sponsor" | "organizer" | "donation";
export type GiftItem = { id: string; child_id: string; item_key: string; kind: GiftKind; label: string; amount: number | null; position: number; active: boolean; purchase_source: GiftSource | null; received: boolean; donation_assigned: boolean };
export const GIFT_KIND: Record<GiftKind, string> = { need: "Need", want: "Want", gift_card: "Gift card" };
export const giftLabel = (g: Pick<GiftItem, "label" | "amount">) => g.amount == null ? g.label : `${g.label} — $${g.amount}`;
export const giftCounts = (items: GiftItem[]) => { const active = items.filter(g => g.active); return { total: active.length, purchased: active.filter(g => g.purchase_source !== null).length, received: active.filter(g => g.received).length, covered: active.filter(g => g.donation_assigned).length }; };

/** Stable within a child; repeated identical list entries are separate requests. Reordering preserves progress. */
export function requestItems(c: ChildRow): Omit<GiftItem, "id" | "purchase_source" | "received" | "donation_assigned">[] {
  const base: { kind: GiftKind; label: string; amount: number | null }[] = [...c.needs.map(label => ({kind: "need" as const, label, amount: null})), ...c.wants.map(label => ({kind: "want" as const, label, amount: null})), ...readGiftCards(c).map(g => ({kind: "gift_card" as const, label: g.store, amount: g.amount}))];
  const occurrences = new Map<string, number>();
  return base.map((item, position) => {
    const label = item.label.trim(); const key = JSON.stringify([item.kind, label, item.amount]); const n = (occurrences.get(key) ?? 0) + 1; occurrences.set(key, n);
    return { ...item, label, child_id: c.id, item_key: JSON.stringify([item.kind, label, item.amount, n]), position, active: true };
  }).filter(g => !!g.label);
}

export type AdminGiftEdit = { itemId: string; action: "purchase"; source: GiftSource | null } | { itemId: string; action: "received" | "donation"; value: boolean };

export function maySponsorEdit(item: GiftItem, child: ChildRow, sponsorId: string) {
  return item.active && item.child_id === child.id && child.sponsor_id === sponsorId && ["claimed", "purchased"].includes(child.status) && !item.received && !item.donation_assigned && (!item.purchase_source || item.purchase_source === "sponsor");
}

/* ---- Child editor: which saved gift each editor row stands for (Purchased checkbox) ---- */
export type RowGift = Pick<GiftItem, "id" | "kind" | "label" | "amount" | "purchase_source" | "received" | "donation_assigned">;
export type RowLists = { needs: string[]; wants: string[]; cards: { store: string; amount: number }[] };
export type RowGifts = { needs: (RowGift | null)[]; wants: (RowGift | null)[]; cards: (RowGift | null)[] };
const toRow = (g: GiftItem): RowGift => ({ id: g.id, kind: g.kind, label: g.label, amount: g.amount, purchase_source: g.purchase_source, received: g.received, donation_assigned: g.donation_assigned });

/**
 * Pairs each SAVED editor row with its gift record by kind, label, amount and repeat number (the nth identical row is the nth identical
 * active record by position). Deliberately NOT by item_key text: the database writes keys with Postgres spacing, the app without.
 * Blank rows, and rows that are not saved yet, have no gift (null): there is nothing to tick until the child is saved.
 */
export function rowGifts(lists: RowLists, items: GiftItem[]): RowGifts {
  const groups = new Map<string, GiftItem[]>();
  for (const g of [...items].filter((x) => x.active).sort((a, b) => a.position - b.position)) {
    const k = JSON.stringify([g.kind, g.label.trim(), g.amount ?? null]);
    groups.set(k, [...(groups.get(k) ?? []), g]);
  }
  const seen = new Map<string, number>();
  const find = (kind: GiftKind, raw: string, amount: number | null): RowGift | null => {
    const label = raw.trim(), k = JSON.stringify([kind, label, amount]), n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    if (!label) return null;
    const g = groups.get(k)?.[n];
    return g ? toRow(g) : null;
  };
  return { needs: lists.needs.map((l) => find("need", l, null)), wants: lists.wants.map((l) => find("want", l, null)), cards: lists.cards.map((c) => find("gift_card", c.store, c.amount)) };
}

/** Editing a gift's name makes a new request record. These edits copy the organizer's tracking over so the tick is not lost. */
export function carryOverEdits(old: Pick<GiftItem, "purchase_source" | "received" | "donation_assigned">, fresh: GiftItem): AdminGiftEdit[] {
  const out: AdminGiftEdit[] = [];
  if (old.purchase_source && !fresh.purchase_source) out.push({ itemId: fresh.id, action: "purchase", source: old.purchase_source });
  if (old.received && !fresh.received) out.push({ itemId: fresh.id, action: "received", value: true });
  if (old.donation_assigned && !fresh.donation_assigned) out.push({ itemId: fresh.id, action: "donation", value: true });
  return out;
}

export type GiftRename = { fromItemId: string; kind: GiftKind; label: string; amount: number | null };

/** After a child is saved: for each renamed gift whose old record was dropped, copy its tracking to the new record. Never touches another child's gifts. */
export async function carryOverRenames(store: { listGiftItems(ids?: string[]): Promise<GiftItem[]>; setAdminGift(e: AdminGiftEdit): Promise<boolean> }, childId: string, renames: GiftRename[]): Promise<number> {
  if (!renames.length) return 0;
  const items = await store.listGiftItems([childId]);
  const used = new Set<string>();
  let carried = 0;
  for (const r of renames) {
    const old = items.find((g) => g.id === r.fromItemId && g.child_id === childId && !g.active);
    if (!old) continue;
    const label = r.label.trim();
    const fresh = items.find((g) => g.active && !used.has(g.id) && g.kind === r.kind && g.label === label && g.amount === r.amount && !g.purchase_source && !g.received && !g.donation_assigned);
    if (!fresh) continue;
    used.add(fresh.id);
    for (const edit of carryOverEdits(old, fresh)) if (await store.setAdminGift(edit)) carried++;
  }
  return carried;
}
