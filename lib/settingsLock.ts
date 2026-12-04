import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * The campaign-settings lock. A code (6+ characters) is stored only as a salted scrypt hash. Entering it sets a
 * signed, HttpOnly cookie that opens the campaign settings in this browser for a few hours. Changing the code
 * signs every browser out. Nothing here is a secret that lives in the repo.
 */
export type LockRow = { salt: string; hash: string; secret: string };
export const LOCK_COOKIE = "angel_settings";
export const UNLOCK_HOURS = 8;
export const CODE_MIN = 6;

const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export function makeLock(code: string): LockRow {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(code, salt, 32).toString("hex"), secret: randomBytes(32).toString("hex") };
}
export const codeMatches = (row: LockRow, code: string) => eq(scryptSync(code, row.salt, 32).toString("hex"), row.hash);

const sig = (row: LockRow, exp: number) => createHmac("sha256", row.secret).update(`${exp}:${row.hash}`).digest("hex");
export function unlockToken(row: LockRow, now = Date.now()): { value: string; maxAge: number } {
  const exp = Math.floor(now / 1000) + UNLOCK_HOURS * 3600;
  return { value: `${exp}.${sig(row, exp)}`, maxAge: UNLOCK_HOURS * 3600 };
}
export function tokenValid(row: LockRow | null, token: string | undefined, now = Date.now()): boolean {
  if (!row || !token) return false;
  const [e, s] = token.split(".");
  const exp = Number(e);
  if (!Number.isFinite(exp) || !s || exp * 1000 < now) return false;
  return eq(s, sig(row, exp));
}

/** At most 5 wrong codes per 10 minutes per caller (per server instance). */
const misses = new Map<string, number[]>();
export function tooManyTries(who: string, now = Date.now()): boolean {
  const recent = (misses.get(who) ?? []).filter((t) => now - t < 600_000);
  misses.set(who, recent);
  return recent.length >= 5;
}
export function noteMiss(who: string, now = Date.now()) { misses.set(who, [...(misses.get(who) ?? []), now]); }
export function clearMisses(who: string) { misses.delete(who); }
