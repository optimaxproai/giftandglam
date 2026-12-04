import { imageInfo, type ImageInfo } from "./imageInfo";

/** The artwork an organizer can upload, with the sizes we tell them to use and the limits the server enforces. */
export type DesignKind = "ornament" | "scene" | "logo" | "banner";
export type DesignSpec = {
  id: DesignKind; label: string; where: string; width: number; height: number; formats: string; transparent: boolean;
  minWidth: number; minHeight: number; minRatio: number; maxRatio: number; maxBytes: number;
};
export const DESIGN_SPECS: DesignSpec[] = [
  { id: "ornament", label: "Ornament", where: "Replaces the round ball for every child on the tree. Shown about 56 px wide.", width: 256, height: 256, formats: "PNG or WebP", transparent: true, minWidth: 96, minHeight: 96, minRatio: 0.75, maxRatio: 1.34, maxBytes: 512 * 1024 },
  { id: "scene", label: "Tree background", where: "Fills the box behind the ornaments. We darken it a little so codes stay readable.", width: 1600, height: 1000, formats: "JPG, PNG or WebP", transparent: false, minWidth: 1000, minHeight: 600, minRatio: 1.2, maxRatio: 2.4, maxBytes: 1536 * 1024 },
  { id: "logo", label: "Logo", where: "Shown above the headline on the home page.", width: 600, height: 200, formats: "PNG or WebP", transparent: true, minWidth: 200, minHeight: 60, minRatio: 1, maxRatio: 6, maxBytes: 512 * 1024 },
  { id: "banner", label: "Banner", where: "A wide strip across the top of the home page.", width: 1600, height: 400, formats: "JPG, PNG or WebP", transparent: false, minWidth: 800, minHeight: 150, minRatio: 2.5, maxRatio: 6, maxBytes: 1536 * 1024 },
];
export const DESIGN_KINDS = DESIGN_SPECS.map((s) => s.id) as [DesignKind, ...DesignKind[]];
export const specFor = (k: string) => DESIGN_SPECS.find((s) => s.id === k);

export type DesignCheck = { ok: true; info: ImageInfo; bytes: Uint8Array } | { ok: false; error: string };
/** Validate an uploaded data URL against the spec for its kind. Everything comes from the bytes, not from what the browser says. */
export function checkDesign(kind: string, dataUrl: string): DesignCheck {
  const spec = specFor(kind);
  if (!spec) return { ok: false, error: "Unknown artwork type." };
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return { ok: false, error: `Use a ${spec.formats} file.` };
  const bytes = new Uint8Array(Buffer.from(m[2], "base64"));
  if (bytes.length > spec.maxBytes) return { ok: false, error: `That file is ${(bytes.length / 1024).toFixed(0)} KB. The limit for ${spec.label.toLowerCase()} is ${Math.round(spec.maxBytes / 1024)} KB.` };
  const info = imageInfo(bytes);
  if (!info || info.type !== m[1]) return { ok: false, error: "That doesn't look like a valid image." };
  if (spec.transparent && info.type === "image/jpeg") return { ok: false, error: `${spec.label} should be a PNG or WebP so the edges can be see-through.` };
  if (info.width < spec.minWidth || info.height < spec.minHeight) return { ok: false, error: `Too small: ${info.width}×${info.height}. The smallest we accept is ${spec.minWidth}×${spec.minHeight}; ${spec.width}×${spec.height} is ideal.` };
  const ratio = info.width / info.height;
  if (ratio < spec.minRatio || ratio > spec.maxRatio) return { ok: false, error: `The shape is off (${info.width}×${info.height}). ${spec.label} works best at ${spec.width}×${spec.height}.` };
  if (info.width > 6000 || info.height > 6000) return { ok: false, error: "That image is larger than 6000 px. Resize it first." };
  return { ok: true, info, bytes };
}
