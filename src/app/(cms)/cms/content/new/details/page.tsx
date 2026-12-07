import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TitleForm } from "@/components/cms/content/title-form";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { can } from "@/server/auth/rbac";
import { categoryOptions } from "@/server/cms/categories";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "New title details",
};

export default async function NewTitleDetailsPage() {
  const ctx = await getCmsRequestContext();
  const brands = ctx.brands.filter(
    (brand) =>
      can(ctx.principal, "content.create", brand.id) &&
      (!ctx.brandId || brand.id === ctx.brandId),
  );
  if (brands.length === 0) redirect("/cms/content");

  const categories = await categoryOptions();

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="New title"
        description="Metadata only — no file upload. Prefer Add video when you have the cut ready."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/cms/content/new"
            className="text-slate text-sm hover:underline"
          >
            Upload wizard
          </Link>
          <Link
            href="/cms/content"
            className="text-slate text-sm hover:underline"
          >
            Back to content
          </Link>
        </div>
      </CmsPageHeader>
      <section className="border-hairline bg-linen rounded-2xl border p-4 sm:p-6">
        <TitleForm
          mode="create"
          brands={brands}
          categories={categories}
          permissions={{
            update: brands.some((brand) =>
              can(ctx.principal, "content.update", brand.id),
            ),
            publish: brands.some((brand) =>
              can(ctx.principal, "content.publish", brand.id),
            ),
            archive: brands.some((brand) =>
              can(ctx.principal, "content.archive", brand.id),
            ),
          }}
        />
      </section>
    </div>
  );
}
