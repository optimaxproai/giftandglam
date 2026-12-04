import { describe, expect, it } from "vitest";
import { codeMatches, makeLock, noteMiss, tokenValid, tooManyTries, unlockToken } from "./settingsLock";
import { publicSponsors, type SponsorContact } from "./sponsorContacts";

describe("settings lock", () => {
  it("stores only a hash and checks the code", () => {
    const row = makeLock("open sesame");
    expect(JSON.stringify(row)).not.toContain("open sesame");
    expect(codeMatches(row, "open sesame")).toBe(true);
    expect(codeMatches(row, "open sesame ")).toBe(false);
  });
  it("accepts a fresh token, rejects expired, tampered, and old-code tokens", () => {
    const row = makeLock("abcdef");
    const t = unlockToken(row, 1_000_000);
    expect(tokenValid(row, t.value, 1_000_000 + 1000)).toBe(true);
    expect(tokenValid(row, t.value, 1_000_000 + 9 * 3600_000)).toBe(false);
    expect(tokenValid(row, t.value.slice(0, -2) + "00", 1_000_000)).toBe(false);
    expect(tokenValid(makeLock("abcdef"), t.value, 1_000_000)).toBe(false); // a new code signs old browsers out
    expect(tokenValid(null, t.value)).toBe(false);
    expect(tokenValid(row, undefined)).toBe(false);
  });
  it("blocks after five misses in ten minutes", () => {
    for (let i = 0; i < 5; i++) { expect(tooManyTries("a|1", 1000 + i)).toBe(false); noteMiss("a|1", 1000 + i); }
    expect(tooManyTries("a|1", 2000)).toBe(true);
    expect(tooManyTries("a|1", 1000 + 11 * 60_000)).toBe(false);
  });
});

describe("per-field sponsor display", () => {
  const base: SponsorContact = { id: "1", name: "Pat", organization: "Acme", email: "p@x.co", phone: "1", links: ["https://acme.test"], notes: "secret", display: true, flyer_name: null, logo_type: "image/png" };
  it("shows only the ticked parts and drops a sponsor with nothing left", () => {
    expect(publicSponsors([{ ...base, show_name: false }])[0]).toMatchObject({ name: "", organization: "Acme", hasLogo: true });
    expect(publicSponsors([{ ...base, show_links: false, show_logo: false }])[0]).toMatchObject({ links: [], hasLogo: false });
    expect(publicSponsors([{ ...base, show_name: false, show_org: false, show_links: false, show_logo: false }])).toEqual([]);
    expect(JSON.stringify(publicSponsors([base]))).not.toContain("secret");
  });
});
