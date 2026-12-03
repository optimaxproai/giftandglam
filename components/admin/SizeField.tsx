"use client";
import { useId, useState } from "react";

type Kind = "shirt" | "coat" | "pants" | "shoes";
const sequence = (start: number, end: number, step = 1) => Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => String(start + step * i));
const letters = (...l: string[]) => l;
const infantToddler = [
  { label: "Infant", options: ["Preemie", "Newborn", "0–3 months", "3–6 months", "6–9 months", "9–12 months", "12–18 months", "18–24 months"] },
  { label: "Toddler", options: ["2T", "3T", "4T", "5T", "6T"] },
];
const youth = { label: "Youth", options: [...["4/5", "6/7", "8/10", "10/12", "12/14", "14/16", "16/18"].map((n) => `Youth ${n}`), ...["XXS", "XS", "S", "M", "L", "XL"].map((n) => `Youth ${n}`)] };
const junior = { label: "Adult – Junior", options: [...["0", "3", "5", "7", "9", "11", "13", "15"], ...letters("S", "M", "L", "XL")].map((n) => `Junior ${n}`) };
const women = { label: "Adult – Women", options: [...sequence(2, 16, 2), ...letters("S", "M", "L", "XL", "2XL", "3XL")].map((n) => `Women's ${n}`) };
const menLetters = { label: "Adult – Men", options: letters("S", "M", "L", "XL", "2XL", "3XL").map((n) => `Men's ${n}`) };
const menWaist = { label: "Adult – Men (waist)", options: ["32", "34", "36", "38", "40"].map((n) => `Men's ${n}`) };
const tops = [...infantToddler, youth, junior, women, menLetters];
const choices: Record<Kind, typeof tops> = {
  shirt: tops,
  coat: tops,
  pants: [...infantToddler, youth, junior, women, menLetters, menWaist],
  shoes: [
    { label: "Infant and toddler (US)", options: sequence(0, 10, .5).map((n) => `Toddler ${n}`) },
    { label: "Little kid / youth (US)", options: [...sequence(10.5, 13.5, .5), ...sequence(1, 7, .5)].map((n) => `Youth ${n}`) },
    { label: "Adult women's (US)", options: sequence(4, 10.5, .5).map((n) => `Women's ${n}`) },
    { label: "Adult men's (US)", options: sequence(4, 12.5, .5).map((n) => `Men's ${n}`) },
  ],
};

export default function SizeField({ kind, value, onChange }: { kind: Kind; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const groups = choices[kind];
  const known = groups.some((g) => g.options.includes(value));
  const [custom, setCustom] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{{ shirt: "Shirt", coat: "Coat", pants: "Pants", shoes: "Shoes" }[kind]}</label>
      <select id={id} value={custom ? "__custom" : value} onChange={(e) => {
        if (e.target.value === "__custom") { setCustom(true); onChange(""); }
        else { setCustom(false); onChange(e.target.value); }
      }}>
        <option value="">Not stated</option>
        {!known && value && <option value={value}>{value} (as provided)</option>}
        {groups.map((g) => <optgroup key={g.label} label={g.label}>{g.options.map((s) => <option key={s} value={s}>{s}</option>)}</optgroup>)}
        <option value="__custom">Other / enter exact size</option>
      </select>
      {!custom && value && value.length > 14 && <small className="size-full">{value}</small>}
      {custom && <input aria-label={`Other ${kind} size`} placeholder="Size, width or fit" maxLength={60} value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}
