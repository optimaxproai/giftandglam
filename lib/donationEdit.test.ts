import { describe, expect, it } from "vitest";
import { createMemoryStore } from "./campaign/store";
import { DonationOfferSchema } from "./donations";

const base = { purpose: "party_expenses" as const, name: "Fictional Donor", email: "donor@example.invalid", amount_cents: 5000, method: "Zelle" as const, details: "" };

describe("organizer edit of donor details", () => {
  it("changes name, email, purpose, amount and details but keeps status and notes", async () => {
    const store = createMemoryStore();
    await store.createDonationOffer(base);
    const [o] = await store.listDonationOffers();
    await store.updateDonationOffer(o.id, { status: "received", received_cents: 5000, organizer_notes: "cash in hand" });
    expect(await store.editDonationOffer(o.id, { ...base, name: "Corrected Name", amount_cents: 7500, details: "updated" })).toBe(true);
    const [after] = await store.listDonationOffers();
    expect(after).toMatchObject({ name: "Corrected Name", amount_cents: 7500, details: "updated", status: "received", received_cents: 5000, organizer_notes: "cash in hand" });
  });
  it("clears the verified amount when the gift becomes a non-money offer", async () => {
    const store = createMemoryStore();
    await store.createDonationOffer(base);
    const [o] = await store.listDonationOffers();
    await store.updateDonationOffer(o.id, { status: "received", received_cents: 5000, organizer_notes: "" });
    await store.editDonationOffer(o.id, { purpose: "other", name: o.name, email: o.email, amount_cents: null, method: null, details: "Will volunteer" });
    expect((await store.listDonationOffers())[0].received_cents).toBeNull();
  });
  it("returns false for an unknown donation and enforces the same rules as the public form", async () => {
    expect(await createMemoryStore().editDonationOffer("nope", base)).toBe(false);
    expect(DonationOfferSchema.safeParse({ ...base, method: null }).success).toBe(false);
    expect(DonationOfferSchema.safeParse({ ...base, purpose: "other", amount_cents: 100, method: null, details: "x" }).success).toBe(false);
  });
});
