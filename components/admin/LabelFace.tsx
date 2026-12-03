"use client";
import { useId } from "react";
import { fitSize, monogramInitial } from "@/lib/labelMonogram";

export type Design = "woven" | "candy" | "night" | "family" | "santa" | "hugs" | "lights" | "monogram";
export const FAMILY_DESIGNS: Design[] = ["family", "lights", "monogram"];

type Sizes = { c: number; l: number };

function Snow({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#9cc9ea" strokeWidth="1.8" strokeLinecap="round" fill="none"><path d="M0-10V10M-8.7-5L8.7 5M-8.7 5L8.7-5" /><path d="M-3-12L0-9 3-12M-3 12L0 9 3 12M-10-2L-7-5-10-8M10-2L7-5 10-8" /></g>;
}
function Star({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} fill="#e6b440" d="M0-6l1.7 4.2 4.5.3-3.5 2.9 1.2 4.4L0 3.2l-3.9 2.6 1.2-4.4-3.5-2.9 4.5-.3z" />;
}
function Holly({ x, y, rot = 0, flip = 1, leaf }: { x: number; y: number; rot?: number; flip?: number; leaf: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip} 1)`}>
      <use href={`#${leaf}`} /><g transform="rotate(62)"><use href={`#${leaf}`} /></g><g transform="rotate(-62)"><use href={`#${leaf}`} /></g>
      <circle cx="-2" cy="-3" r="4.6" fill="#c8102e" /><circle cx="4" cy="1" r="4.6" fill="#c8102e" /><circle cx="-4" cy="4" r="4.2" fill="#a30d26" />
    </g>
  );
}
function Swirl({ x, y, flip = 1 }: { x: number; y: number; flip?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${flip} 1)`} fill="none" stroke="#14573a" strokeWidth="2.6" strokeLinecap="round"><path d="M0 0 C-30 8 -58 4 -64 -14 C-68 -28 -50 -34 -44 -22 C-40 -12 -52 -10 -54 -16" /><path d="M-20 4 C-8 14 12 14 24 2" /></g>;
}

/** Split-letter monogram: the child's initial in the family's color, a Santa hat, the child's first name in a fun rounded font across the split, and the parent's name below. */
function Monogram({ parent, child, bagsPt }: { parent: string; child: string; bagsPt: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const letter = monogramInitial(child);
  const name = (child || "").trim().toLocaleUpperCase();
  const nameSize = fitSize(name, 26, 208, 0.82);
  const parentSize = fitSize(parent, 11, 330, 0.56);
  const fun = { fontFamily: "var(--font-fun), 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif" };
  return (
    <svg className="mono-svg" viewBox="0 0 384 202" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <clipPath id={`t${uid}`}><rect x="0" y="0" width="384" height="78" /></clipPath>
        <clipPath id={`b${uid}`}><rect x="0" y="112" width="384" height="100" /></clipPath>
        <path id={`h${uid}`} d="M0 0 C8 -11 20 -11 30 0 C20 11 8 11 0 0Z" fill="#14573a" stroke="#0b3a26" strokeWidth="1" />
        <text id={`l${uid}`} x="192" y="140" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="138" style={{ fill: "var(--f)" }}>{letter}</text>
      </defs>
      <g clipPath={`url(#t${uid})`}><use href={`#l${uid}`} /></g>
      <g clipPath={`url(#b${uid})`}><use href={`#l${uid}`} /></g>
      <line x1="84" y1="80" x2="300" y2="80" strokeWidth="2.6" style={{ stroke: "var(--f)" }} /><line x1="84" y1="110" x2="300" y2="110" strokeWidth="2.6" style={{ stroke: "var(--f)" }} />
      <text x="192" y="96" textAnchor="middle" dominantBaseline="middle" fontWeight="700" fontSize={nameSize} letterSpacing="2.5" style={{ ...fun, fill: "color-mix(in srgb, var(--f) 72%, #000)" }}>{name}</text>
      <g transform="translate(118 6) rotate(-14 40 30)"><path d="M6 40 C4 10 40 -6 68 10 C82 20 80 34 78 40Z" fill="#c8102e" /><rect x="-2" y="34" width="86" height="17" rx="8.5" fill="#fff" stroke="#cfd5d9" /><circle cx="76" cy="16" r="9" fill="#fff" stroke="#cfd5d9" /></g>
      <Swirl x={150} y={154} /><Swirl x={234} y={154} flip={-1} />
      <Holly x={112} y={144} rot={-8} leaf={`h${uid}`} /><Holly x={272} y={144} rot={8} flip={-1} leaf={`h${uid}`} />
      <Snow x={58} y={34} s={1.2} /><Snow x={326} y={34} s={1.3} /><Snow x={34} y={92} s={0.9} /><Snow x={350} y={92} s={0.9} /><Snow x={88} y={58} s={0.7} /><Snow x={300} y={60} s={0.7} />
      <Star x={40} y={58} /><Star x={350} y={62} s={1.1} /><Star x={70} y={22} s={0.8} /><Star x={312} y={20} s={0.8} /><Star x={22} y={128} s={0.8} /><Star x={364} y={132} s={0.8} />
      <text x="192" y="177" textAnchor="middle" fontWeight="600" fontSize={parentSize} fill="#14573a" style={fun}>{parent || "Family"}</text>
      <text x="192" y="191" textAnchor="middle" fontWeight="700" fontSize={Math.max(8, bagsPt * 0.9)} fill="#444" fontFamily="Inter, sans-serif">___ of ___ bags</text>
    </svg>
  );
}

/** The inside of one label, shared by the print sheet and the design picker. */
export default function LabelFace({ design, parent, child, f }: { design: Design; parent: string; child: string; f: Sizes }) {
  if (design === "monogram") return <Monogram parent={parent} child={child} bagsPt={f.l * 1.15} />;
  const art = design === "santa" || design === "hugs";
  // The child's name is the star. The parent is a small line above it, and the bags blank sits below.
  const fullChars = art ? 7 : 12;
  const childPt = f.c * 1.55 * Math.min(1, fullChars / Math.max((child || "").length, fullChars));
  const parentPt = f.c * 0.4 * Math.min(1, (art ? 18 : 28) / Math.max((parent || "").length, 8));
  return (
    <>
      {art && <div className="lab-art" aria-hidden="true" />}
      <div className="lab-band" aria-hidden="true" />
      <div className="lab-body">
        {design === "santa" && <div className="greet" style={{ fontSize: `${f.l * 1.1}pt` }}>Merry Christmas</div>}
        <div className="n" style={{ fontSize: `${parentPt}pt` }}>{parent || "Family"}</div>
        <div className="c" style={{ fontSize: `${childPt}pt` }}>{child}</div>
        <div className="m" style={{ fontSize: `${f.l * 1.1}pt` }}><span className="blank" /> of <span className="blank" /> bags</div>
      </div>
      <div className="lab-band" aria-hidden="true" />
    </>
  );
}
