import { ageShort } from "@/lib/age";
import Link from "next/link";
import { SiteShell } from "@/components/Festive";
import ResetCampaign from "@/components/admin/ResetCampaign";
import TreeToggle from "@/components/admin/TreeToggle";
import { requireStaff } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { ageFlag, DECISION_LABEL, DECISION_PILL, type HouseholdState } from "@/lib/campaign/rules";
import { reviewMode } from "@/lib/mode";
import EditPencil from "@/components/EditPencil";
import { SortLinkTh } from "@/components/SortHeader";
import { parseSort, sortRows, type SortKey } from "@/lib/sorting";

export const dynamic = "force-dynamic";

const TABS: [string, string][] = [["review", "Needs review"], ["waiting", "Waiting on family"], ["decided", "Decided"], ["set_aside", "Set aside"], ["", "All"]];
const FLAG: Record<string, string> = { missing: "age missing", uncertain: "age unclear", over_age: "over age" };

export default async function Households({ searchParams }: { searchParams: { state?: string; q?: string; sort?: string; dir?: string } }) {
  await requireStaff("families");
  const c = await getCampaign();
  const [all, s] = await Promise.all([c.households(), c.summary()]);
  const state = (["review", "waiting", "decided", "set_aside"].includes(searchParams.state || "") ? searchParams.state : "") as HouseholdState | "";
  const query = typeof searchParams.q === "string" ? searchParams.q.trim().slice(0, 200) : "";
  const list = all.filter((h) => (!state || h.state === state) && (!query || [h.family.parent_name, h.family.phone, h.family.email, ...h.children.flatMap((k) => [k.full_name, k.angel_code])].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase())));
  const maxAge = s.settings.maxAge;
  // Sorting moves whole families. Child and Flags are per child, so they are not sortable columns.
  const STATE_RANK: Record<string, number> = { review: 0, waiting: 1, decided: 2, set_aside: 3 };
  const COLS: Record<string, (h: (typeof all)[number]) => SortKey> = {
    parent: (h) => h.family.parent_name,
    contact: (h) => h.family.phone || h.family.email,
    decision: (h) => STATE_RANK[h.state] ?? 9,
    tree: (h) => h.children.filter((k) => k.approved).length,
  };
  const sort = parseSort(searchParams.sort, searchParams.dir, Object.keys(COLS));
  const rows = sort ? sortRows(list, COLS[sort.by], sort.dir) : list;
  const keep = { ...(state ? { state } : {}), ...(query ? { q: query } : {}) };
  const sh = (id: string, label: string, title?: string) => <SortLinkTh id={id} base="/admin/households" params={keep} current={sort} title={title}>{label}</SortLinkTh>;

  return (
    <SiteShell admin>
      <div className="page-h">
        <h2>Families</h2>
        <div className="acts">{reviewMode() && <ResetCampaign />}<Link className="btn" href="/admin/households/new">+ Add a family</Link></div>
      </div>
      <p className="muted" style={{ marginBottom: 16 }}>Enter each printed email as one family, record a decision for every child, then publish approved angels.</p>
      <nav className="tabs" aria-label="Filter">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/admin/households?${new URLSearchParams({ ...(k ? { state: k } : {}), ...(query ? { q: query } : {}), ...(sort ? { sort: sort.by, dir: sort.dir } : {}) })}`} style={state === k ? { color: "var(--ink)", borderBottomColor: "var(--cran)" } : undefined}>
            {label}{k ? ` (${s.households[k as HouseholdState]})` : ` (${all.length})`}
          </Link>
        ))}
      </nav>
      <form className="toolbar" action="/admin/households" method="get" style={{ margin: "12px 0" }}>
        {state && <input type="hidden" name="state" value={state} />}
        {sort && <><input type="hidden" name="sort" value={sort.by} /><input type="hidden" name="dir" value={sort.dir} /></>}
        <input type="search" aria-label="Search families" name="q" placeholder="Search parent, child, angel code, phone or email" defaultValue={query} maxLength={200} />
        <button className="btn sm" type="submit">Search</button>
        {query && <Link className="btn sm ghost" href={state ? `/admin/households?state=${state}` : "/admin/households"}>Clear</Link>}
      </form>
      {list.length === 0 ? (
        <div className="empty"><h3>Nothing here</h3><p>{all.length ? "No families in this view." : "Enter the first family from a printed email."}</p></div>
      ) : (
        <div className="tw">
          <table>
            <thead><tr>{sh("parent", "Parent or guardian")}{sh("contact", "Contact")}<th>Child</th>{sh("decision", "Decision", "Sorts families by where they are in review")}<th>Flags</th>{sh("tree", "On the tree", "Sorts families by how many angels are on the tree")}</tr></thead>
            <tbody>
              {rows.map((h) => h.children.map((k, i) => {
                const f = ageFlag(k, maxAge);
                return (
                  <tr key={k.id} className={i === 0 ? "fam-first" : undefined}>
                    {i === 0 && (
                      <>
                        <td rowSpan={h.children.length}><Link href={`/admin/households/${h.family.id}`}><b>{h.family.parent_name}</b></Link><EditPencil href={`/admin/households/${h.family.id}`} label={`Edit ${h.family.parent_name}`} /></td>
                        <td rowSpan={h.children.length}>{h.family.phone || "—"}<br /><span className="muted">{h.family.email || ""}</span></td>
                      </>
                    )}
                    <td>{k.first_name} <span className="muted">({k.age == null ? "no age" : ageShort(k.age, k.age_months)})</span></td>
                    <td><span className={`pill ${DECISION_PILL[k.decision]}`}>{DECISION_LABEL[k.decision]}</span></td>
                    <td>
                      {f && k.decision !== "set_aside" ? <span className="pill late">{FLAG[f]}</span> : <span className="muted">—</span>}
                      {k.decision === "set_aside" && k.decision_reason && <div className="muted" style={{ fontSize: ".8rem" }}>{k.decision_reason}</div>}
                    </td>
                    <td><TreeToggle childId={k.id} on={k.approved} canPublish={k.decision === "approved" && !!k.angel_code} /></td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      )}
    </SiteShell>
  );
}
