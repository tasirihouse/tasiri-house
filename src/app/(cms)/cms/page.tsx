import type { Metadata } from "next";
import { CmsDashboard } from "@/components/cms/dashboard/cms-dashboard";
import { loadDashboard } from "@/server/cms/dashboard";

export const instant = false;

export const metadata: Metadata = {
  title: "Overview",
};

type SearchParams = Promise<{ range?: string | string[] }>;

export default async function CmsHomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const range = Array.isArray(query.range) ? query.range[0] : query.range;
  const model = await loadDashboard(range);
  return <CmsDashboard model={model} />;
}
