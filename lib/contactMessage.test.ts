import { describe, expect, it } from "vitest";
import { ContactBody, contactEmail } from "./contactMessage";

describe("contact message", () => {
  it("requires a name, valid email and message", () => {
    expect(ContactBody.safeParse({ name: "", email: "a@b.co", message: "hello there" }).success).toBe(false);
    expect(ContactBody.safeParse({ name: "A", email: "nope", message: "hello there" }).success).toBe(false);
    expect(ContactBody.safeParse({ name: "A", email: "a@b.co", message: "hi" }).success).toBe(false);
    expect(ContactBody.safeParse({ name: "A", email: "a@b.co", message: "hello there" }).success).toBe(true);
  });
  it("keeps line breaks out of the subject", () => {
    const m = ContactBody.parse({ name: "Eve\r\nBcc: x@y.z", email: "a@b.co", message: "hello there" });
    expect(contactEmail(m).subject).not.toMatch(/[\r\n]/);
  });
});
