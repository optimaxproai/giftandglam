import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_CAMPAIGN } from "./campaignConfig";
import { DRIVE, applyCampaignToDrive, driveFor, giftDropOff, onlineOrderNote } from "./drive";
import { tokenVars } from "./campaignView";
import { adoptionEmailHtml } from "./adoptionEmail";
import type { PublicChild } from "./types";

const child = { code: "A-014", age: 7, gender: "Girl", wants: ["Art kit"], needs: [], faves: [], gifts: [], tops: null, coat_size: null, bottoms: null, shoes: null, favColor: null } as unknown as PublicChild;
const cfg = (g: Partial<typeof DEFAULT_CAMPAIGN.gifts>) => ({ ...DEFAULT_CAMPAIGN, gifts: { ...DEFAULT_CAMPAIGN.gifts, ...g } });
const mail = { returnMethod: "mail" as const, mailTo: "Eastside Pantry", mailAddress: "12 Main St, Eastside, GA 30000", shipBy: "2026-12-05" };

afterEach(() => applyCampaignToDrive(DEFAULT_CAMPAIGN));

describe("how gifts come back", () => {
  it("the original drive reads exactly as before", () => {
    applyCampaignToDrive(DEFAULT_CAMPAIGN);
    expect(onlineOrderNote()).toContain("ship gifts straight to Oh MyMy Nail & Beauty Bar, but only if the estimated arrival is December 8th (12/8/26) or earlier");
    expect(adoptionEmailHtml({ firstName: "Pat", c: child, link: "https://e.test" })).toContain("404-228-0650");
  });
  it("mail only: gives the address and ship-by date, says never use the child's name, and drops the drop-off section", () => {
    applyCampaignToDrive(cfg(mail));
    const note = onlineOrderNote();
    expect(note).toContain("Eastside Pantry, 12 Main St, Eastside, GA 30000");
    expect(note).toContain("December 5th (12/5/26)");
    expect(note).toContain("never the child’s name");
    expect(giftDropOff()).toContain("12 Main St, Eastside, GA 30000");
    const html = adoptionEmailHtml({ firstName: "Pat", c: child, link: "https://e.test" });
    expect(html).not.toContain("Gift drop-off");
    expect(html).toContain("12 Main St, Eastside, GA 30000");
    expect(html).not.toContain("404-228-0650");
  });
  it("drop-off only: no online-ordering section", () => {
    applyCampaignToDrive(cfg({ returnMethod: "dropoff", dropOffLocation: "Hall", dropOffAddress: "1 Oak St", dropOffHours: "Mon–Fri 9–5" }));
    expect(onlineOrderNote()).toBe("");
    const html = adoptionEmailHtml({ firstName: "Pat", c: child, link: "https://e.test" });
    expect(html).not.toContain("Shopping online?");
    expect(html).toContain("Mon–Fri 9–5");
    expect(html).not.toContain("404-228-0650"); // the original drive's phone never appears on another customer's emails
  });
  it("a draft previews the mail-in address without touching the live values", () => {
    const d = driveFor(cfg(mail));
    expect(d.returnMethod).toBe("mail");
    expect(d.mailInline).toContain("12 Main St");
    expect(DRIVE.returnMethod).toBe("both");
    expect(tokenVars(cfg(mail)).dropoff).toContain("12 Main St");
    expect(tokenVars(cfg(mail)).hours).toBe("");
  });
});
