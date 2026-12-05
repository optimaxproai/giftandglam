import { NextResponse } from "next/server";
import { z } from "zod";
import { platformUser, staffUser } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { settingsUnlocked } from "@/lib/settingsAccess";
import { CODE_MIN, LOCK_COOKIE, clearMisses, codeMatches, makeLock, noteMiss, tooManyTries, unlockToken } from "@/lib/settingsLock";

export const dynamic = "force-dynamic";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("unlock"), code: z.string().min(1).max(200) }),
  z.object({ action: z.literal("set"), code: z.string().min(CODE_MIN, `Use at least ${CODE_MIN} characters.`).max(200) }),
  z.object({ action: z.literal("lock") }),
]);

const cookieOpts = (maxAge: number) => ({ httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge });

/** Unlock, create/change the code, or lock again. Only signed-in organizers reach it; the code itself is never stored in plain text. */
export async function POST(req: Request) {
  const user = await staffUser("config");
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request." }, { status: 400 });
  const b = parsed.data;
  const { store } = await getCampaign();
  const who = `${user.email}|${(req.headers.get("x-forwarded-for") || "").split(",")[0].trim()}`;
  const res = NextResponse.json({ ok: true });

  if (b.action === "lock") { res.cookies.set(LOCK_COOKIE, "", cookieOpts(0)); return res; }

  const lock = await store.getLock();
  if (b.action === "unlock") {
    if (!lock) return NextResponse.json({ error: "No code has been created yet." }, { status: 409 });
    if (tooManyTries(who)) return NextResponse.json({ error: "Too many tries. Wait 10 minutes and try again." }, { status: 429 });
    if (!codeMatches(lock, b.code)) { noteMiss(who); return NextResponse.json({ error: "That code isn't right." }, { status: 403 }); }
    clearMisses(who);
    const t = unlockToken(lock);
    res.cookies.set(LOCK_COOKIE, t.value, cookieOpts(t.maxAge));
    return res;
  }

  // set: the first code can be created by an organizer (by the platform owner once ANGEL_PLATFORM_EMAILS is configured); changing it needs the settings to be unlocked.
  if (lock) { if (!(await settingsUnlocked())) return NextResponse.json({ error: "Unlock the settings first." }, { status: 403 }); }
  else if (process.env.ANGEL_PLATFORM_EMAILS && !(await platformUser())) return NextResponse.json({ error: "Only the platform owner can create the first code." }, { status: 403 });
  const next = makeLock(b.code);
  await store.saveLock(next);
  const t = unlockToken(next);
  res.cookies.set(LOCK_COOKIE, t.value, cookieOpts(t.maxAge));
  return res;
}
