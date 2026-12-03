import { z } from "zod";

export const ContactBody = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  phone: z.string().trim().max(40).optional().default(""),
  topic: z.enum(["question", "sponsoring", "donating", "volunteering", "family", "other"]).default("question"),
  message: z.string().trim().min(5, "Please write a short message.").max(3000),
  website: z.string().max(200).optional().default(""), // honeypot: people leave it empty
});
export type ContactInput = z.infer<typeof ContactBody>;

export const TOPICS: Record<ContactInput["topic"], string> = {
  question: "A question",
  sponsoring: "Sponsoring an angel",
  donating: "Donating",
  volunteering: "Volunteering",
  family: "A family or application",
  other: "Something else",
};

/** Strip line breaks so a visitor can't inject extra email headers through the subject. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export function contactEmail(m: ContactInput) {
  const subject = `Contact form: ${TOPICS[m.topic]} from ${oneLine(m.name).slice(0, 60)}`;
  const text = [`Topic: ${TOPICS[m.topic]}`, `Name: ${oneLine(m.name)}`, `Email: ${m.email}`, `Phone: ${oneLine(m.phone) || "not given"}`, "", m.message, "", "Reply to this email to answer them directly."].join("\n");
  return { subject, text };
}
