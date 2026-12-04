import { NextResponse } from "next/server";
import { z } from "zod";
import { getCampaign } from "@/lib/campaign";
import { LOGO_TYPES } from "@/lib/sponsorContacts";

export const dynamic = "force-dynamic";

/** Public sponsor logo. Only served for a sponsor an organizer marked "Display"; everything else is a 404. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = z.string().uuid().safeParse(params.id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { store } = await getCampaign();
  const shown = (await store.listSponsorContacts()).find((c) => c.id === id.data && c.display && c.show_logo !== false && c.logo_type);
  const logo = shown ? await store.sponsorLogo(id.data) : null;
  if (!logo || !(LOGO_TYPES as readonly string[]).includes(logo.logo_type)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(logo.logo_data, "base64")), { headers: {
    "Content-Type": logo.logo_type,
    "Cache-Control": "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}
