import { describe, expect, it } from "vitest";
import { publicSponsors } from "./sponsorContacts";

describe("publicSponsors", () => {
  it("never exposes email, phone, notes or flyer", () => {
    const out = publicSponsors([{ id: "1", name: "Acme", organization: "Acme Co", email: "a@b.co", phone: "404", links: ["https://acme.test", "javascript:alert(1)"], notes: "secret", flyer_name: "f.pdf", display: true, logo_type: "image/png" }]);
    expect(out).toEqual([{ id: "1", name: "Acme", organization: "Acme Co", links: ["https://acme.test"], hasLogo: true }]);
    expect(JSON.stringify(out)).not.toMatch(/a@b\.co|404|secret|f\.pdf/);
  });
  it("shows only sponsors marked Display", () => {
    const base = { organization: "", email: "", phone: "", links: [], notes: "", flyer_name: null, logo_type: null };
    const out = publicSponsors([{ ...base, id: "1", name: "Shown", display: true }, { ...base, id: "2", name: "Hidden", display: false }]);
    expect(out.map((s) => s.name)).toEqual(["Shown"]);
  });
});
