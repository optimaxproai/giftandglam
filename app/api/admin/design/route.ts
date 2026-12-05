import { NextResponse } from "next/server";
import { z } from "zod";
import { staffUser } from "@/lib/auth";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { getCampaign } from "@/lib/campaign";
import { DESIGN_KINDS, checkDesign } from "@/lib/designAssets";
import { workingCopy } from "@/lib/campaignDraft";

export const dynamic = "force-dynamic";

const Body = z.object({ kind: z.enum(DESIGN_KINDS), dataUrl: z.string().max(2_300_000).nullable() });

/** Upload or remove one piece of campaign artwork. It goes into the draft only: the live pages keep their current artwork until the draft is made live. */
export async function POST(req: Request) {
  const user = await staffUser("config");
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!(await settingsUnlocked())) return NextResponse.json({ error: "Campaign settings are locked." }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That upload didn't come through. Try a smaller file." }, { status: 400 });
  const { kind, dataUrl } = parsed.data;
  const { store } = await getCampaign();
  const { campaign: current, draft } = await workingCopy(store);
  let version = 0;
  if (dataUrl) {
    const check = checkDesign(kind, dataUrl);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
    await store.saveDraftDesignAsset(kind, { type: check.info.type, data: Buffer.from(check.bytes).toString("base64") });
    version = Math.floor(Date.now() / 1000);
  } else await store.saveDraftDesignAsset(kind, null);
  await store.saveDraft({ ...current, design: { ...current.design, [kind]: version } }, draft?.savedBy ?? user.email);
  return NextResponse.json({ ok: true, version });
}
