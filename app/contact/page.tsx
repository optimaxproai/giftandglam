import { SiteShell } from "@/components/Festive";
import ContactForm from "@/components/ContactForm";

export const metadata = { title: "Contact Us | Gift & Glam" };

export default function ContactPage() {
  return (
    <SiteShell>
      <div className="page-h"><h2>Contact the organizers</h2></div>
      <p className="muted" style={{ marginBottom: 16 }}>Questions about sponsoring, donating or volunteering? Send us a note and the organizers will reply by email.</p>
      <ContactForm />
    </SiteShell>
  );
}
