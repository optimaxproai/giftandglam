import LegalPage from "@/components/LegalPage";

export const metadata = { title: "Privacy Policy | Gift & Glam" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <h2>Who we are</h2>
      <p>This site is run by Paradigm &amp; Oh MyMy’s Gift &amp; Glam (“we,” “the organizers”) for our annual Christmas gift drive.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Sponsors:</b> your email, and your name and phone number if you give them, the angels you adopt, and the gift progress you record.</li>
        <li><b>Donation and volunteer forms:</b> your name, email, how you would like to help, any amount you intend to give, how you plan to give it, and any note you add. We do not take payments on this site.</li>
        <li><b>Families and children:</b> collected by the organizers directly from parents or guardians: the parent or guardian’s name, phone and email; each child’s name, age, gender, clothing and shoe sizes, wishes and needs; an optional photo; and anything a family chooses to share about their situation.</li>
        <li><b>Technical data:</b> your browser type, IP address and the pages you visit, kept in server records to keep the site working and secure.</li>
        <li><b>Cookies:</b> only the ones the site needs. One remembers a sponsor’s private link on their device, and others keep organizers signed in. We do not use advertising or tracking cookies.</li>
      </ul>

      <h2>What the public can see</h2>
      <p>The public tree shows <b>only an angel code, age, gender, clothing sizes and the wish list</b> (wants, needs, interests and any optional gift cards). Children’s names, photos, family contact details, addresses and family stories are never shown publicly. The only thing shared beyond the organizers is a child’s <b>first name</b>, and only with the one sponsor who adopts that child (on their private My Angels page, in their confirmation email and on their gift list). Photos, last names, contact details, addresses and family stories stay with approved organizers. Sponsors never see each other’s details.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To match sponsors with angels and track gifts, drop-offs and the giveaway.</li>
        <li>To contact sponsors about their angel and the drop-off, and to follow up on donation and volunteer offers.</li>
        <li>To print gift lists and labels, and to keep records of the drive.</li>
        <li>To keep the site secure and working.</li>
      </ul>
      <p>We do <b>not sell</b> personal information and do not share it for advertising.</p>

      <h2>Who we share it with</h2>
      <p>Only the organizers, and the service providers that run this site for us: Vercel (website hosting), Supabase (database and private file storage), Resend (sending email), and Anthropic (software that helps organizers read family applications; an application sent to it may contain a family’s details, and it is used only to read that application for the organizers). We may also share information if the law requires it or to protect someone’s safety.</p>

      <h2>Children</h2>
      <p>This site is for adults. We do not knowingly collect information directly from children. Information about children is given to the organizers by their parents or guardians.</p>

      <h2>How long we keep it</h2>
      <p>We keep drive records until March 31, 2027, and then delete or anonymize personal details, unless the law requires us to keep something longer.</p>

      <h2>Your choices</h2>
      <p>You may ask to see, correct or delete your information, or to remove a child from the tree, at any time by contacting us below.</p>

      <h2>Security</h2>
      <p>The site uses encrypted connections. Access to private details is limited to approved organizers who must sign in, and children’s photos are kept in private storage. No system is perfectly secure, but we take reasonable steps to protect your information.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will update the date at the top of this page.</p>

      <h2>Contact</h2>
      <p>Paradigm &amp; Oh MyMy’s Gift &amp; Glam · <a href="mailto:paradigmgiftdrive@gmail.com">paradigmgiftdrive@gmail.com</a> · 404-228-0650</p>
    </LegalPage>
  );
}
