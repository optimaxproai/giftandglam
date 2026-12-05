import { ageText, ageShort } from "@/lib/age";
import { browserReviewAdoptions, getSponsorStore } from "@/lib/review-sponsorship";
import Link from "next/link";
import {notFound, redirect} from "next/navigation";
import {SiteShell} from "@/components/Festive";
import Celebration from "@/components/Celebration";
import { loadConfig } from "@/lib/campaignView";
import { wordsFor } from "@/lib/words";
import SponsorSizes from "@/components/SponsorSizes";
import SponsorChecklist from "@/components/SponsorChecklist";
import { shareProps } from "@/lib/shareProps";
import ShareCampaign from "@/components/ShareCampaign";
import {toPublic,sponsorChildName} from "@/lib/child";
import {sponsorInstructions,organizerEmail} from "@/lib/sponsorMail";
import {DRIVE,giftDropOff} from "@/lib/drive";
import {demoMode} from "@/lib/demo";

export const dynamic="force-dynamic";
export async function generateMetadata(){const {campaign}=await loadConfig();return {title:wordsFor(campaign).original?"Thank You | Gift & Glam":"Thank You",referrer:"no-referrer" as const,robots:{index:false,follow:false}}}

export default async function ThankYou({params,searchParams}:{params:{token:string};searchParams:{angel?:string;mail?:string}}){
  // A public angel code alone never grants sponsor access. Verify the private token and ownership.
  const { campaign: cfg } = await loadConfig();
  const w = wordsFor(cfg);
  const store = await getSponsorStore();
  const sponsor = await store.sponsorByToken(params.token);
  if (!sponsor) {
    if (browserReviewAdoptions()) redirect("/mine?preview=expired");
    notFound();
  }
  const all = await store.list();
  const row=all.find(c=>c.sponsor_id===sponsor.id&&c.angel_code===searchParams.angel);if(!row)notFound();
  const c=toPublic(row,all),items=await store.listGiftItems([row.id]);const siblings=c.siblings.filter(s=>s.available);
  const accepted=searchParams.mail==="sent",preview=demoMode();
  return <SiteShell><Celebration mode="holiday"/>
    <section className="panel thank-you-hero"><div className="thank-you-star" aria-hidden="true">★</div><h2>{cfg.tradition==="christmas"?"Thank you for making Christmas magical!":"Thank you for making a difference!"}</h2><p>You are {w.original?"sponsoring":"supporting"} <b>{sponsorChildName(row)?`${sponsorChildName(row)}, ${w.child} ${c.code}`:`${w.child} ${c.code}`}</b>. You’re providing {w.original?`${sponsorChildName(row)?`${sponsorChildName(row)}’s`:"this child’s"} Christmas, so please buy a minimum of 3–4 gifts,`:`${sponsorChildName(row)?`${sponsorChildName(row)}’s`:`this ${w.childLc}’s`} gifts, so please buy a minimum of ${cfg.gifts.minGifts} gifts,`} and as many more as you’d like.</p>
      <p className="ok" role="status">{accepted?"We’ve emailed you a copy of this gift list. ":"A confirmation email is on its way if email is set up for your address. "}You can also save your gift list below, or take a photo of this page, so you always have it with you.</p>
      <div className="panel gift-pdf-card" style={{margin:"14px auto",maxWidth:620,textAlign:"left"}}><h3 style={{marginBottom:6}}>Your gift list, ready to print or keep</h3><p className="muted" style={{marginBottom:10}}>A one-page PDF with {c.code}&apos;s sizes, wish list, return date and drop-off details, plus a gift bag label. <b>Take a photo of it with your phone</b> so you always have your list.</p><div className="acts"><a className="btn gold" href={`/mine/${params.token}/pdf?angel=${encodeURIComponent(c.code)}&download=1`}>Download PDF</a><a className="btn ghost" href={`/mine/${params.token}/pdf?angel=${encodeURIComponent(c.code)}`} target="_blank" rel="noopener">Open and print</a></div></div>
      <div className="acts"><Link href={`/mine/${params.token}`} className="btn green">Go to My {w.children}</Link><form action={`/mine/${params.token}/resume`} method="post"><button className="btn gold">{cfg.ctaWord.split(" ")[0]} Another {w.child}</button></form><Link href="/donate" className="btn ghost">Ways to Donate</Link></div>
    </section>
    <div className="cols thank-you-columns"><section className="panel"><h2>{sponsorChildName(row)?`${sponsorChildName(row)} · `:""}{w.child} <span className="numeric-text">{c.code}</span> · Your shopping list</h2><p className="muted">{[c.age!=null?ageText(c.age, c.ageMonths):"Age not stated",c.gender].filter(Boolean).join(" · ")}</p><SponsorSizes child={c} />{c.faves.length>0&&<p className="muted">Interests: {c.faves.join(", ")}</p>}
      <SponsorChecklist token={params.token} items={items} code={c.code} instructions={sponsorInstructions(c,sponsorChildName(row))} editable={row.status==="claimed"||row.status==="purchased"}/>
    </section><section className="panel"><h2>Everything you need to do</h2><ol className="thank-you-list"><li>{DRIVE.giftSuggestion}</li><li>Mark purchased gifts in My {w.children}, then select Done shopping.</li><li>{DRIVE.returnMethod==="mail"?<>Ship gifts so they <b>arrive by {DRIVE.shipByLabel||DRIVE.returnByLabel}</b>. Write {c.code} on the package or in the gift note, never the child’s name.</>:<>Return gifts <b>unwrapped by {DRIVE.returnByLabel}</b>. Label every bag with {c.code}.</>}</li><li><b>{DRIVE.returnMethod==="mail"?"Where to send gifts":"Gift drop-off"}</b><p style={{whiteSpace:"pre-line"}}>{giftDropOff()}</p></li><li>Gift drive giveaway: <b>{DRIVE.giveawayLabel}</b>.</li><li>If your plans change, <a href={`mailto:${organizerEmail}`}>contact the organizer</a>.</li></ol>{!browserReviewAdoptions() && <p className="muted">Save your private My {w.children} link. Lost it later? <Link href="/mine">Recover it with your email.</Link></p>}</section></div>
    {siblings.length>0&&<section className="panel campaign-siblings"><h2>Sibling {w.childrenLc} available</h2><p className="muted">These {w.childrenLc} are still available. {w.original?"Adopting":"Choosing"} another {w.childLc} is entirely optional.</p><div className="sib-grid">{siblings.map(s=><form key={s.id} action={`/mine/${params.token}/resume`} method="post" className="fact"><input type="hidden" name="angel" value={s.firstName}/><h3 className="numeric-text">{s.firstName}</h3><p>{s.age!=null?ageText(s.age, s.ageMonths):"Age not stated"} · Available</p><button className="btn ghost sm">View wish list</button></form>)}</div></section>}
    <ShareCampaign {...shareProps(cfg)}/>
  </SiteShell>;
}
