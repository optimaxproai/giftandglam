import { describe, expect, it } from "vitest";
import { adoptionNotice, notifyRecipients, DEFAULT_NOTIFY } from "./adoptionNotice";
import type { ChildRow } from "./types";

const kid = (id: string, status: string): ChildRow => ({ id, angel_code: `G26-0${id}`, first_name: "Privatefirst", age: 7, gender: "Girl", status, approved: true, decision: "approved", family_id: "f" } as unknown as ChildRow);

describe("organizer adoption notice", () => {
  it("goes to both organizers by default and honors a valid override", () => {
    expect(notifyRecipients("")).toEqual(DEFAULT_NOTIFY);
    expect(DEFAULT_NOTIFY.map((e) => e.toLowerCase())).toEqual(["paradigmgiftdrive@gmail.com", "mymynailsandbeauty@gmail.com"]);
    expect(notifyRecipients("a@b.co, nonsense")).toEqual(["a@b.co"]);
  });
  it("has the code, child's first name, sponsor and progress", () => {
    const all = [kid("1", "claimed"), kid("2", "available"), kid("3", "available")];
    const n = adoptionNotice({ row: all[0], all, sponsor: { name: "Pat Tester", email: "pat@example.invalid", phone: null }, pledgedGiftCards: true });
    expect(n.subject).toBe("Angel G26-01 (Privatefirst) adopted (1 of 3)");
    expect(n.text).toContain("Child: Privatefirst");
    expect(n.text).toContain("Pat Tester");
    expect(n.text).toContain("pat@example.invalid");
    expect(n.text).toContain("2 still need a sponsor");
    expect(n.text).toContain("gift cards");
  });
});
