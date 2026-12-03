/** First letter of the child's first name, upper-cased (accents kept). */
export function monogramInitial(first: string): string {
  const m = (first || "").trim().match(/\p{L}/u);
  return m ? m[0].toLocaleUpperCase() : "•";
}

/** Largest font size (up to max) that keeps `text` inside `width`, assuming each character is `charEm` wide. */
export function fitSize(text: string, max: number, width: number, charEm: number): number {
  return Math.min(max, width / (Math.max(text.length, 1) * charEm));
}
