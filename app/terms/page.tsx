import LegalPage from "@/components/LegalPage";
import { DRIVE } from "@/lib/drive";

export const metadata = { title: "Terms of Use | Gift & Glam" };

export default function Terms() {
  return (
    <LegalPage title="Terms of Use">
      <h2>About this site</h2>
      <p>This site helps our community sponsor children for Christmas. By using it, you agree to these terms.</p>

      <h2>Sponsoring an angel</h2>
      <ul>
        <li>Choosing an angel is a good-faith commitment to provide that child’s Christmas: a minimum of 3–4 gifts from their list, and more if you’d like.</li>
        <li>If you would rather not sponsor a child, you may instead donate at least 3 new, unwrapped toys to the drop-off location.</li>
        <li>Return gifts <b>new and unwrapped</b> to the drop-off location by <b>{DRIVE.returnByLong}</b>, labeled with the angel code.</li>
        <li>If you cannot complete a sponsorship, tell the organizers promptly so another sponsor can help. The organizers may reassign an angel if gifts are not returned in time.</li>
      </ul>

      <h2>Donations</h2>
      <p>Donations support our Christmas celebration. This site does not process payments. It records what you intend to give so the organizers can follow up. Donations are not tax-deductible unless the organizers give you a written acknowledgment that says otherwise, and they are not refundable once made.</p>

      <h2>Volunteers</h2>
      <p>Volunteering is unpaid. Volunteers agree to follow the organizers’ instructions and to keep any information they see about families private.</p>

      <h2>Privacy of families</h2>
      <p>Do not try to identify, contact or locate a child or family from the information on this site. Do not copy or republish an individual angel’s details. Sharing the campaign link and the official flyer is welcome.</p>

      <h2>Acceptable use</h2>
      <p>Do not misuse the site, submit false information, collect its content with automated tools, try to get into the organizer area, or interfere with how the site works.</p>

      <h2>No guarantees</h2>
      <p>We work hard to fulfill every wish, but we cannot guarantee that every child receives every item. The site is provided “as is.”</p>

      <h2>Limitation of liability</h2>
      <p>To the extent the law allows, the organizers are not liable for indirect or incidental losses arising from use of the site.</p>

      <h2>Changes and law</h2>
      <p>We may update these terms, and the date at the top of this page will change when we do. They are governed by the laws of the State of Georgia.</p>

      <h2>Contact</h2>
      <p>Paradigm &amp; Oh MyMy’s Gift &amp; Glam · <a href="mailto:paradigmgiftdrive@gmail.com">paradigmgiftdrive@gmail.com</a> · 404-228-0650</p>
    </LegalPage>
  );
}
