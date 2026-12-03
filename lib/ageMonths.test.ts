import { describe, expect, it } from "vitest";
import { createCampaign } from "./campaign/service";
import { createMemoryStore } from "./campaign/store";
import { toPublic } from "./child";
import { sponsorInstructions } from "./sponsorMail";
import { labelData } from "./print";
import { adoptionNotice } from "./adoptionNotice";

const kid = (fullName: string, age: number | null, ageMonths?: number | null) => ({ fullName, age, ageMonths, gender: "Girl" as const, needs: ["Diapers"], wants: ["Soft toy"], faves: [] });

describe("babies under one year", () => {
  async function setup() {
    const store = createMemoryStore(), c = createCampaign(store);
    const r = await c.enterHousehold({ parentName: "Private Parent", phone: "555-0100", email: "p@example.invalid", story: "x", kids: [kid("Baby Private", 0, 6), kid("Older Private", 7)] });
    return { store, c, r };
  }
  it("stores 6 months as age 0 + 6 months and shows it everywhere", async () => {
    const { store, c, r } = await setup();
    const rows = await store.list();
    const baby = rows.find((x) => x.id === r.children[0].id)!;
    expect(baby).toMatchObject({ age: 0, age_months: 6, decision: "pending" });
    expect(rows.find((x) => x.id === r.children[1].id)).toMatchObject({ age: 7, age_months: null });
    await c.decide(baby.id, "approved"); await c.publish(baby.id);
    const row = (await store.list()).find((x) => x.id === baby.id)!;
    const pub = toPublic(row, await store.list());
    expect(pub.ageMonths).toBe(6);
    expect(sponsorInstructions(pub, "Baby")).toContain("6 months old");
    expect(sponsorInstructions(pub, "Baby")).not.toContain("0 years old");
    expect(labelData(row).age).toBe("6 mo");
    expect(adoptionNotice({ row, all: [row], sponsor: { name: "Pat", email: "p@x.invalid", phone: null }, pledgedGiftCards: false }).text).toContain("6 months old");
  });
  it("rejects months for anyone not a baby and keeps age rules working", async () => {
    const { c, r } = await setup();
    await expect(c.enterHousehold({ parentName: "Q", phone: "555-0101", email: "q@example.invalid", story: "x", kids: [kid("Kid Seven", 7, 6)] })).rejects.toThrow(/baby/);
    await expect(c.enterHousehold({ parentName: "Q", phone: "555-0101", email: "q@example.invalid", story: "x", kids: [kid("Kid Zero", 0, 12)] })).rejects.toThrow(/baby/);
    await c.setAge(r.children[0].id, 1, false, "t");
    await c.setAge(r.children[0].id, 0, false, "t", 3);
  });
  it("changing age clears months and two babies of different months are different children", async () => {
    const { store, c, r } = await setup();
    const id = r.children[0].id;
    await c.setAge(id, 1, false, "t");
    expect((await store.list()).find((x) => x.id === id)).toMatchObject({ age: 1, age_months: null });
    await c.setAge(id, 0, false, "t", 3);
    expect((await store.list()).find((x) => x.id === id)).toMatchObject({ age: 0, age_months: 3 });
    const again = await c.enterHousehold({ parentName: "Private Parent", phone: "555-0100", email: "p@example.invalid", story: "x", kids: [kid("Baby Private", 0, 3)] });
    expect(again.skipped).toEqual(["Baby Private"]);
  });
});
