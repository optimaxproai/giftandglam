import { NextResponse } from "next/server";
import { z } from "zod";
import { adminUser } from "@/lib/auth";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { getCampaign } from "@/lib/campaign";
import { forceSettingsSync } from "@/lib/campaign/index";
import { DESIGN_KINDS, checkDesign } from "@/lib/designAssets";

export const dynamic = "force-dynamic";

const Body = z.object({ kind: z.enum(DESIGN_KINDS), dataUrl: z.string().max(2_300_000).nullable() });

/** Upload or remove one piece of campaign artwork. Saved at once; the page picks it up on its next load. */
export async function POST(req: Request) {
  if (!(await adminUser())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!(await settingsUnlocked())) return NextResponse.json({ error: "Campaign settings are locked." }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That upload didn't come through. Try a smaller file." }, { status: 400 });
  const { kind, dataUrl } = parsed.data;
  const { store } = await getCampaign();
  const current = (await store.getConfig()).campaign;
  let version = 0;
  if (dataUrl) {
    const check = checkDesign(kind, dataUrl);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
    await store.saveDesignAsset(kind, { type: check.info.type, data: Buffer.from(check.bytes).toString("base64") });
    version = Math.floor(Date.now() / 1000);
  } else await store.saveDesignAsset(kind, null);
  await store.saveCampaignConfig({ ...current, design: { ...current.design, [kind]: version } });
  forceSettingsSync();
  return NextResponse.json({ ok: true, version });
}
