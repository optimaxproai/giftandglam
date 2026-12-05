"use client";
import { useState } from "react";
import { CAMPAIGN_FLYER, CAMPAIGN_SHARE_MESSAGE, CAMPAIGN_URL } from "@/lib/campaignShare";

export default function ShareCampaign({ message: shareText = CAMPAIGN_SHARE_MESSAGE, url = CAMPAIGN_URL, title = "Gift & Glam Virtual Angel Tree", flyer = true, heading = "Share the Joy", blurb = "Invite friends and family to make Christmas brighter for another angel." }: { message?: string; url?: string; title?: string; flyer?: boolean; heading?: string; blurb?: string }) {
  const [message, setMessage] = useState("");
  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); setMessage(`${label} copied.`); }
    catch { setMessage("Copy the campaign message or link below using your device."); }
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, text: shareText });
      else await copy(shareText, "Campaign message");
    } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setMessage("Use Copy message or Download flyer to share instead."); }
  }
  return <section className="panel campaign-share no-print" aria-label="Share the joy">
    {flyer&&<div className="share-preview"><a href={CAMPAIGN_FLYER} download="GiftAndGlam2026.png"><img src={CAMPAIGN_FLYER} alt="Festive Gift & Glam campaign flyer with QR codes for the public angel tree and donations" width={1080} height={1350} loading="lazy"/></a></div>}
    <div><h2>{heading}</h2><p>{blurb}</p>
      <p className="share-message">{shareText}</p>
      <div className="acts"><button className="btn green" onClick={share}>Share the campaign</button><button className="btn ghost sm" onClick={()=>copy(url,"Public campaign link")}>Copy link</button><button className="btn ghost sm" onClick={()=>copy(shareText,"Campaign message")}>Copy message</button><a className="btn gold sm" href={CAMPAIGN_FLYER} download="GiftAndGlam2026.png">Download QR flyer</a></div>
      <p className="muted" style={{marginTop:10,fontSize:".82rem"}}>{flyer?"The flyer links to the public tree and Donations page.":"Anyone with the link can see the public page."}</p><p role="status" className="muted">{message}</p>
    </div>
  </section>;
}
