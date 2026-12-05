import PublicHome from "@/components/PublicHome";
import { loadConfig, treeWording } from "@/lib/campaignView";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
export async function generateMetadata() {
  const { campaign } = await loadConfig();
  const w = treeWording(campaign).page;
  return { title: [w.eventLine1, w.eventLine2].filter(Boolean).join(" — ") || campaign.name };
}

export default function Home({searchParams}: {searchParams?: {angel?: string}}) {
  return <PublicHome angel={searchParams?.angel} />;
}
