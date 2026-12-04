import { redirect } from "next/navigation";

/** Account settings now live under Settings. Old links and bookmarks land on the right tab. */
export default function Account() {
  redirect("/admin/settings?tab=account");
}
