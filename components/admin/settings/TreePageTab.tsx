"use client";
import ListEditor from "./ListEditor";
import type { CampaignConfig } from "@/lib/campaignConfig";
import { DEFAULT_PAGE, type PageConfig, type PageShow } from "@/lib/campaignPage";

const SECTIONS: [keyof PageShow, string, string][] = [
  ["banner", "Banner", "The wide picture across the top (upload under Design & artwork)."],
  ["logo", "Logo", "Your logo above the headline (upload under Design & artwork)."],
  ["eventLines", "Event lines", "The two lines above the headline."],
  ["intro", "Introduction", "The paragraphs under the headline."],
  ["info", "How it works box", "The box with the short explanation."],
  ["infoFacts", "Key dates in that box", "Drop-off deadline, celebration date and drop-off location."],
  ["finder", "Find a child", "Search and filters."],
  ["scoreboard", "Progress", "How many still need a sponsor, with the progress bar."],
  ["ways", "Ways to help", "The list of ways to give."],
  ["waysButton", "Ways to help button", "The gold button under that list."],
  ["tree", "The tree itself", "The ornaments, details panel and message box. Turn off only if you want a text-only page."],
  ["legend", "Color legend", "Boys, girls, other, sponsored."],
  ["giftMessage", "Rotating message box", "The gift box that cycles through your messages."],
  ["steps", "How to participate", "The numbered steps at the bottom of the tree."],
  ["thanks", "Thank-you line", "Your welcome message under the tree."],
  ["impact", "Impact numbers", "Sponsored, gifts received and so on."],
  ["share", "Share the joy", "The share card with the flyer."],
];

const TOKENS = "{child} {child_lc} {a_child} {a_child_lc} {due} {due_long} {event} {event_long} {min} {dropoff} {hours} {mailto} {ship_by} {org} {campaign} {greeting} {left} {total}";

