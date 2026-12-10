"use client";
/* eslint-disable @next/next/no-img-element */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Ornament } from "../Ornament";
import ItemListEditor, { cleanListItems } from "./ItemListEditor";
import SizeField from "./SizeField";
import GiftCardEditor from "./GiftCardEditor";
import { cleanGiftCards, type GiftCard } from "@/lib/giftCards";
import { rowGifts, type GiftItem, type GiftRename, type RowGift, type RowGifts } from "@/lib/giftItems";
import { AGE_HINT, ageInputValue, parseAgeInput } from "@/lib/age";
import IntakeFields from "./IntakeFields";
import { activeFields, type IntakeConfig } from "@/lib/intake";

export type EditChild = {
  id: string;
  fullName: string;
  age: number | null;
  ageMonths?: number | null;
  gender: string | null;
  tops: string;
  coatSize: string;
  bottoms: string;
  shoes: string;
  wants: string[];
  needs: string[];
  faves: string[];
  favColor: string;
  giftCards: GiftCard[];
  photo: boolean;
  photoPublic: boolean;
  approved: boolean;
  notes: string;
  /** Extra intake answers by field id (favorite color is separate). */
  extra: Record<string, string>;
};
export type EditFamily = { parentName: string; phone: string; email: string; story: string; extra: Record<string, string> };

