import { NextResponse } from "next/server";
import { getCampaign } from "@/lib/campaign";
import { DESIGN_KINDS, type DesignKind } from "@/lib/designAssets";
import { staffUser } from "@/lib/auth";
import { workingCopy } from "@/lib/campaignDraft";

export const dynamic = "force-dynamic";

/** Public campaign artwork. Served only while the saved settings say it exists; the ?v= number changes with every upload. */
export async function GET(req: Request, { params }: { params: { kind: string } }) {
  const kind = params.kind as DesignKind;
  if (!DESIGN_KINDS.includes(kind)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { store } = await getCampaign();
  // ?draft=1 is the organizer's preview of unpublished artwork. Never served to anyone who is not a signed-in organizer, never cached.
  const wantDraft = new URL(req.url).searchParams.get("draft") === "1";
  if (wantDraft && !(await staffUser("config"))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const campaign = wantDraft ? (await workingCopy(store)).campaign : (await store.getConfig()).campaign;
  if (!campaign.design[kind]) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const asset = (wantDraft && (await store.draftDesignAsset(kind))) || (await store.designAsset(kind));
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(asset.data, "base64")), { headers: {
    "Content-Type": asset.type,
    "Cache-Control": wantDraft ? "private, no-store" : "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}
