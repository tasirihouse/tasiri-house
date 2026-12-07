import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { TitleEditor } from "@/components/cms/content/title-editor";
import { prisma } from "@/lib/prisma";
import { can } from "@/server/auth/rbac";
import { cmsPreviewEmbedUrl } from "@/server/bunny/playback";
import { categoryOptions } from "@/server/cms/categories";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

type Params = Promise<{ titleId: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  // Prisma/Neon may touch crypto while connecting — request-time only.
  await connection();
  const { titleId } = await params;
  const title = await prisma.title.findUnique({
    where: { id: titleId },
    select: { name: true },
  });
  return { title: title?.name ?? "Title" };
}

export default async function EditTitlePage({ params }: { params: Params }) {
  const { titleId } = await params;
  // Establish request IO before any Prisma work (Neon uses randomBytes).
  const ctx = await getCmsRequestContext();
  const [categories, title] = await Promise.all([
    categoryOptions(),
    prisma.title.findUnique({
      where: { id: titleId },
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        tags: { orderBy: { tag: "asc" } },
        episodes: { orderBy: { number: "asc" } },
      },
    }),
  ]);
  if (!title) notFound();
  if (ctx.brandId && title.brandId !== ctx.brandId) notFound();

  const mayRead = can(ctx.principal, "content.read", title.brandId);
  const mayUpdate = can(ctx.principal, "content.update", title.brandId);
  const mayPublish = can(ctx.principal, "content.publish", title.brandId);
  const mayArchive = can(ctx.principal, "content.archive", title.brandId);
  if (!mayRead && !mayUpdate && !mayPublish && !mayArchive) redirect("/cms");

  const feature = title.kind === "SINGLE" ? title.episodes[0] : null;
  const watchHref =
    title.status === "PUBLISHED"
      ? `/${title.brand.slug}/watch/${title.slug}`
      : null;

  return (
    <TitleEditor
      brandName={title.brand.name}
      brandSlug={title.brand.slug}
      watchHref={watchHref}
      categories={categories}
      permissions={{
        update: mayUpdate,
        publish: mayPublish,
        archive: mayArchive,
        delete: mayArchive || mayUpdate,
      }}
      title={{
        id: title.id,
        brandId: title.brandId,
        name: title.name,
        slug: title.slug,
        kind: title.kind,
        orientation: title.orientation,
        category: title.category,
        tagline: title.tagline,
        synopsis: title.synopsis,
        badge: title.badge ?? "",
        ageLabel: title.ageLabel ?? "",
        year: title.year,
        poster: title.poster,
        freeThrough: title.freeThrough,
        viewsLabel: title.viewsLabel,
        likesLabel: title.likesLabel,
        savesLabel: title.savesLabel,
        tags: title.tags.map((tag) => tag.tag).join(", "),
        status: title.status,
        publishedAt: title.publishedAt,
        trailerBunnyVideoId: title.trailerBunnyVideoId,
        trailerEmbedUrl: title.trailerBunnyVideoId
          ? cmsPreviewEmbedUrl(title.trailerBunnyVideoId)
          : null,
        featureBunnyVideoId: feature?.bunnyVideoId ?? null,
        featureEmbedUrl: feature?.bunnyVideoId
          ? cmsPreviewEmbedUrl(feature.bunnyVideoId)
          : null,
        featureDurationLabel: feature?.durationLabel ?? null,
      }}
      episodes={title.episodes.map((episode) => ({
        id: episode.id,
        number: episode.number,
        seasonNumber: episode.seasonNumber,
        name: episode.name,
        plot: episode.plot,
        durationLabel: episode.durationLabel,
        poster: episode.poster,
        bunnyVideoId: episode.bunnyVideoId,
        embedUrl: episode.bunnyVideoId
          ? cmsPreviewEmbedUrl(episode.bunnyVideoId)
          : null,
      }))}
    />
  );
}
