"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import GiftCheck from "./GiftCheck";
import type { RowGift } from "@/lib/giftItems";

/** Grow a one-line text box to fit its text, so long items wrap instead of being cut off. Never user-resizable. */
function fit(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 4}px`; // +4 = the 2px border top and bottom
}

const LISTS = {
  wants: { label: "Wants", item: "want", limit: 40 },
  needs: { label: "Needs", item: "need", limit: 40 },
  interests: { label: "Interests (up to 3)", item: "interest", limit: 3 },
} as const;

export function cleanListItems(items: string[]): string[] {
  return items.map((item) => item.trim()).filter(Boolean);
}

export default function ItemListEditor({ kind, items, onChange, disabled = false, gifts, onToggle }: {
  kind: keyof typeof LISTS;
  items: string[];
  /** The second argument is the matching gifts, kept in step with add / remove, only when `gifts` is given. */
  onChange: (items: string[], gifts?: (RowGift | null)[]) => void;
  disabled?: boolean;
  /** Child editor only: the saved gift behind each row, which adds the Purchased checkbox column. */
  gifts?: (RowGift | null)[];
  onToggle?: (index: number, checked: boolean) => void;
}) {
  const tracked = !!gifts;
  const giftAt = (i: number) => gifts?.[i] ?? null;
  const id = useId();
  const { label, item, limit } = LISTS[kind];
  const inputs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const addButton = useRef<HTMLButtonElement>(null);
  const focusAfterChange = useRef<number | null>(null);

  useLayoutEffect(() => { inputs.current.forEach(fit); });
  useEffect(() => {
    const onResize = () => inputs.current.forEach(fit);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const index = focusAfterChange.current;
    if (index === null) return;
    (inputs.current[index] ?? addButton.current)?.focus();
    focusAfterChange.current = null;
  }, [items.length]);

  return (
    <div className="field item-list-editor" role="group" aria-labelledby={id}>
      <div className="item-editor-header">
        <span className="lbl" id={id}>{label}</span>
        <button
          type="button"
          className="item-add"
          ref={addButton}
          disabled={disabled || items.length >= limit}
          onClick={() => {
            focusAfterChange.current = items.length;
            onChange([...items, ""], tracked ? [...items.map((_, i) => giftAt(i)), null] : undefined);
          }}
        >+ Add {item}</button>
      </div>
      {tracked && items.length > 0 && <div className="item-colh" aria-hidden="true"><span /><span>Bought</span></div>}
      {items.map((value, index) => (
        <div className={`item-row${tracked ? " has-check" : ""}`} key={index}>
          <div className={tracked ? "item-field" : "item-field plain"}>
          <textarea
            className="item-text"
            rows={1}
            ref={(input) => { inputs.current[index] = input; }}
            aria-label={`${item} ${index + 1}`}
            value={value}
            maxLength={200}
            disabled={disabled}
            onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
            onChange={(e) => onChange(items.map((current, i) => i === index ? e.target.value.replace(/\s*\n+\s*/g, " ") : current), tracked ? items.map((_, i) => giftAt(i)) : undefined)}
          />
          <button
            type="button"
            className="item-remove"
            aria-label={`Remove ${item} ${index + 1}`}
            disabled={disabled}
            onClick={() => {
              focusAfterChange.current = Math.min(index, items.length - 2);
              onChange(items.filter((_, i) => i !== index), tracked ? items.map((_, i) => giftAt(i)).filter((_, i) => i !== index) : undefined);
            }}
          ><span aria-hidden="true">×</span></button>
          </div>
          {tracked && <GiftCheck gift={giftAt(index)} name={value} disabled={disabled} onToggle={(on) => onToggle?.(index, on)} />}
        </div>
      ))}
    </div>
  );
}
