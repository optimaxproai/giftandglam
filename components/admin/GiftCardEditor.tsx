"use client";
import type { GiftCard } from "@/lib/giftCards";
import type { RowGift } from "@/lib/giftItems";
import GiftCheck from "./GiftCheck";

export default function GiftCardEditor({ cards, onChange, disabled, gifts, onToggle }: { cards: GiftCard[]; onChange: (cards: GiftCard[], gifts?: (RowGift | null)[]) => void; disabled?: boolean; gifts?: (RowGift | null)[]; onToggle?: (index: number, checked: boolean) => void }) {
  const tracked = !!gifts;
  const giftAt = (i: number) => gifts?.[i] ?? null;
  const keep = () => (tracked ? cards.map((_, i) => giftAt(i)) : undefined);
  function update(index: number, patch: Partial<GiftCard>) {
    onChange(cards.map((card, i) => i === index ? { ...card, ...patch } : card), keep());
  }
  return (
    <div className="field item-list-editor" role="group" aria-label="Gift cards">
      <div className="item-editor-header">
        <span className="lbl">Gift cards (optional)</span>
        <button type="button" className="item-add" disabled={disabled || cards.length >= 40} onClick={() => onChange([...cards, { store: "", amount: 25 }], tracked ? [...cards.map((_, i) => giftAt(i)), null] : undefined)}>+ Add gift card</button>
      </div>
      {tracked && cards.length > 0 && <div className="item-colh card" aria-hidden="true"><span /><span /><span>Bought</span></div>}
      {cards.map((card, i) => (
        <div className={`gift-card-row${tracked ? " has-check" : ""}`} key={i}>
          <div className={tracked ? "item-field" : "item-field plain"}>
            <input aria-label={`Gift card ${i + 1} store`} placeholder="Store" maxLength={80} value={card.store} disabled={disabled} onChange={(e) => update(i, { store: e.target.value })} />
            <button type="button" className="item-remove" disabled={disabled} aria-label={`Remove gift card ${i + 1}`} onClick={() => onChange(cards.filter((_, index) => index !== i), tracked ? cards.map((_, k) => giftAt(k)).filter((_, k) => k !== i) : undefined)}><span aria-hidden="true">×</span></button>
          </div>
          <input aria-label={`Gift card ${i + 1} amount in dollars`} type="number" placeholder="$" min={5} max={200} value={card.amount || ""} disabled={disabled} onChange={(e) => update(i, { amount: Number(e.target.value) })} />
          {tracked && <GiftCheck gift={giftAt(i)} name={card.store ? `${card.store} gift card` : "gift card"} disabled={disabled} onToggle={(on) => onToggle?.(i, on)} />}
        </div>
      ))}
    </div>
  );
}
