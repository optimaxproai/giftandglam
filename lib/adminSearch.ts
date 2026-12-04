import { ageShort } from "./age";
import type { ChildRow } from "./types";
import { STATUS_LABEL } from "./types";
import { onTree } from "./child";
import { DECISION_LABEL } from "./campaign/rules";
import { DONATION_PURPOSES, type DonationOffer } from "./donations";

export type SearchKind = "family" | "child" | "sponsor" | "donation" | "page";
export type SearchHit = { kind: SearchKind; title: string; sub: string; badge?: string; tone?: "warn" | "gold" | ""; href: string };
export type SearchResult = { q: string; counts: Record<SearchKind | "all", number>; hits: SearchHit[] };

const PAGES: { title: string; sub: string; href: string; words: string }[] = [
  { title: "Drive overview", sub: "Page · totals and what needs you", href: "/admin", words: "overview home dashboard totals kpi" },
  { title: "Add a family", sub: "Action · enter a new household", href: "/admin/households/new", words: "new household application enter create" },
  { title: "Families", sub: "Page · review and decide on households", href: "/admin/households", words: "households review approve decide age limit queue" },
  { title: "Children & Gifts", sub: "Page · every child, filters, gift receipt", href: "/admin/children", words: "angels tree children gifts received check in" },
  { title: "By Gift", sub: "Page · gifts requested, bought and received", href: "/admin/children?view=gift", words: "gift items needs wants gift cards received purchased" },
  { title: "Sponsors & Donations", sub: "Page · sponsors and their contact details", href: "/admin/sponsors", words: "sponsors donors contact email phone adopted" },
  { title: "Donation offers", sub: "Page · gift card, funds and party offers", href: "/admin/sponsors?tab=donations", words: "donations offers gift card paypal zelle cash app money" },
  { title: "Import Applications", sub: "Page · upload a CSV or paste applications", href: "/admin/import", words: "csv upload paste applications parse intake" },
  { title: "Print Gift Labels", sub: "Page · label sheets, designs, Avery stocks", href: "/admin/print", words: "labels print avery cardstock designs stickers bags" },
  { title: "Settings", sub: "Page · password, age limit, tree on/off, reset", href: "/admin/settings?tab=account", words: "account password email age limit tree show hide reset campaign notifications" },
  { title: "Show or hide the public tree", sub: "Setting · Settings or any child page", href: "/admin/settings?tab=account", words: "tree toggle on off public visible hide" },
  { title: "Public angel tree", sub: "Page · what sponsors see", href: "/", words: "home public site sponsors view" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
const digits = (s: string) => s.replace(/\D/g, "");

/** True when every word of the query appears somewhere in the text (phone numbers compare digits only). */
function matches(q: string, text: string): boolean {
  const hay = norm(text), hayDigits = digits(text);
  return q.split(/\s+/).filter(Boolean).every((w) => hay.includes(w) || (digits(w).length >= 3 && digits(w) === w.replace(/[^\d]/g, "") && hayDigits.includes(digits(w))));
}

const LIMIT = 8;

/**
 * Organizer-only search over everything the dashboard holds. Call ONLY after confirming the caller is an
 * organizer: results include children's names and sponsor/family contact details.
 */
export function searchAdmin(rawQ: string, data: { children: ChildRow[]; offers: DonationOffer[] }): SearchResult {
  const q = norm(rawQ.trim()).slice(0, 80);
  const counts = { all: 0, family: 0, child: 0, sponsor: 0, donation: 0, page: 0 } as SearchResult["counts"];
  if (q.length < 2) return { q, counts, hits: [] };
  const buckets: Record<SearchKind, SearchHit[]> = { family: [], child: [], sponsor: [], donation: [], page: [] };
  const add = (hit: SearchHit) => { counts[hit.kind]++; counts.all++; if (buckets[hit.kind].length < LIMIT) buckets[hit.kind].push(hit); };

  const families = new Map<string, ChildRow[]>();
  const sponsors = new Map<string, ChildRow[]>();
  for (const c of data.children) {
    families.set(c.family_id, [...(families.get(c.family_id) || []), c]);
    if (c.sponsor) sponsors.set(c.sponsor.id, [...(sponsors.get(c.sponsor.id) || []), c]);
  }

  for (const kids of Array.from(families.values())) {
    const f = kids[0].family; if (!f) continue;
    const text = [f.parent_name, f.phone, f.email, ...kids.flatMap((k) => [k.full_name, k.angel_code])].filter(Boolean).join(" ");
    if (!matches(q, text)) continue;
    const contact = /[@\d]/.test(q) ? [f.phone, f.email].filter((v): v is string => !!v && matches(q, v)) : [];
    add({ kind: "family", title: f.parent_name, sub: [`${kids.length} child${kids.length === 1 ? "" : "ren"}`, kids.map((k) => k.angel_code).filter(Boolean).join(", "), ...contact].filter(Boolean).join(" · "), href: `/admin/households/${f.id}` });
  }

  for (const c of data.children) {
    const text = [c.full_name, c.first_name, c.angel_code, c.family?.parent_name, c.sponsor?.name, c.sponsor?.email, ...c.wants, ...c.needs, ...c.faves].filter(Boolean).join(" ");
    if (!matches(q, text)) continue;
    const wish = [...c.needs, ...c.wants].filter((w) => matches(q, w)).slice(0, 2);
    const badge = onTree(c) ? STATUS_LABEL[c.status] : DECISION_LABEL[c.decision];
    add({ kind: "child", title: `${c.first_name}${c.angel_code ? ` · ${c.angel_code}` : ""}`, sub: [ageShort(c.age, c.age_months), c.gender || "", c.family ? `Family: ${c.family.parent_name}` : "", wish.length ? `Wants: ${wish.join(", ")}` : ""].filter(Boolean).join(" · "), badge, tone: c.status === "available" ? "" : "gold", href: `/admin/children/${c.id}` });
  }

  for (const kids of Array.from(sponsors.values())) {
    const s = kids[0].sponsor; if (!s) continue;
    if (!matches(q, [s.name, s.email, s.phone, ...kids.map((k) => k.angel_code)].filter(Boolean).join(" "))) continue;
    add({ kind: "sponsor", title: s.name, sub: [s.email, `adopted ${kids.map((k) => k.angel_code).filter(Boolean).join(", ")}`].join(" · "), badge: `${kids.length} angel${kids.length === 1 ? "" : "s"}`, tone: "gold", href: `/admin/children/${kids[0].id}` });
  }

  for (const o of data.offers) {
    if (!matches(q, [o.name, o.email, o.details, DONATION_PURPOSES[o.purpose], o.status].filter(Boolean).join(" "))) continue;
    add({ kind: "donation", title: `${DONATION_PURPOSES[o.purpose]} · ${o.name}`, sub: [o.email, o.method || "", new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" })].filter(Boolean).join(" · "), badge: o.status[0].toUpperCase() + o.status.slice(1), tone: o.status === "pending" ? "warn" : "", href: "/admin/sponsors?tab=donations" });
  }

  for (const p of PAGES) if (matches(q, `${p.title} ${p.words}`)) add({ kind: "page", title: p.title, sub: p.sub, href: p.href });

  const order: SearchKind[] = ["family", "child", "sponsor", "donation", "page"];
  return { q, counts, hits: order.flatMap((k) => buckets[k]) };
}
