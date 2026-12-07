import type { PrismaClient } from "../generated/prisma/client";
import { heroSlides, liveChannels, trending } from "../src/lib/landing-content";
import {
  resolveWatchSlug,
  watchTitles,
  type ContentCategory,
} from "../src/lib/player-content";

const categoryKey: Record<
  ContentCategory,
  | "DRAMA"
  | "THRILLER"
  | "COMEDY"
  | "DOCUMENTARY"
  | "ACTION"
  | "MYSTERY"
  | "MUSIC"
  | "ROMANCE"
> = {
  Drama: "DRAMA",
  Thriller: "THRILLER",
  Comedy: "COMEDY",
  Documentary: "DOCUMENTARY",
  Action: "ACTION",
  Mystery: "MYSTERY",
  Music: "MUSIC",
  Romance: "ROMANCE",
};

/**
 * Loads the player catalogue once. Later runs leave edited rows alone.
 */
export async function seedCatalogue(prisma: PrismaClient) {
  const brands = await prisma.brand.findMany({
    select: { id: true, slug: true },
  });
  const brandId = new Map(brands.map((brand) => [brand.slug, brand.id]));

  for (const title of watchTitles) {
    const stationId = brandId.get(title.brand);
    if (!stationId) continue;
    const existing = await prisma.title.findUnique({
      where: { brandId_slug: { brandId: stationId, slug: title.slug } },
    });
    if (existing) continue;

    await prisma.title.create({
      data: {
        slug: title.slug,
        brandId: stationId,
        kind: title.kind === "series" ? "SERIES" : "SINGLE",
        orientation:
          title.orientation === "portrait" ? "PORTRAIT" : "LANDSCAPE",
        category: categoryKey[title.category],
        name: title.title,
        tagline: title.tagline,
        synopsis: title.synopsis,
        badge: title.badge ?? null,
        ageLabel: title.ageLabel ?? null,
        year: Number.parseInt(title.year, 10) || new Date().getFullYear(),
        poster: title.poster,
        freeThrough: title.freeThrough,
        viewsLabel: title.viewsLabel,
        likesLabel: title.likesLabel,
        savesLabel: title.savesLabel,
        status: "PUBLISHED",
        publishedAt: new Date(),
        tags: { create: title.tags.map((tag) => ({ tag })) },
        episodes: {
          create: title.episodes.map((episode) => ({
            number: episode.number,
            name: episode.title,
            plot: episode.plot,
            durationLabel: episode.durationLabel,
            poster: episode.poster,
            src: episode.src,
            bunnyVideoId: episode.bunnyVideoId ?? null,
          })),
        },
      },
    });
  }

  for (const [index, slide] of heroSlides.entries()) {
    const existing = await prisma.homepagePlacement.findUnique({
      where: { key: slide.id },
    });
    if (existing) continue;
    const slug = slide.href.split("/").filter(Boolean).pop();
    const stationId = brandId.get(slide.brandSlug);
    if (!slug || !stationId) continue;
    const title = await prisma.title.findUnique({
      where: { brandId_slug: { brandId: stationId, slug } },
    });
    if (!title) continue;
    await prisma.homepagePlacement.create({
      data: {
        key: slide.id,
        surface: "HERO",
        brandId: stationId,
        position: index,
        titleId: title.id,
        headline: slide.title,
        kicker: slide.brand,
        deck: slide.description,
        meta: slide.meta,
        castLine: slide.cast,
        image: slide.image,
        imageAlt: slide.imageAlt,
      },
    });
  }

  for (const [index, item] of trending.entries()) {
    const existing = await prisma.homepagePlacement.findUnique({
      where: { key: item.id },
    });
    if (existing) continue;
    const slug = resolveWatchSlug(item.id);
    if (!slug) continue;
    const title = await prisma.title.findFirst({ where: { slug } });
    if (!title) continue;
    const stationId =
      item.brand === "both" ? null : (brandId.get(item.brand) ?? null);
    await prisma.homepagePlacement.create({
      data: {
        key: item.id,
        surface: "TRENDING",
        brandId: stationId,
        showOnBoth: item.brand === "both",
        position: index,
        titleId: title.id,
        headline: item.title,
        kicker: item.categoryTag,
        meta: item.meta,
        image: item.image,
        imageAlt: item.title,
        rank: item.rank,
        genre: item.genre,
        yearLabel: item.year,
        resolution: item.resolution,
        synopsis: item.synopsis,
        badgeLabel: item.badge.label,
        badgeTone: item.badge.tone,
      },
    });
  }

  const keepSlugs = liveChannels.map((channel) => channel.id);

  for (const [index, channel] of liveChannels.entries()) {
    const stationId = brandId.get(channel.brand);
    if (!stationId) continue;
    await prisma.liveChannel.upsert({
      where: { slug: channel.id },
      create: {
        slug: channel.id,
        name: channel.name,
        label: channel.label,
        program: channel.program,
        brandId: stationId,
        image: channel.image,
        position: index,
      },
      update: {
        name: channel.name,
        label: channel.label,
        program: channel.program,
        brandId: stationId,
        image: channel.image,
        position: index,
      },
    });
  }

  await prisma.liveChannel.deleteMany({
    where: { slug: { notIn: keepSlugs } },
  });
}
