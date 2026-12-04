"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SearchHit, SearchKind, SearchResult } from "@/lib/adminSearch";

const TABS: [SearchKind | "all", string][] = [["all", "All"], ["family", "Families"], ["child", "Children"], ["sponsor", "Sponsors"], ["donation", "Donations"], ["page", "Pages"]];
const GROUP: Record<SearchKind, string> = { family: "Families", child: "Children", sponsor: "Sponsors", donation: "Donations", page: "Pages & actions" };
const ICON: Record<SearchKind, string> = { family: "👪", child: "🎄", sponsor: "🎁", donation: "💝", page: "🧭" };
const QUICK: SearchHit[] = [
  { kind: "page", title: "Add a family", sub: "Action · enter a new household", href: "/admin/households/new" },
  { kind: "page", title: "Print Gift Labels", sub: "Page · label sheets and designs", href: "/admin/print" },
  { kind: "page", title: "Settings", sub: "Page · password, tree on/off, reset", href: "/admin/settings?tab=account" },
];

function Mark({ text, q }: { text: string; q: string }) {
  const words = q.split(/\s+/).filter((w) => w.length > 0).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return <>{text}</>;
  return <>{text.split(new RegExp(`(${words.join("|")})`, "ig")).map((p, i) => i % 2 ? <mark key={i}>{p}</mark> : p)}</>;
}

/** Overview search for organizers: types ahead, groups results, and opens the record you click. */
export default function AdminSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<SearchKind | "all">("all");
  const [res, setRes] = useState<SearchResult | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [sel, setSel] = useState(0);
  const box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setRes(null); setState("idle"); return; }
    setState("loading");
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`/api/admin/search?q=${encodeURIComponent(t)}`, { signal: ctl.signal });
        if (!r.ok) throw new Error();
        setRes(await r.json()); setState("idle"); setSel(0);
      } catch (e) { if ((e as Error).name !== "AbortError") setState("error"); }
    }, 200);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q]);

  useEffect(() => {
    const click = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (e.key === "/" && !(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) && !el?.isContentEditable) { e.preventDefault(); input.current?.focus(); }
    };
    document.addEventListener("mousedown", click); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", click); document.removeEventListener("keydown", key); };
  }, []);

  const typed = q.trim().length >= 2;
  const hits = typed ? (res?.hits || []).filter((h) => tab === "all" || h.kind === tab) : QUICK;
  const go = (h: SearchHit) => { setOpen(false); router.push(h.href); };
  let last = "";

  return (
    <div className="asearch" ref={box}>
      <div className="asearch-bar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input ref={input} type="search" value={q} autoComplete="off" role="combobox" aria-expanded={open} aria-controls="asearch-list" aria-label="Search the organizer dashboard"
          placeholder="Search families, children, sponsors, donations, or any page or action…"
          onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setTab("all"); setOpen(true); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
            else if (e.key === "Enter" && hits[sel]) { e.preventDefault(); go(hits[sel]); }
            else if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
          }} />
        {q ? <button type="button" className="asearch-x" aria-label="Clear search" onClick={() => { setQ(""); input.current?.focus(); }}>✕</button> : <span className="asearch-kbd" aria-hidden="true">/</span>}
      </div>
      {open && (
        <div className="asearch-panel" id="asearch-list" role="listbox">
          {typed && <div className="asearch-tabs">{TABS.map(([k, l]) => <button key={k} type="button" className={k === tab ? "on" : ""} onClick={() => { setTab(k); setSel(0); }}>{l}{res ? <em>{res.counts[k]}</em> : null}</button>)}</div>}
          <div className="asearch-res">
            {!typed && <div className="asearch-grp">Jump to</div>}
            {typed && state === "error" && <div className="asearch-empty">Search isn’t available right now. Please try again.</div>}
            {typed && state === "loading" && !res && <div className="asearch-empty">Searching…</div>}
            {typed && res && state !== "error" && !hits.length && <div className="asearch-empty"><b>No matches for “{q.trim()}”</b><br />Try a first or last name, an angel code like G26-008, an email, a wish, or a page name.</div>}
            {hits.map((h, i) => {
              const head = typed && h.kind !== last ? <div className="asearch-grp">{GROUP[h.kind]}</div> : null; last = h.kind;
              return <div key={h.href + h.title + i}>{head}
                <button type="button" role="option" aria-selected={i === sel} className={`asearch-row${i === sel ? " sel" : ""}`} onMouseEnter={() => setSel(i)} onClick={() => go(h)}>
                  <span className={`asearch-ic k-${h.kind}`} aria-hidden="true">{ICON[h.kind]}</span>
                  <span className="asearch-tx"><b><Mark text={h.title} q={typed ? q : ""} /></b><small><Mark text={h.sub} q={typed ? q : ""} /></small></span>
                  {h.badge && <span className={`asearch-pill ${h.tone || ""}`}>{h.badge}</span>}
                  <span className="asearch-go" aria-hidden="true">→</span>
                </button></div>;
            })}
          </div>
          <div className="asearch-foot"><span>↑ ↓ to move · Enter to open · Esc to close</span><span>Only signed-in organizers can search.</span></div>
        </div>
      )}
    </div>
  );
}
