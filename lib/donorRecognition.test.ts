import { describe, expect, it } from "vitest";
import { emailKey, recognitionByEmail, recognitionForm } from "./donorRecognition";

const contact = { id: "c1", name: "Acme", organization: "Acme Co", email: "Info@Acme.com", phone: "770", notes: "private", links: ["https://acme.com"], flyer_name: "", display: true, show_name: true, show_org: false, show_links: true, show_logo: true, logo_type: "image/png" } as never;

describe("donor recognition", () => {
  it("matches donors and contacts by email, ignoring case", () => {
    const m = recognitionByEmail([contact]);
    expect(m[emailKey(" info@acme.COM ")].id).toBe("c1");
    expect(m[emailKey("info@acme.com")].hasLogo).toBe(true);
  });
  it("keeps a contact's private details when the donor form changes only display", () => {
    const rec = recognitionByEmail([contact])["info@acme.com"];
    const fd = recognitionForm({ rec, name: "Acme", email: "info@acme.com", organization: "Acme Co", show: false });
    expect(fd.get("id")).toBe("c1");
    expect(fd.get("phone")).toBe("770");
    expect(fd.get("notes")).toBe("private");
    expect(fd.getAll("links")).toEqual(["https://acme.com"]);
    expect(fd.get("display")).toBe("false");
    expect(fd.get("showOrg")).toBe("false");
  });
  it("a new donor starts with everything public-safe on and a blank id", () => {
    const fd = recognitionForm({ name: "Pat", email: "pat@x.com", organization: "", show: true });
    expect(fd.get("id")).toBe("");
    expect(fd.get("display")).toBe("true");
    expect(fd.get("showName")).toBe("true");
  });
});
