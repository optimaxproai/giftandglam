import { describe, expect, it } from "vitest";
import { createCampaign } from "./campaign/service";
import { createMemoryStore } from "./campaign/store";
import { carryOverRenames, requestItems, rowGifts } from "./giftItems";

async function fixture() {
  const store = createMemoryStore(), c = createCampaign(store);
  const r = await c.enterHousehold({ parentName: "Parent", phone: "555-0100", email: "p@example.invalid", story: "", kids: [{ fullName: "Kid One", age: 8, gender: "Girl", needs: ["Coat"], wants: ["Art kit", "Art kit", "skincare"], faves: [], giftCards: [{ store: "Target", amount: 25 }] }, { fullName: "Kid Two", age: 6, gender: "Boy", needs: [], wants: ["Book"], faves: [] }] });
  return { store, a: r.children[0].id, b: r.children[1].id };
}

describe("child editor gift rows", () => {
  it("pairs each saved row with its record, repeats separately, blanks and unsaved rows get none", async () => {
    const { store, a } = await fixture();
    const items = await store.listGiftItems([a]);
    const rows = rowGifts({ needs: ["Coat"], wants: ["Art kit", "", "Art kit", "skincare", "brand new"], cards: [{ store: "Target", amount: 25 }, { store: "Target", amount: 50 }] }, items);
    expect(rows.needs[0]?.label).toBe("Coat");
    expect(rows.wants.map((g) => g?.label ?? null)).toEqual(["Art kit", null, "Art kit", "skincare", null]);
    expect(rows.wants[0]!.id).not.toBe(rows.wants[2]!.id);
    expect(rows.cards.map((g) => g?.amount ?? null)).toEqual([25, null]);
  });
  it("uses exactly the keys requestItems makes", async () => {
    const { store, a } = await fixture();
    const child = (await store.list()).find((c) => c.id === a)!;
    const items = await store.listGiftItems([a]);
    const rows = rowGifts({ needs: child.needs, wants: child.wants, cards: [{ store: "Target", amount: 25 }] }, items);
    const found = [...rows.needs, ...rows.wants, ...rows.cards].filter(Boolean).length;
    expect(found).toBe(requestItems(child).length);
  });
  it("matches records whose item_key uses the database's spacing", async () => {
    const { store, a } = await fixture();
    // Production keys come from Postgres jsonb text: spaces after commas. They must still match.
    const items = (await store.listGiftItems([a])).map((g) => ({ ...g, item_key: JSON.stringify(JSON.parse(g.item_key)).replace(/,/g, ", ") }));
    const child = (await store.list()).find((c) => c.id === a)!;
    const rows = rowGifts({ needs: child.needs, wants: child.wants, cards: [{ store: "Target", amount: 25 }] }, items);
    expect([...rows.needs, ...rows.wants, ...rows.cards].every(Boolean)).toBe(true);
    expect(rows.wants[0]!.id).not.toBe(rows.wants[1]!.id);
  });
  it("renaming a gift keeps its purchased, received and donation tracking, and never touches another child", async () => {
    const { store, a, b } = await fixture();
    const [skin] = (await store.listGiftItems([a])).filter((g) => g.label === "skincare");
    await store.setAdminGift({ itemId: skin.id, action: "purchase", source: "sponsor" });
    await store.setAdminGift({ itemId: skin.id, action: "received", value: true });
    const other = (await store.listGiftItems([b]))[0];
    await store.setAdminGift({ itemId: other.id, action: "purchase", source: "organizer" });
    await store.patchChild(a, { wants: ["Art kit", "Art kit", "Skincare set"] });
    const after = await store.listGiftItems([a]);
    expect(after.find((g) => g.label === "Skincare set")?.purchase_source).toBeNull();
    expect(await carryOverRenames(store, a, [{ fromItemId: skin.id, kind: "want", label: "Skincare set", amount: null }])).toBe(2);
    const fresh = (await store.listGiftItems([a])).find((g) => g.active && g.label === "Skincare set")!;
    expect(fresh.purchase_source).toBe("sponsor"); expect(fresh.received).toBe(true);
    // an item from another child can never be used as the source
    expect(await carryOverRenames(store, a, [{ fromItemId: other.id, kind: "want", label: "Skincare set", amount: null }])).toBe(0);
  });
  it("does nothing when the old record is still active (not really renamed)", async () => {
    const { store, a } = await fixture();
    const [coat] = (await store.listGiftItems([a])).filter((g) => g.label === "Coat");
    expect(await carryOverRenames(store, a, [{ fromItemId: coat.id, kind: "need", label: "Coat", amount: null }])).toBe(0);
  });
});
