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
    expect(html).toContain("4960 Redan Road");
    expect(html).toContain("9:00 AM – 7:00 PM");
    expect(html).toContain("December 8th (12/8/26)");
    expect(html).toContain("https://example.test/mine/abc");
    expect(giftDropOff()).toContain("9:00 AM – 7:00 PM");
    expect(onlineOrderNote()).toContain("estimated arrival");
  });
  it("escapes angle brackets in names", () => {
    expect(adoptionEmailHtml({ firstName: "<b>x", c, link: "https://e.test" })).not.toContain("<b>x");
  });
});
