import { describe, expect, it } from "vitest";
import { publicSponsors } from "./sponsorContacts";

describe("publicSponsors", () => {
  it("never exposes email, phone, notes or flyer", () => {
    const out = publicSponsors([{ id: "1", name: "Acme", organization: "Acme Co", email: "a@b.co", phone: "404", links: ["https://acme.test", "javascript:alert(1)"], notes: "secret", flyer_name: "f.pdf" }]);
    expect(out).toEqual([{ id: "1", name: "Acme", organization: "Acme Co", links: ["https://acme.test"] }]);
    expect(JSON.stringify(out)).not.toMatch(/a@b\.co|404|secret|f\.pdf/);
  });
});
