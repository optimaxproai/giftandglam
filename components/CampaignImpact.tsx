import type { CampaignImpact as Totals } from "@/lib/campaignImpact";

export default function CampaignImpact({ totals, year = 2026, childWord = "Angel", christmas = true }: { totals: Totals; year?: number; childWord?: string; christmas?: boolean }) {
  const metrics = [[`${childWord}s sponsored`,totals.sponsored],["Children given gifts",totals.childrenGiven],["Families supported",totals.familiesSupported],["Gifts received",totals.received],["Volunteer offers",totals.volunteerOffers]] as const;
  return <section className="campaign-impact panel" aria-labelledby="impact-heading">
    <h2 id="impact-heading">Our <span className="numeric-text">{year}</span> Impact</h2>
    <p className="muted">{christmas?"Together, we are making Christmas brighter.":"Together, we are making a difference."} Updated as organizers record progress.</p>
    <div className="impact-metrics">{metrics.map(([label,count])=><div key={label} className="kpi"><small>{label}</small><b>{count}</b></div>)}</div>
    <p className="muted" style={{fontSize:".8rem",marginTop:12}}>Families supported counts families with a recorded gift handoff. Volunteer offers are expressions of interest, not confirmed event attendance.</p>
  </section>;
}
