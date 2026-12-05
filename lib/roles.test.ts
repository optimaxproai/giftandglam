import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { describe, expect, it } from "vitest";
import { ASSISTANT_CONFIG_PATHS, ASSISTANT_FAMILY_PATHS, assistantMayOpen, assistantPathPossible, roleFor } from "./roles";
import { createMemoryStore } from "./campaign/store";

describe("who is who", () => {
  it("an organizer wins over an assistant; unknown and blank emails get nothing", () => {
    expect(roleFor("Church@Org.test", ["church@org.test"], ["va@opti.test"])).toBe("organizer");
    expect(roleFor("va@opti.test", ["church@org.test"], ["va@opti.test"])).toBe("assistant");
    expect(roleFor("both@x.test", ["both@x.test"], ["both@x.test"])).toBe("organizer");
    expect(roleFor("who@x.test", ["a@x.test"], ["b@x.test"])).toBeNull();
    expect(roleFor("", ["a@x.test"], ["b@x.test"])).toBeNull();
    expect(roleFor(null, [], [])).toBeNull();
  });
});

describe("what an assistant may open", () => {
  const PRIVATE = ["/admin", "/admin/children", "/admin/children/abc", "/admin/sponsors", "/admin/donations", "/admin/gifts", "/admin/shopping", "/admin/print", "/admin/account",
    "/api/admin/child", "/api/admin/sponsor", "/api/admin/sponsors", "/api/admin/gifts", "/api/admin/donations", "/api/admin/donations/edit", "/api/admin/search", "/api/admin/assistant-access"];
  it("never reaches sponsors, givers, donations, gifts, labels, search or children's pages, with or without family help", () => {
    for (const p of PRIVATE) { expect(assistantMayOpen(p, false), p).toBe(false); expect(assistantMayOpen(p, true), p).toBe(false); expect(assistantPathPossible(p), p).toBe(false); }
  });
  it("campaign setup is open; family intake only when the church switched it on", () => {
    for (const p of ["/admin/settings", "/admin/preview", "/admin/preview/frame", "/api/admin/settings", "/api/admin/design"]) expect(assistantMayOpen(p, false), p).toBe(true);
    for (const p of ["/admin/households", "/admin/households/x", "/admin/import", "/api/admin/household", "/api/admin/parse", "/api/photo/abc"]) {
      expect(assistantMayOpen(p, false), p).toBe(false);
      expect(assistantMayOpen(p, true), p).toBe(true);
    }
  });
  it("does not match look-alike paths", () => {
    expect(assistantMayOpen("/admin/settingsx", true)).toBe(false);
    expect(assistantMayOpen("/admin/importer", true)).toBe(false);
  });
});

/** Safety net: only the files deliberately opened to assistants may use the staff helpers. A new private route can never accept an assistant by accident. */
describe("no private route accepts an assistant by accident", () => {
  const root = process.cwd();
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = ["app/admin", "app/api"].flatMap((d) => walk(join(root, d))).filter((f) => /(page|route)\.tsx?$/.test(f) && !/\.test\./.test(f));
  const path = (f: string) => "/" + relative(join(root, "app"), f).replace(/\\/g, "/").replace(/\/(page|route)\.tsx?$/, "").replace(/\[[^\]]+\]/g, "x");
  const users = files.filter((f) => /\b(staffUser|requireStaff)\(/.test(readFileSync(f, "utf8")));

  it("every file that uses the staff helpers sits on a path opened to assistants", () => {
    expect(users.length).toBeGreaterThan(0);
    for (const f of users) expect(assistantPathPossible(path(f)) || path(f).startsWith("/api/design/"), path(f)).toBe(true);
  });
  it("files on family paths ask for the families area, and setup paths for the config area", () => {
    for (const f of users) {
      const src = readFileSync(f, "utf8");
      const fam = ASSISTANT_FAMILY_PATHS.some((b) => path(f) === b.replace(/\/$/, "") || path(f).startsWith(b.endsWith("/") ? b.replace(/\/$/, "") + "/" : b + "/"));
      const cfg = ASSISTANT_CONFIG_PATHS.some((b) => path(f) === b || path(f).startsWith(b + "/"));
      if (fam) { expect(src, path(f)).toMatch(/(staffUser|requireStaff)\("families"\)/); expect(src, path(f)).not.toMatch(/(staffUser|requireStaff)\("config"\)/); }
      if (cfg) expect(src, path(f)).toMatch(/(staffUser|requireStaff)\("config"\)/);
    }
  });
  it("sponsor, donation, gift, print, search and child routes never use the staff helpers", () => {
    for (const f of files.filter((f) => /(sponsor|donation|gifts|shopping|print|search|children|child\/|account|assistant-access)/.test(path(f) + "/"))) {
      expect(readFileSync(f, "utf8"), path(f)).not.toMatch(/\b(staffUser|requireStaff)\(/);
    }
  });
});

describe("church-controlled switch", () => {
  it("assistant help with families is off until the church turns it on, and can be turned off again", async () => {
    const s = createMemoryStore();
    expect((await s.getAssistantAccess()).families).toBe(false);
    await s.saveAssistantAccess({ families: true, grantedBy: "pastor@church.test", grantedAt: "2026-12-05T00:00:00Z" });
    expect(await s.getAssistantAccess()).toMatchObject({ families: true, grantedBy: "pastor@church.test" });
    await s.saveAssistantAccess({ families: false, grantedBy: "pastor@church.test", grantedAt: "2026-12-06T00:00:00Z" });
    expect((await s.getAssistantAccess()).families).toBe(false);
  });
});
