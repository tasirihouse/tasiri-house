import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ContentTable } from "@/components/cms/content/content-table";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TITLE_STATUS_VALUES, statusLabel } from "@/lib/cms/title-status";
import { prisma } from "@/lib/prisma";
import { can, canAnywhere } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Content",
};

const PAGE_SIZE = 20;

type SearchParams = Promise<{
  kind?: string | string[];
  status?: string | string[];
  q?: string | string[];
  page?: string | string[];
}>;

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function CmsContentPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "content.read")) redirect("/cms");

  const query = await searchParams;
  const kindRaw = one(query.kind);
  const kind = kindRaw === "SERIES" || kindRaw === "SINGLE" ? kindRaw : "all";
  const statusRaw = one(query.status);
  const status = (TITLE_STATUS_VALUES as readonly string[]).includes(statusRaw)
    ? statusRaw
    : "all";
  const q = one(query.q).slice(0, 80);
  const page = Math.max(1, Number.parseInt(one(query.page) || "1", 10) || 1);

  const brandIds = allowedBrandIds(
    ctx.principal,
    "content.read",
    ctx.brands,
    ctx.brandId,
  );
  const canCreate = ctx.brands.some(
    (brand) =>
      can(ctx.principal, "content.create", ctx.brandId ?? brand.id) &&
      can(ctx.principal, "media.upload", ctx.brandId ?? brand.id),
  );
  const canDelete = ctx.brands.some(
    (brand) =>
      can(ctx.principal, "content.archive", ctx.brandId ?? brand.id) ||
      can(ctx.principal, "content.update", ctx.brandId ?? brand.id),
  );

  const where = {
    brandId: { in: brandIds },
    ...(kind === "all" ? {} : { kind: kind as "SERIES" | "SINGLE" }),
    ...(status === "all"
      ? {}
      : { status: status as (typeof TITLE_STATUS_VALUES)[number] }),
    ...(q ? { name: { contains: q, mode: "insensitive" as const } } : {}),
  };

  const [total, titles] =
    brandIds.length === 0
      ? [0, []]
      : await Promise.all([
          prisma.title.count({ where }),
          prisma.title.findMany({
            where,
            orderBy: { updatedAt: "desc" },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            include: {
              brand: { select: { name: true, slug: true } },
              _count: { select: { episodes: true } },
            },
          }),
        ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);

  function hrefFor(next: {
    kind?: string;
    status?: string;
    q?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const nextKind = next.kind ?? kind;
    const nextStatus = next.status ?? status;
    const nextQ = next.q ?? q;
    const nextPage = next.page ?? 1;
    if (nextKind !== "all") params.set("kind", nextKind);
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextQ) params.set("q", nextQ);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/cms/content?${qs}` : "/cms/content";
  }

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Content"
        description="All movies and series in one place. Open a row to edit media, copy, and episodes."
      >
        {canCreate ? (
          <Link href="/cms/content/new" className={buttonVariants()}>
            Add video
          </Link>
        ) : null}
      </CmsPageHeader>

      <form
        action="/cms/content"
        className="border-hairline bg-linen mb-4 grid gap-3 rounded-2xl border p-3 sm:grid-cols-[1fr_10rem_10rem_auto]"
      >
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search titles"
          className="bg-background"
        />
        <Select name="kind" defaultValue={kind} aria-label="Type filter">
          <option value="all">All types</option>
          <option value="SERIES">Series</option>
          <option value="SINGLE">Movies</option>
        </Select>
        <Select name="status" defaultValue={status} aria-label="Status filter">
          <option value="all">All statuses</option>
          {TITLE_STATUS_VALUES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
            </option>
          ))}
        </Select>
        <button
          type="submit"
          className={buttonVariants({ variant: "outline" })}
        >
          Filter
        </button>
      </form>

      {brandIds.length === 0 ? (
        <p className="text-slate text-sm">
          Nothing in {ctx.brandLabel} is open to you.
        </p>
      ) : (
        <>
          <ContentTable
            canDelete={canDelete}
            rows={titles.map((title) => ({
              id: title.id,
              name: title.name,
              slug: title.slug,
              kind: title.kind,
              status: title.status,
              poster: title.poster,
              brandName: title.brand.name,
              brandSlug: title.brand.slug,
              episodeCount: title._count.episodes,
              updatedAt: title.updatedAt.toISOString(),
              watchHref:
                title.status === "PUBLISHED"
                  ? `/${title.brand.slug}/watch/${title.slug}`
                  : null,
            }))}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-slate text-sm">
              {total === 0
                ? "0 titles"
                : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, total)} of ${total}`}
            </p>
            {pageCount > 1 ? (
              <div className="flex items-center gap-2">
                {safePage > 1 ? (
                  <Link
                    href={hrefFor({ page: safePage - 1 })}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Previous
                  </Link>
                ) : null}
                <span className="text-slate text-sm">
                  Page {safePage} / {pageCount}
                </span>
                {safePage < pageCount ? (
                  <Link
                    href={hrefFor({ page: safePage + 1 })}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Next
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
