import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { categoryLabel, type StoredCategory } from "@/server/catalogue/map";
import { prisma } from "@/lib/prisma";
import { canAnywhere } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Categories",
};

const CATEGORIES: StoredCategory[] = [
  "DRAMA",
  "THRILLER",
  "COMEDY",
  "DOCUMENTARY",
  "ACTION",
  "MYSTERY",
  "MUSIC",
  "ROMANCE",
];

export default async function CmsCategoriesPage() {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "category.manage")) redirect("/cms");

  const brandIds = allowedBrandIds(
    ctx.principal,
    "category.manage",
    ctx.brands,
    ctx.brandId,
  );
  const grouped =
    brandIds.length === 0
      ? []
      : await prisma.title.groupBy({
          by: ["category"],
          where: { brandId: { in: brandIds } },
          _count: { _all: true },
        });
  const counts = new Map(grouped.map((row) => [row.category, row._count._all]));

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Categories"
        description={`The eight categories a title can belong to, counted for ${ctx.brandLabel}. A title has one category.`}
      />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category) => (
          <li
            key={category}
            className="border-hairline bg-linen rounded-2xl border px-4 py-4"
          >
            <p className="text-ink font-medium">{categoryLabel(category)}</p>
            <p className="text-slate mt-1 text-sm">
              {counts.get(category) ?? 0} titles
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
