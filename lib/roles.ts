/**
 * Who may open what in the organizer area. Pure, so the middleware and the server helpers share one rulebook.
 *
 *  - organizer: the church. Everything, as before (ANGEL_ADMIN_EMAILS).
 *  - assistant: OptiMaxProAI's virtual assistant (ANGEL_ASSISTANT_EMAILS). Campaign settings, preview and go live ONLY.
 *    Never families, children, sponsors, givers, donations, gifts, labels, search or exports.
 *  - assistant + "families" help: the church may switch this on (managed services). It adds the family intake screens
 *    (Families, Import) and the child photos they show, and still never sponsors, donations, gifts or labels.
 *
 * Deny by default: assistants are not on the organizer list, so every route that has not been deliberately opened
 * to them keeps refusing them. A test enforces that no other route accepts the assistant helper.
 */
export type StaffRole = "organizer" | "assistant";
export type StaffArea = "config" | "families";

const within = (path: string, base: string) => path === base || path.startsWith(base.endsWith("/") ? base : base + "/");

/** Pages and routes an assistant may reach for campaign setup. */
export const ASSISTANT_CONFIG_PATHS = ["/admin/settings", "/admin/preview", "/api/admin/settings", "/api/admin/settings-lock", "/api/admin/design"];
/** Added only when the church has switched on help with families. */
export const ASSISTANT_FAMILY_PATHS = ["/admin/households", "/admin/import", "/api/admin/household", "/api/admin/import", "/api/admin/parse", "/api/photo/"];

/** The middleware's coarse check (it cannot read the database). Each page and route still checks the exact area itself. */
export function assistantPathPossible(path: string): boolean {
  return [...ASSISTANT_CONFIG_PATHS, ...ASSISTANT_FAMILY_PATHS].some((b) => within(path, b));
}
export function assistantMayOpen(path: string, familiesHelp: boolean): boolean {
  return ASSISTANT_CONFIG_PATHS.some((b) => within(path, b)) || (familiesHelp && ASSISTANT_FAMILY_PATHS.some((b) => within(path, b)));
}

/** Which role an email holds. Organizer wins if an email is on both lists. */
export function roleFor(email: string | null | undefined, organizers: string[], assistants: string[]): StaffRole | null {
  const e = email?.trim().toLowerCase();
  if (!e) return null;
  if (organizers.includes(e)) return "organizer";
  return assistants.includes(e) ? "assistant" : null;
}

export type AssistantAccess = { families: boolean; grantedBy: string; grantedAt: string };
export const NO_ASSISTANT_ACCESS: AssistantAccess = { families: false, grantedBy: "", grantedAt: "" };
