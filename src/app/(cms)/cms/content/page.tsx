import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CmsPageHeader, CmsStatus } from "@/components/cms/cms-page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatWhen } from "@/lib/cms/format";
import { statusLabel } from "@/lib/cms/title-status";
import { prisma } from "@/lib/prisma";
import { can, canAnywhere } from "@/server/auth/rbac";
import { allowedBrandIds } from "@/server/cms/catalogue-scope";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: "Content",
};

type SearchParams = Promise<{
  kind?: string | string[];
  q?: string | string[];
}>;

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

const tabs = [
  { id: "series", label: "Series" },
  { id: "movies", label: "Movies" },
  { id: "episodes", label: "Episodes" },
] as const;

export default async function CmsContentPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "content.read")) redirect("/cms");

  const query = await searchParams;
  const kindRaw = one(query.kind);
  const kind = tabs.some((tab) => tab.id === kindRaw) ? kindRaw : "series";
  const q = one(query.q).slice(0, 80);
  const brandIds = allowedBrandIds(
    ctx.principal,
    "content.read",
    ctx.brands,
    ctx.brandId,
  );
  const canCreate = ctx.brands.some((brand) =>
    can(ctx.principal, "content.create", ctx.brandId ?? brand.id),
  );

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Content"
        description="Movies and series for this station. Episodes are one numbered list, with an optional season number for labels like S2 E2."
      >
        <div className="flex flex-wrap items-center gap-2">
          <form action="/cms/content" className="flex gap-2">
            <input type="hidden" name="kind" value={kind} />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search titles"
              className="border-hairline bg-linen w-48"
            />
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
          {canCreate ? (
            <Link href="/cms/content/new" className={buttonVariants()}>
              New title
            </Link>
          ) : null}
        </div>
      </CmsPageHeader>

      <div className="border-hairline mb-4 flex gap-1 border-b">
        {tabs.map((tab) => {
          const href = q
            ? `/cms/content?kind=${tab.id}&q=${encodeURIComponent(q)}`
            : `/cms/content?kind=${tab.id}`;
          const active = kind === tab.id;
          return (
            <Link
              key={tab.id}
              href={href}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${
                active
                  ? "border-ink text-ink font-medium"
                  : "text-slate border-transparent"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {brandIds.length === 0 ? (
        <p className="text-slate text-sm">
          Nothing in {ctx.brandLabel} is open to you.
        </p>
      ) : kind === "episodes" ? (
        <EpisodeTable brandIds={brandIds} q={q} />
      ) : (
        <TitleTable
          brandIds={brandIds}
          q={q}
          titleKind={kind === "movies" ? "SINGLE" : "SERIES"}
        />
      )}
    </div>
  );
}

async function TitleTable({
  brandIds,
  q,
  titleKind,
}: {
  brandIds: string[];
  q: string;
  titleKind: "SERIES" | "SINGLE";
}) {
  const titles = await prisma.title.findMany({
    where: {
      brandId: { in: brandIds },
      kind: titleKind,
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      brand: { select: { name: true } },
      _count: { select: { episodes: true } },
    },
  });

  if (titles.length === 0) {
    return (
      <p className="text-slate text-sm">
        {q ? `No titles matched “${q}”.` : "No titles in this tab yet."}
      </p>
    );
  }

  return (
    <section className="border-hairline bg-linen overflow-hidden rounded-2xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Station</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Episodes</TableHead>
            <TableHead>Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {titles.map((title) => (
            <TableRow key={title.id}>
              <TableCell className="font-medium">
                <Link
                  href={`/cms/content/${title.id}`}
                  className="hover:underline"
                >
                  {title.name}
                </Link>
                <span className="text-slate block text-xs">{title.slug}</span>
              </TableCell>
              <TableCell>{title.brand.name}</TableCell>
              <TableCell>
                <CmsStatus status={title.status} />
                <span className="sr-only">{statusLabel(title.status)}</span>
              </TableCell>
              <TableCell>{title._count.episodes}</TableCell>
              <TableCell className="text-slate">
                {formatWhen(title.updatedAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

async function EpisodeTable({
  brandIds,
  q,
}: {
  brandIds: string[];
  q: string;
}) {
  const episodes = await prisma.episode.findMany({
    where: {
      title: { brandId: { in: brandIds } },
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { title: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: [{ title: { name: "asc" } }, { number: "asc" }],
    take: 200,
    include: {
      title: {
        select: {
          id: true,
          name: true,
          brand: { select: { name: true } },
        },
      },
    },
  });

  if (episodes.length === 0) {
    return (
      <p className="text-slate text-sm">
        {q ? `No episodes matched “${q}”.` : "No episodes yet."}
      </p>
    );
  }

  return (
    <section className="border-hairline bg-linen overflow-hidden rounded-2xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Episode</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Station</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Video</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {episodes.map((episode) => (
            <TableRow key={episode.id}>
              <TableCell className="font-medium">
                <Link
                  href={`/cms/content/${episode.title.id}#episodes`}
                  className="hover:underline"
                >
                  {episode.seasonNumber
                    ? `S${episode.seasonNumber} E${episode.number}`
                    : `E${episode.number}`}{" "}
                  {episode.name}
                </Link>
              </TableCell>
              <TableCell>{episode.title.name}</TableCell>
              <TableCell>{episode.title.brand.name}</TableCell>
              <TableCell>{episode.durationLabel}</TableCell>
              <TableCell className="text-slate">
                {episode.bunnyVideoId ? "Bunny" : "File"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
