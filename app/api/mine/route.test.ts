import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCampaign } from "@/lib/campaign/service";
import { createMemoryStore } from "@/lib/campaign/store";

let store: ReturnType<typeof createMemoryStore>;
vi.mock("@/lib/review-sponsorship", () => ({ getSponsorStore: async () => store, saveReviewChecklist: async () => {} }));
import { POST } from "./route";

const call = (body: unknown) => POST(new Request("http://x/api/mine", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `9.9.9.${Math.floor(Math.random() * 250)}` }, body: JSON.stringify(body) }));

async function setup() {
  store = createMemoryStore();
  const c = createCampaign(store);
  const r = await c.enterHousehold({ parentName: "Private Parent", phone: "555-0100", email: "private@example.invalid", story: "PRIVATE", kids: [{ fullName: "Janelle Private", age: 8, gender: "Girl", needs: ["Coat"], wants: ["Art kit", "Book", "Doll"], faves: [] }] });
  for (const x of r.children) { await c.decide(x.id, "approved"); await c.publish(x.id); }
  const childId = r.children[0].id;
  const token = await store.claim({ childId, name: "Pat Tester", email: "pat@example.invalid", phone: null, gift: false, sponsorToken: null });
  const items = await store.listGiftItems([childId]);
  await store.setSponsorGift(token, items[0].id, true);
  return { childId, token };
}

describe("POST /api/mine (Done shopping) thank-you email", () => {
  const fetchMock = vi.fn();
  beforeEach(() => { fetchMock.mockReset().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetchMock); vi.stubEnv("RESEND_API_KEY", "test-key"); vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://giftandglam.test"); vi.stubEnv("ANGEL_DEMO", ""); vi.stubEnv("ANGEL_REVIEW", ""); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("sends exactly one thank-you to the donor right after Done shopping, and not on a repeat press", async () => {
    const { childId, token } = await setup();
    expect((await call({ token, childId, action: "bought" })).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    const sent = JSON.parse(init.body);
    expect(sent.to).toBe("pat@example.invalid");
    expect(sent.subject).toBe("Pat, thank you for making Christmas for Janelle ✨");
    expect(sent.html).toContain(`https://giftandglam.test/mine/${token}`);
    expect(sent.text).toContain("YOUR GIFTS FOR JANELLE");
    expect((await call({ token, childId, action: "bought" })).status).toBe(409);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("still completes Done shopping when the email fails or is unavailable", async () => {
    const a = await setup();
    fetchMock.mockRejectedValue(new Error("network"));
    expect((await call({ token: a.token, childId: a.childId, action: "bought" })).status).toBe(200);
    expect((await store.list()).find((c) => c.id === a.childId)?.status).toBe("purchased");
    const b = await setup();
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await call({ token: b.token, childId: b.childId, action: "bought" })).status).toBe(200);
  });
  it("sends nothing for someone else's angel", async () => {
    const { childId } = await setup();
    expect((await call({ token: "abcdefgh12345678", childId, action: "bought" })).status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
