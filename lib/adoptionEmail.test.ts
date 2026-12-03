import { describe, expect, it } from "vitest";
import { adoptionEmailHtml } from "./adoptionEmail";
import { giftDropOff, onlineOrderNote } from "./drive";
import type { PublicChild } from "./types";

const c = { code: "G26-001", age: 7, gender: "Girl", wants: ["Art kit"], needs: ["Winter coat"], faves: ["Drawing"], gifts: [{ amount: 25, store: "Target" }], tops: "M", coat_size: null, bottoms: null, shoes: null, favColor: null } as unknown as PublicChild;

describe("adoption email", () => {
  it("is festive, has drop-off hours, the online-order rule, and nothing private", () => {
    const html = adoptionEmailHtml({ firstName: "Pat", c, link: "https://example.test/mine/abc" });
    expect(html).toContain("Hi Pat,");
    expect(html).toContain("G26-001");
    expect(html).toContain("4960 Redan Road, Suite F, Stone Mountain, GA 30088");
    expect(html).toContain("M–S 9:00 AM – 7:00 PM");
    expect(html).toContain("December 8th (12/8/26)");
    expect(html).toContain("https://example.test/mine/abc");
    expect(giftDropOff()).toContain("M–S 9:00 AM – 7:00 PM");
    expect(onlineOrderNote()).toContain("estimated arrival");
  });
  it("escapes angle brackets in names", () => {
    expect(adoptionEmailHtml({ firstName: "<b>x", c, link: "https://e.test" })).not.toContain("<b>x");
  });
});

import { sponsorChildName, toPublic } from "./child";
describe("child first name", () => {
  it("is first name only and never part of the public record", () => {
    expect(sponsorChildName({ first_name: "  Taylor Marie Fictional " })).toBe("Taylor");
    expect(sponsorChildName({ first_name: "" })).toBe("");
    expect(JSON.stringify(toPublic({ id: "1", no: 1, angel_code: "G26-001", first_name: "Taylor", family_id: "f", status: "available", wants: [], needs: [], faves: [], approved: true, decision: "approved" } as never, []))).not.toContain("Taylor");
  });
  it("email names the child and states the 3-4 gift minimum", () => {
    const html = adoptionEmailHtml({ firstName: "Pat", childName: "Taylor", c, link: "https://e.test" });
    expect(html).toContain("Taylor, Angel G26-001");
    expect(html).toContain("minimum of 3–4 gifts");
    expect(html).toContain("3 new, unwrapped toys");
  });
});