export default function TreePageTab({ c, update, setSponsors }: { c: CampaignConfig; update: (fn: (p: PageConfig) => PageConfig) => void; setSponsors: (v: boolean) => void }) {
  const p = c.page;
  const text = (label: string, key: keyof PageConfig, max: number, hint?: string) => (
    <label className="field"><span className="lbl">{label}</span><input value={p[key] as string} maxLength={max} onChange={(e) => update((x) => ({ ...x, [key]: e.target.value }))} />{hint && <small>{hint}</small>}</label>
  );
  return (
    <>
      <section className="panel">
        <h3>What shows on The Tree page</h3>
        <p className="muted">Untick anything you don't want. The page rearranges itself. You can always bring a section back.</p>
        <div style={{ display: "grid", gap: 6, marginTop: 8, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
          {SECTIONS.map(([k, label, note]) => (
            <label key={k} className="check" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <input type="checkbox" checked={p.show[k]} onChange={(e) => update((x) => ({ ...x, show: { ...x.show, [k]: e.target.checked } }))} />
              <span><b>{label}</b><br /><small className="muted">{note}</small></span>
            </label>
          ))}
          <label className="check" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <input type="checkbox" checked={c.sponsors.showOnTree} onChange={(e) => setSponsors(e.target.checked)} />
            <span><b>Our Donors</b><br /><small className="muted">Donors marked “Show on The Tree page”, with logos.</small></span>
          </label>
        </div>
      </section>

      <section className="panel">
        <h3>Words at the top</h3>
        <div className="two aligned-fields">
          {text("Event line 1", "eventLine1", 120)}
          {text("Event line 2", "eventLine2", 120)}
        </div>
        <h4 style={{ margin: "12px 0 6px" }}>Introduction paragraphs</h4>
        <ListEditor items={p.intro} max={4} itemLabel="paragraph" addLabel="Add a paragraph" blank=""
          onChange={(intro) => update((x) => ({ ...x, intro }))}
          render={(t, _set, i) => <textarea aria-label={`Paragraph ${i + 1}`} value={t} maxLength={600} onChange={(e) => update((x) => ({ ...x, intro: x.intro.map((v, k) => (k === i ? e.target.value : v)) }))} />} />
        <label className="field" style={{ marginTop: 10 }}><span className="lbl">How it works box</span><textarea value={p.info} maxLength={600} onChange={(e) => update((x) => ({ ...x, info: e.target.value }))} /></label>
      </section>

      <section className="panel">
        <h3>Find, progress and tree headings</h3>
        <div className="two aligned-fields">
          {text("Find section heading", "finderTitle", 80)}
          {text("Find section hint", "finderHint", 160)}
          {text("Progress line", "scoreLine", 120, "Use {left} for how many still need a sponsor and {total} for all of them.")}
          {text("Tree heading", "treeTitle", 80)}
          {text("Line under the tree heading", "treeSubtitle", 160)}
          {text("Line shown before any child is added", "treeEmpty", 160)}
        </div>
      </section>

      <section className="panel">
        <h3>Ways to help</h3>
        <label className="field" style={{ maxWidth: 360 }}><span className="lbl">Heading</span><input value={p.waysTitle} maxLength={80} onChange={(e) => update((x) => ({ ...x, waysTitle: e.target.value }))} /></label>
        <ListEditor items={p.ways} max={8} itemLabel="way" addLabel="Add a way to help" blank={{ icon: "★", title: "", text: "" }}
          onChange={(ways) => update((x) => ({ ...x, ways }))}
          render={(w, set) => <div className="two aligned-fields" style={{ gridTemplateColumns: "70px 1fr 2fr" }}>
            <label className="field"><span className="lbl">Icon</span><input value={w.icon} maxLength={4} onChange={(e) => set({ icon: e.target.value })} /></label>
            <label className="field"><span className="lbl">Title</span><input value={w.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="field"><span className="lbl">Description</span><input value={w.text} maxLength={240} onChange={(e) => set({ text: e.target.value })} /></label>
          </div>} />
        <div className="two aligned-fields" style={{ marginTop: 10 }}>
          {text("Button label", "waysButton", 40)}
          {text("Button goes to", "waysUrl", 300, "Start with / for a page on this site (like /donate) or https:// for another site.")}
        </div>
      </section>

      <section className="panel">
        <h3>How to participate</h3>
        <label className="field" style={{ maxWidth: 360 }}><span className="lbl">Heading</span><input value={p.stepsTitle} maxLength={80} onChange={(e) => update((x) => ({ ...x, stepsTitle: e.target.value }))} /></label>
        <ListEditor items={p.steps} max={8} itemLabel="step" addLabel="Add a step" blank={{ title: "", note: "" }}
          onChange={(steps) => update((x) => ({ ...x, steps }))}
          render={(s, set) => <div className="two aligned-fields">
            <label className="field"><span className="lbl">Step</span><input value={s.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="field"><span className="lbl">Small note (optional)</span><input value={s.note} maxLength={80} onChange={(e) => set({ note: e.target.value })} /></label>
          </div>} />
      </section>

      <section className="panel">
        <h3>Rotating messages</h3>
        <p className="muted">These cycle in the gift box until a visitor searches or picks an ornament.</p>
        <ListEditor items={p.giftMessages} max={8} itemLabel="message" addLabel="Add a message" blank=""
          onChange={(giftMessages) => update((x) => ({ ...x, giftMessages }))}
          render={(t, _set, i) => <textarea aria-label={`Message ${i + 1}`} value={t} maxLength={400} onChange={(e) => update((x) => ({ ...x, giftMessages: x.giftMessages.map((v, k) => (k === i ? e.target.value : v)) }))} />} />
      </section>

      <section className="panel">
        <h3>Shortcuts you can type into any text above</h3>
        <p className="muted">They fill in the current words and dates, so the text stays right when you change them here.</p>
        <p><code style={{ whiteSpace: "normal" }}>{TOKENS}</code></p>
        <button type="button" className="btn ghost sm" onClick={() => { if (window.confirm("Put every word on this page back to the original 2026 wording? Your show/hide choices stay.")) update((x) => ({ ...DEFAULT_PAGE, show: x.show })); }}>Reset the words to the original</button>
      </section>
    </>
  );
}
