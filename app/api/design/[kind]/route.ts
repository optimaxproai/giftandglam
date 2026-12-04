import { NextResponse } from "next/server";
import { getCampaign } from "@/lib/campaign";
import { DESIGN_KINDS, type DesignKind } from "@/lib/designAssets";

export const dynamic = "force-dynamic";

/** Public campaign artwork. Served only while the saved settings say it exists; the ?v= number changes with every upload. */
export async function GET(_req: Request, { params }: { params: { kind: string } }) {
  const kind = params.kind as DesignKind;
  if (!DESIGN_KINDS.includes(kind)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { store } = await getCampaign();
  const { campaign } = await store.getConfig();
  if (!campaign.design[kind]) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const asset = await store.designAsset(kind);
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(asset.data, "base64")), { headers: {
    "Content-Type": asset.type,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}
