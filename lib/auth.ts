import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { demoMode } from "./demo";
import { isAdminUser, parseAdminEmails } from "./adminAccess";
import { roleFor, type StaffArea, type StaffRole } from "./roles";

export function authClient() {
  const store = cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a Server Component: the callback route refreshes cookies */
        }
      },
    },
  });
}

export const adminEmails = () => parseAdminEmails(process.env.ANGEL_ADMIN_EMAILS);

/** The signed-in organizer, or null. Only emails listed in ANGEL_ADMIN_EMAILS count. */
export async function adminUser(): Promise<{ email: string } | null> {
  if (demoMode()) return { email: "demo@example.com" };
  const { data } = await authClient().auth.getUser();
  return isAdminUser(data.user, adminEmails()) ? { email: data.user!.email!.toLowerCase() } : null;
}

export async function requireAdmin() {
  const u = await adminUser();
  if (!u) redirect("/admin/login");
  return u;
}

export const assistantEmails = () => parseAdminEmails(process.env.ANGEL_ASSISTANT_EMAILS);

export type Staff = { email: string; role: StaffRole };

/**
 * An organizer, or OptiMaxProAI's virtual assistant for the area asked for. Only the pages and routes deliberately opened to
 * assistants call this (see lib/roles.ts); everything else keeps using adminUser(), which assistants can never pass.
 *  - "config": campaign settings, preview, go live.
 *  - "families": family intake. Only when the church has switched assistant help with families on.
 */
export async function staffUser(area: StaffArea): Promise<Staff | null> {
  const org = await adminUser();
  if (org) return { email: org.email, role: "organizer" };
  const { data } = await authClient().auth.getUser();
  const email = data.user?.email?.trim().toLowerCase();
  if (!email || !isAdminUser(data.user, assistantEmails()) || roleFor(email, adminEmails(), assistantEmails()) !== "assistant") return null;
  if (area === "families") {
    const { getCampaign } = await import("./campaign");
    if (!(await (await getCampaign()).store.getAssistantAccess()).families) return null;
  }
  return { email, role: "assistant" };
}

/** Page version: sends the signed-out to login, and an assistant without access back to Settings. */
export async function requireStaff(area: StaffArea): Promise<Staff> {
  const u = await staffUser(area);
  if (u) return u;
  const { data } = await authClient().auth.getUser();
  if (isAdminUser(data.user, assistantEmails())) redirect("/admin/settings");
  redirect("/admin/login");
}

/** The role of whoever is signed in, for menus. Null when signed out. */
export async function staffRole(): Promise<StaffRole | null> {
  if (demoMode()) return "organizer";
  const { data } = await authClient().auth.getUser();
  if (!data.user?.email_confirmed_at) return null;
  return roleFor(data.user.email, adminEmails(), assistantEmails());
}

/** OptiMaxProAI's own accounts (ANGEL_PLATFORM_EMAILS). Must also be a confirmed organizer. Unlocks the locked platform settings. */
export async function platformUser(): Promise<{ email: string } | null> {
  const user = await adminUser();
  if (!user) return null;
  if (demoMode()) return user;
  return parseAdminEmails(process.env.ANGEL_PLATFORM_EMAILS).includes(user.email) ? user : null;
}
