"use client";

export type Design = "woven" | "candy" | "night" | "family" | "santa" | "hugs" | "sleigh" | "knit" | "angel" | "lights";
/** Designs whose color follows the family color (the picker shows the legend for these). */
export const FAMILY_DESIGNS: Design[] = ["family", "lights"];
/** Designs with illustrated art on the left half and the text on the right half. */
const ART_DESIGNS: Design[] = ["santa", "hugs", "sleigh", "knit", "angel"];

type Sizes = { c: number; l: number };

/** The inside of one label, shared by the print sheet and the design picker.
 *  Layout (top to bottom): the parent's name pinned to the very top edge so it never touches the
 *  artwork, the child's first name as the star in the middle, and the bags blank at the very bottom. */
export default function LabelFace({ design, parent, child, f }: { design: Design; parent: string; child: string; f: Sizes }) {
  const art = ART_DESIGNS.includes(design);
  const fullChars = art ? 7 : 12;
  const childPt = f.c * 1.55 * Math.min(1, fullChars / Math.max((child || "").length, fullChars));
  const parentPt = f.c * 0.4 * Math.min(1, (art ? 18 : 28) / Math.max((parent || "").length, 8));
  return (
    <>
      {art && <div className="lab-art" aria-hidden="true" />}
      <div className="lab-band" aria-hidden="true" />
      <div className="lab-body">
        <div className="n" style={{ fontSize: `${parentPt}pt` }}>{parent || "Family"}</div>
        <div className="mid">
          {design === "santa" && <div className="greet" style={{ fontSize: `${f.l * 1.1}pt` }}>Merry Christmas</div>}
          {design === "sleigh" && <div className="greet" style={{ fontSize: `${f.l * 1.1}pt` }}>Merry Christmas</div>}
          <div className="c" style={{ fontSize: `${childPt}pt` }}>{child}</div>
        </div>
        <div className="m" style={{ fontSize: `${f.l * 1.1}pt` }}><span className="blank" /> of <span className="blank" /> bags</div>
      </div>
      <div className="lab-band" aria-hidden="true" />
    </>
  );
}
