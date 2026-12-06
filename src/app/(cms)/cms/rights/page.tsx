import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { saveRightsAction } from "@/app/(cms)/cms/content/actions";
import { CmsPageHeader, CmsStatus } from "@/components/cms/cms-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLagosInput } from "@/lib/cms/lagos-time";
import { prisma } from "@/lib/prisma";
import { can, canAnywhere } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Rights",
};

type SearchParams = Promise<{ error?: string | string[] }>;

export default async function CmsRightsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [ctx, query] = await Promise.all([
    getCmsRequestContext(),
    searchParams,
  ]);
  if (
    !canAnywhere(ctx.principal, "content.update") &&
    !canAnywhere(ctx.principal, "content.publish")
  ) {
    redirect("/cms");
  }

  const updateIds = new Set(
    allowedBrandIds(ctx.principal, "content.update", ctx.brands, ctx.brandId),
  );
  const publishIds = new Set(
    allowedBrandIds(ctx.principal, "content.publish", ctx.brands, ctx.brandId),
  );
  const brandIds = [...new Set([...updateIds, ...publishIds])];
  const titles =
    brandIds.length === 0
      ? []
      : await prisma.title.findMany({
          where: { brandId: { in: brandIds } },
          orderBy: [{ brand: { name: "asc" } }, { name: "asc" }],
          take: 100,
          select: {
            id: true,
            name: true,
            brandId: true,
            freeThrough: true,
            publishedAt: true,
            status: true,
            brand: { select: { name: true } },
            _count: { select: { episodes: true } },
          },
        });
  const error = Array.isArray(query.error) ? query.error[0] : query.error;

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Rights"
        description={`How many episodes are free, and when a title goes live, for ${ctx.brandLabel}. Locked episodes never receive a playback URL.`}
      />
      {error ? <p className="text-destructive mb-4 text-sm">{error}</p> : null}
      {titles.length === 0 ? (
        <p className="text-slate text-sm">No titles in this view.</p>
      ) : (
        <ul className="space-y-3">
          {titles.map((title) => {
            const mayUpdate =
              updateIds.has(title.brandId) ||
              can(ctx.principal, "content.update", title.brandId);
            const mayPublish =
              publishIds.has(title.brandId) ||
              can(ctx.principal, "content.publish", title.brandId);
            return (
              <li
                key={title.id}
                className="border-hairline bg-linen rounded-2xl border p-4"
              >
                <form
                  action={saveRightsAction}
                  className="flex flex-wrap items-end gap-3"
                >
                  <input type="hidden" name="titleId" value={title.id} />
                  <div className="min-w-48 flex-1">
                    <p className="text-ink text-sm font-medium">{title.name}</p>
                    <p className="text-slate mt-1 text-xs">
                      {title.brand.name} · {title._count.episodes} episodes
                    </p>
                  </div>
                  <CmsStatus status={title.status} />
                  <label className="text-slate grid gap-1 text-xs">
                    Free through
                    <Input
                      name="freeThrough"
                      type="number"
                      min={0}
                      max={500}
                      disabled={!mayUpdate}
                      defaultValue={title.freeThrough}
                      className="w-24"
                    />
                  </label>
                  <label className="text-slate grid gap-1 text-xs">
                    Goes live (Lagos)
                    <Input
                      name="publishedAt"
                      type="datetime-local"
                      disabled={!mayPublish}
                      defaultValue={formatLagosInput(title.publishedAt)}
                    />
                  </label>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!mayUpdate && !mayPublish}
                  >
                    Save
                  </Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
