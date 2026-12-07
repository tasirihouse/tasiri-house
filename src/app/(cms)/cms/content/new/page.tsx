import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UploadWizard } from "@/components/cms/content/upload-wizard";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { prisma } from "@/lib/prisma";
import { can } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { categoryOptions } from "@/server/cms/categories";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Add video",
};

export default async function NewContentUploadPage() {
  const ctx = await getCmsRequestContext();
  const brands = ctx.brands.filter(
    (brand) =>
      can(ctx.principal, "content.create", brand.id) &&
      can(ctx.principal, "media.upload", brand.id) &&
      (!ctx.brandId || brand.id === ctx.brandId),
  );
  if (brands.length === 0) redirect("/cms/content");

  const brandIds = allowedBrandIds(
    ctx.principal,
    "content.update",
    ctx.brands,
    ctx.brandId,
  );
  const createBrandIds = brands.map((brand) => brand.id);
  const seriesBrandIds = [...new Set([...brandIds, ...createBrandIds])];

  const [seriesRows, categories] = await Promise.all([
    seriesBrandIds.length === 0
      ? Promise.resolve([])
      : prisma.title.findMany({
          where: {
            brandId: { in: seriesBrandIds },
            kind: "SERIES",
          },
          orderBy: { name: "asc" },
          take: 200,
          select: {
            id: true,
            name: true,
            orientation: true,
            brand: { select: { name: true } },
            _count: { select: { episodes: true } },
          },
        }),
    categoryOptions(),
  ]);

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Add video"
        description="Create a series, upload a movie, or add an episode to an existing show. Posters go to Bunny Storage; video goes to Bunny Stream."
      >
        <Link
          href="/cms/content"
          className="text-slate text-sm hover:underline"
        >
          Back to content
        </Link>
      </CmsPageHeader>
      <UploadWizard
        brands={brands}
        categories={categories}
        series={seriesRows.map((row) => ({
          id: row.id,
          name: row.name,
          brandName: row.brand.name,
          episodeCount: row._count.episodes,
          orientation: row.orientation,
        }))}
      />
    </div>
  );
}
