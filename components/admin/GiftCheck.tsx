"use client";
import type { RowGift } from "@/lib/giftItems";

/** The Purchased checkbox on a child's gift row. Empty = not yet, gold = sponsor says bought, green = received (locked). */
export default function GiftCheck({ gift, name, disabled, onToggle }: { gift: RowGift | null; name: string; disabled?: boolean; onToggle: (checked: boolean) => void }) {
  const received = !!gift?.received;
  const handled = !!gift && !received && (gift.donation_assigned || (!!gift.purchase_source && gift.purchase_source !== "sponsor"));
  const checked = received || handled || gift?.purchase_source === "sponsor";
  const locked = !gift || received || handled;
  const title = !gift ? "Save this child first, then you can mark it bought" : received ? "Received, locked" : gift.donation_assigned ? "Covered by a donation (change it on the Gifts list)" : gift.purchase_source === "organizer" ? "Organizer purchased (change it on the Gifts list)" : gift.purchase_source === "donation" ? "Donation purchased (change it on the Gifts list)" : checked ? "Sponsor says bought" : "Mark as bought by the sponsor";
  return (
    <label className="gift-check-cell" title={title}>
      <input type="checkbox" className={received ? "got" : handled ? "oth" : "sp"} aria-label={`Sponsor bought: ${name || "this gift"}`} checked={checked} disabled={disabled || locked} onChange={(e) => onToggle(e.target.checked)} />
    </label>
  );
}