async function post(body: unknown): Promise<string | null> {
  const res = await fetch("/api/admin/child", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (res.ok) return null;
  return (await res.json().catch(() => ({}))).error || "Couldn't save";
}
export default function ChildEditor({ child, family, intake, gifts }: { child: EditChild; family: EditFamily; intake: IntakeConfig; /** This child's active gift records, for the Purchased checkboxes. */ gifts: GiftItem[] }) {
  const childFields = activeFields(intake, "child"), familyFields = activeFields(intake, "family");
  const router = useRouter();
  const [c, setC] = useState(child);
  const [f, setF] = useState(family);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [ageIn, setAgeIn] = useState(ageInputValue(child.age, child.ageMonths));
  const [busy, setBusy] = useState(false);
  const [ver, setVer] = useState(0);
  const set = (p: Partial<typeof c>) => setC((x) => ({ ...x, ...p }));
  // The saved gift behind each row. Rows added or renamed since the last save have none until saved.
  const [rg, setRg] = useState<RowGifts>(() => rowGifts({ needs: child.needs, wants: child.wants, cards: child.giftCards }, gifts));
  const latest = useRef(c);
  latest.current = c;
  const awaitSaved = useRef(false);
  useEffect(() => {
    if (!awaitSaved.current) return;
    awaitSaved.current = false;
    const x = latest.current;
    setRg(rowGifts({ needs: x.needs, wants: x.wants, cards: x.giftCards }, gifts));
  }, [gifts]);

  async function tick(list: keyof RowGifts, index: number, on: boolean) {
    const g = rg[list][index];
    if (!g) return;
    const apply = (source: RowGift["purchase_source"]) => setRg((r) => ({ ...r, [list]: r[list].map((x, i) => (i === index && x ? { ...x, purchase_source: source } : x)) }));
    apply(on ? "sponsor" : null);
    const res = await fetch("/api/admin/gifts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemId: g.id, action: "purchase", source: on ? "sponsor" : null }) });
    if (res.ok) return setMsg({ ok: true, t: `Saved: “${g.label}” marked ${on ? "bought" : "not bought"}.` });
    apply(g.purchase_source);
    setMsg({ ok: false, t: (await res.json().catch(() => ({}))).error || "That tick didn't save. Try again." });
  }

  /** Gifts whose name changed and that already have tracking: the server copies it to the renamed record. */
  function renames(): GiftRename[] {
    const out: GiftRename[] = [];
    const add = (g: RowGift | null | undefined, label: string, amount: number | null) => {
      const l = label.trim();
      if (g && l && (g.label !== l || g.amount !== amount) && (g.purchase_source || g.received || g.donation_assigned)) out.push({ fromItemId: g.id, kind: g.kind, label: l, amount });
    };
    c.needs.forEach((t, i) => add(rg.needs[i], t, null));
    c.wants.forEach((t, i) => add(rg.wants[i], t, null));
    c.giftCards.forEach((card, i) => add(rg.cards[i], card.store, card.amount));
    return out;
  }

  async function save() {
    const a = parseAgeInput(ageIn);
    if (!a.ok) { setMsg({ ok: false, t: a.error }); return; }
    const ageChanged = a.age !== (child.age ?? null) || a.months !== (child.ageMonths ?? null);
    setBusy(true);
    setMsg(null);
    const err = await post({
      action: "update",
      id: child.id,
      renames: renames(),
      patch: {
        full_name: c.fullName,
        age: ageChanged ? a.age : undefined,
        ageMonths: ageChanged ? a.months : undefined,
        gender: c.gender || null,
        tops: c.tops || null,
        coat_size: c.coatSize || null,
        bottoms: c.bottoms || null,
        shoes: c.shoes || null,
        wants: cleanListItems(c.wants),
        needs: cleanListItems(c.needs),
        faves: cleanListItems(c.faves),
        fav_color: c.favColor || null,
        gift_cards: cleanGiftCards(c.giftCards),
        organizer_notes: c.notes || null,
        extra: Object.fromEntries(childFields.filter((x) => x.id !== "favColor").map((x) => [x.id, c.extra[x.id] || ""])),
      },
      family: { parent_name: f.parentName, phone: f.phone || null, email: f.email || null, story: f.story || null, extra: Object.fromEntries(familyFields.map((x) => [x.id, f.extra[x.id] || ""])) },
    });
    setBusy(false);
    setMsg(err ? { ok: false, t: err } : { ok: true, t: "Saved." });
    if (!err) {
      // Keep each row's tracking while the page reloads the new records.
      setRg((r) => ({ needs: r.needs.filter((_, i) => c.needs[i]?.trim()), wants: r.wants.filter((_, i) => c.wants[i]?.trim()), cards: r.cards.filter((_, i) => c.giftCards[i]?.store.trim()) }));
      setC((x) => ({ ...x, needs: cleanListItems(x.needs), wants: cleanListItems(x.wants), giftCards: cleanGiftCards(x.giftCards) }));
      awaitSaved.current = true;
      router.refresh();
    }
  }

  async function newPhoto(file: File) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * s);
    cv.height = Math.round(bmp.height * s);
    cv.getContext("2d")!.drawImage(bmp, 0, 0, cv.width, cv.height);
    const err = await post({ action: "photo", id: child.id, dataUrl: cv.toDataURL("image/jpeg", 0.82) });
    if (err) return setMsg({ ok: false, t: err });
    set({ photo: true });
    setVer((v) => v + 1);
    router.refresh();
  }

  async function removePhoto() {
    const err = await post({ action: "photo", id: child.id, dataUrl: null });
    if (err) return setMsg({ ok: false, t: err });
    set({ photo: false, photoPublic: false });
    router.refresh();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
          {c.photo ? <img key={ver} src={`/api/photo/${child.id}?v=${ver}`} alt={`Photo of ${child.fullName}`} style={{ width: 132, height: 132, borderRadius: "50%", objectFit: "cover", border: "5px solid var(--gold)" }} /> : <Ornament id={child.id} name={c.fullName || "?"} photo={false} big />}
          <div className="acts">
            <label className="btn ghost sm" style={{ cursor: "pointer" }}>{c.photo ? "Replace photo" : "Add photo"}<input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && newPhoto(e.target.files[0])} /></label>
            {c.photo && <button className="btn ghost sm" onClick={removePhoto}>Remove photo</button>}
          </div>
        </div>
        <p className="muted" style={{ fontSize: ".85rem", marginBottom: 10 }}>Photos are only ever shown to organizers. Decisions and publishing are on the family page.</p>
        <div className="three aligned-fields">
          <div className="field"><label className="lbl" htmlFor="fn">Full name (private)</label><input id="fn" value={c.fullName} onChange={(e) => set({ fullName: e.target.value })} /></div>
          <div className="field"><label className="lbl" htmlFor="ag">Age</label><input id="ag" value={ageIn} onChange={(e) => setAgeIn(e.target.value)} placeholder={AGE_HINT} /></div>
          <div className="field"><label className="lbl" htmlFor="gd">Gender</label><select id="gd" value={c.gender || ""} onChange={(e) => set({ gender: e.target.value })}><option value="">Not stated</option><option>Girl</option><option>Boy</option><option>Other</option></select></div>
        </div>
        <div className="size-fields aligned-fields">
          <SizeField kind="shirt" value={c.tops} onChange={(tops) => set({ tops })} />
          <SizeField kind="coat" value={c.coatSize} onChange={(coatSize) => set({ coatSize })} />
          <SizeField kind="pants" value={c.bottoms} onChange={(bottoms) => set({ bottoms })} />
          <SizeField kind="shoes" value={c.shoes} onChange={(shoes) => set({ shoes })} />
        </div>
        <div className="two child-gift-fields">
          <ItemListEditor kind="wants" items={c.wants} gifts={rg.wants} onToggle={(i, on) => tick("wants", i, on)} onChange={(wants, g) => { set({ wants }); if (g) setRg((r) => ({ ...r, wants: g })); }} disabled={busy} />
          <ItemListEditor kind="needs" items={c.needs} gifts={rg.needs} onToggle={(i, on) => tick("needs", i, on)} onChange={(needs, g) => { set({ needs }); if (g) setRg((r) => ({ ...r, needs: g })); }} disabled={busy} />
          <ItemListEditor kind="interests" items={c.faves} onChange={(faves) => set({ faves })} disabled={busy} />
          <GiftCardEditor cards={c.giftCards} gifts={rg.cards} onToggle={(i, on) => tick("cards", i, on)} onChange={(giftCards, g) => { set({ giftCards }); if (g) setRg((r) => ({ ...r, cards: g })); }} disabled={busy} />
        </div>
        <IntakeFields fields={childFields} values={{ ...c.extra, favColor: c.favColor }} onChange={(id, v) => (id === "favColor" ? set({ favColor: v }) : set({ extra: { ...c.extra, [id]: v } }))} idPrefix="cx" disabled={busy} />
      </div>

      <div className="panel private">
        <h3 style={{ marginBottom: 10 }}>Parent or guardian</h3>
        <div className="three aligned-fields">
          <div className="field"><label className="lbl" htmlFor="pn">Name</label><input id="pn" value={f.parentName} onChange={(e) => setF({ ...f, parentName: e.target.value })} /></div>
          <div className="field"><label className="lbl" htmlFor="pp">Phone</label><input id="pp" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div className="field"><label className="lbl" htmlFor="pe">Email</label><input id="pe" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        </div>
        <div className="field"><label className="lbl" htmlFor="st">Their story</label><textarea id="st" style={{ minHeight: 70 }} value={f.story} onChange={(e) => setF({ ...f, story: e.target.value })} /></div>
        <div className="field"><label className="lbl" htmlFor="nt">Organizer notes</label><textarea id="nt" style={{ minHeight: 60 }} value={c.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
      </div>

      {msg && <div className={msg.ok ? "ok" : "err"} role="status">{msg.t}</div>}
      <div><button className="btn" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div>
    </div>
  );
}
