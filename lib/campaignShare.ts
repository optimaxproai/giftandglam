/** The public campaign URL, never a donor's private URL or a review deployment. */
export const CAMPAIGN_URL = "https://giftandglam.optimaxproai.com";
export const CAMPAIGN_FLYER = "/gift-and-glam-share-2026.png";
export const CAMPAIGN_SHARE_MESSAGE = `Help make Christmas brighter for a child! Join Paradigm & Oh MyMy’s Gift & Glam 10th Annual Holiday Giving Celebration. Choose an angel or explore ways to give. Return gifts unwrapped by December 10. ${CAMPAIGN_URL}`;
export const campaignShareText = () => `Share the joy!\n${CAMPAIGN_SHARE_MESSAGE}\n\nDownload the public QR-code campaign flyer: ${CAMPAIGN_URL}${CAMPAIGN_FLYER}`;

/** The public address people are asked to share. Each deployment sets NEXT_PUBLIC_SITE_URL; the original drive's address is the fallback. */
export const campaignUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || CAMPAIGN_URL).replace(/\/$/, "");
/** A share message written from the organization's own settings, so no other customer ever sees the original drive's words. */
export function shareMessageFor(c: { organization: string; heroHeadline: string; name: string; childWord: string }, dueLabel: string, url = campaignUrl()) {
  return `${c.heroHeadline} Join ${c.organization || c.name}. Choose ${/^[aeiou]/i.test(c.childWord) ? "an" : "a"} ${c.childWord.toLowerCase()} or explore ways to give. Return gifts unwrapped by ${dueLabel}. ${url}`;
}
