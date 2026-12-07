import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  createCategoryAction,
  deleteCategoryAction,
} from "@/app/(cms)/cms/categories/actions";
import { CategoryCreateForm } from "@/components/cms/categories/category-create-form";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { canAnywhere } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { listCategories } from "@/server/cms/categories";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Categories",
};

type SearchParams = Promise<{
  error?: string | string[];
  added?: string | string[];
}>;

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function CmsCategoriesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [ctx, query] = await Promise.all([
    getCmsRequestContext(),
    searchParams,
  ]);
  if (!canAnywhere(ctx.principal, "category.manage")) redirect("/cms");

  const brandIds = allowedBrandIds(
    ctx.principal,
    "category.manage",
    ctx.brands,
    ctx.brandId,
  );
  const [categories, grouped] = await Promise.all([
    listCategories(),
    brandIds.length === 0
      ? Promise.resolve([])
      : prisma.title.groupBy({
          by: ["category"],
          where: { brandId: { in: brandIds } },
          _count: { _all: true },
        }),
  ]);
  const counts = new Map(grouped.map((row) => [row.category, row._count._all]));
  const error = one(query.error);
  const added = one(query.added);

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Categories"
        description="Genres titles can belong to. Super admins and platform admins can add new ones here."
      />

      {error ? <p className="text-destructive mb-4 text-sm">{error}</p> : null}
      {added ? (
        <p className="text-eko mb-4 text-sm">Added category {added}.</p>
      ) : null}

      <section className="border-hairline bg-linen mb-6 rounded-2xl border p-4 sm:p-6">
        <div className="mb-4">
          <p className="label-caps text-slate">New category</p>
          <h2 className="font-display text-ink mt-1 text-2xl tracking-tight">
            Add a genre
          </h2>
          <p className="text-slate mt-1 text-sm">
            Label is what staff see. Key is the stable code stored on titles.
          </p>
        </div>
        <CategoryCreateForm action={createCategoryAction} />
      </section>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((category) => {
          const count = counts.get(category.key) ?? 0;
          return (
            <li
              key={category.id}
              className="border-hairline bg-linen flex flex-col rounded-2xl border px-4 py-4"
            >
              <p className="text-ink font-medium">{category.label}</p>
              <p className="text-slate mt-1 text-xs tracking-wide">
                {category.key}
              </p>
              <p className="text-slate mt-2 text-sm">
                {count} title{count === 1 ? "" : "s"}
              </p>
              <form action={deleteCategoryAction} className="mt-4">
                <input type="hidden" name="categoryId" value={category.id} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="text-destructive px-0"
                  disabled={count > 0}
                >
                  {count > 0 ? "In use" : "Remove"}
                </Button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
