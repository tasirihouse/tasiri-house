import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { movePlacementAction } from "@/app/(cms)/cms/content/actions";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { can, canAnywhere } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Homepage",
};

export default async function CmsHomepagePage() {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "homepage.manage")) redirect("/cms");

  const managesEveryStation = can(ctx.principal, "homepage.manage");
  const brandIds = allowedBrandIds(
    ctx.principal,
    "homepage.manage",
    ctx.brands,
    ctx.brandId,
  );
  const placements =
    ctx.brandId && brandIds.length === 0
      ? []
      : await prisma.homepagePlacement.findMany({
          where: ctx.brandId
            ? { brandId: ctx.brandId }
            : managesEveryStation
              ? {}
              : { brandId: { in: brandIds } },
          orderBy: [{ surface: "asc" }, { position: "asc" }],
          include: {
            brand: { select: { name: true } },
            title: { select: { name: true, slug: true } },
          },
        });

  const heroes = placements.filter((row) => row.surface === "HERO");
  const trending = placements.filter((row) => row.surface === "TRENDING");

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Homepage"
        description={`Hero and trending slots for ${ctx.brandLabel}. Order is the order viewers see. Titles shared by both stations are edited from All brands.`}
      />
      {placements.length === 0 ? (
        <p className="text-slate text-sm">No homepage slots in this view.</p>
      ) : (
        <div className="space-y-8">
          <PlacementList label="Hero" rows={heroes} />
          <PlacementList label="Trending" rows={trending} />
        </div>
      )}
    </div>
  );
}

function PlacementList({
  label,
  rows,
}: {
  label: string;
  rows: {
    id: string;
    position: number;
    showOnBoth: boolean;
    headline: string;
    brand: { name: string } | null;
    title: { name: string; slug: string };
  }[];
}) {
  return (
    <section>
      <h2 className="font-display text-ink mb-3 text-2xl tracking-tight">
        {label}
      </h2>
      <ol className="space-y-2">
        {rows.map((row, index) => (
          <li
            key={row.id}
            className="border-hairline bg-linen flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
          >
            <div>
              <p className="text-ink text-sm font-medium">
                {index + 1}. {row.headline}
              </p>
              <p className="text-slate text-xs">
                {row.showOnBoth
                  ? "Both stations"
                  : (row.brand?.name ?? "House")}
                {" · "}
                {row.title.name}
              </p>
            </div>
            <div className="flex gap-2">
              <form action={movePlacementAction}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="direction" value="up" />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={index === 0}
                >
                  Move up
                </Button>
              </form>
              <form action={movePlacementAction}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="direction" value="down" />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={index === rows.length - 1}
                >
                  Move down
                </Button>
              </form>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
