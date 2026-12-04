import { cookies } from "next/headers";
import { getCampaign } from "@/lib/campaign";
import { LOCK_COOKIE, tokenValid } from "@/lib/settingsLock";

/** True when this browser has entered the settings code recently. Campaign settings (and their save routes) require it. */
export async function settingsUnlocked(): Promise<boolean> {
  const token = cookies().get(LOCK_COOKIE)?.value;
  if (!token) return false;
  const { store } = await getCampaign();
  return tokenValid(await store.getLock(), token);
}
