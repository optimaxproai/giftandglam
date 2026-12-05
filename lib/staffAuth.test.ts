import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryStore } from "./campaign/store";

const state = { user: null as null | { email: string; email_confirmed_at: string | null } };
const store = createMemoryStore();
vi.mock("next/headers", () => ({ cookies: () => ({ getAll: () => [], set: () => {} }) }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect:${to}`); } }));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }) }));
vi.mock("./campaign", () => ({ getCampaign: async () => ({ store }) }));
vi.mock("./demo", () => ({ demoMode: () => false }));

import { adminUser, requireStaff, staffRole, staffUser } from "./auth";

const signIn = (email: string | null, confirmed = true) => { state.user = email ? { email, email_confirmed_at: confirmed ? "2026-12-01" : null } : null; };

describe("staff sign-in", () => {
  beforeEach(async () => {
    process.env.ANGEL_ADMIN_EMAILS = "pastor@church.test,admin2@church.test";
    process.env.ANGEL_ASSISTANT_EMAILS = "va@opti.test";
    await store.saveAssistantAccess({ families: false, grantedBy: "", grantedAt: "" });
  });

  it("an assistant is never an organizer, so every untouched private route still refuses them", async () => {
    signIn("va@opti.test");
    expect(await adminUser()).toBeNull();
    expect(await staffRole()).toBe("assistant");
  });
  it("an assistant gets campaign setup but not families until the church switches it on", async () => {
    signIn("va@opti.test");
    expect(await staffUser("config")).toEqual({ email: "va@opti.test", role: "assistant" });
    expect(await staffUser("families")).toBeNull();
    await store.saveAssistantAccess({ families: true, grantedBy: "pastor@church.test", grantedAt: "now" });
    expect(await staffUser("families")).toEqual({ email: "va@opti.test", role: "assistant" });
    await store.saveAssistantAccess({ families: false, grantedBy: "pastor@church.test", grantedAt: "later" });
    expect(await staffUser("families")).toBeNull(); // taking it back works immediately
  });
  it("organizers keep everything; strangers and unconfirmed emails get nothing", async () => {
    signIn("PASTOR@church.test");
    expect(await staffUser("families")).toEqual({ email: "pastor@church.test", role: "organizer" });
    signIn("stranger@x.test");
    expect(await staffUser("config")).toBeNull();
    signIn("va@opti.test", false);
    expect(await staffUser("config")).toBeNull();
    signIn(null);
    expect(await staffUser("config")).toBeNull();
    expect(await staffRole()).toBeNull();
  });
  it("pages send an assistant without access back to Settings, and the signed-out to login", async () => {
    signIn("va@opti.test");
    await expect(requireStaff("families")).rejects.toThrow("redirect:/admin/settings");
    signIn(null);
    await expect(requireStaff("config")).rejects.toThrow("redirect:/admin/login");
  });
});
