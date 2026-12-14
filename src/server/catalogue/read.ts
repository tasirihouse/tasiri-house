import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import type {
  BrandSlug,
  HeroSlide,
  LiveChannel,
  TrendingItem,
} from "@/lib/landing-content";
import type { CatalogueSearchHit } from "@/lib/catalogue-search";
import type { WatchTitle } from "@/lib/player-content";
import { displayPublicImage } from "@/lib/bunny-thumbnail";
import { titleHref, watchHref } from "@/lib/player-content";
import { prisma } from "@/lib/prisma";
import {
  categoryLabel,
  isBrandSlug,
  relatedTitles,
  toWatchTitle,
  type StoredTitle,
} from "@/server/catalogue/map";
import { withDevDataCache } from "@/server/dev-data-cache";

/** Keeps public catalogue reads warm across local HMR / rapid navigations. */
const DEV_CATALOGUE_TTL_MS = 20_000;

const episodeSelect = {
  id: true,
  number: true,
  seasonNumber: true,
  name: true,
  plot: true,
  durationLabel: true,
  poster: true,
  src: true,
  bunnyVideoId: true,
} as const;

const titleInclude = {
  brand: { select: { slug: true } },
  tags: { select: { tag: true }, orderBy: { tag: "asc" as const } },
  episodes: { orderBy: { number: "asc" as const }, select: episodeSelect },
} as const;

async function requestNow() {
  await connection();
  return new Date();
}

function publishedWhere(now: Date) {
  return {
    OR: [
      { status: "PUBLISHED" as const },
      { status: "SCHEDULED" as const, publishedAt: { lte: now } },
    ],
  };
}

function asStored(row: {
  slug: string;
  kind: StoredTitle["kind"];
  orientation: StoredTitle["orientation"];
  category: StoredTitle["category"];
  name: string;
  tagline: string;
  synopsis: string;
  badge: string | null;
  ageLabel: string | null;
  year: number;
  poster: string;
  freeThrough: number;
  viewsLabel: string;
  likesLabel: string;
  savesLabel: string;
  brand: { slug: string };
  tags: { tag: string }[];
  episodes: StoredTitle["episodes"];
}): StoredTitle {
  return row;
}

export const getPublishedTitle = cache(
  async (brand: string, slug: string): Promise<WatchTitle | null> => {
    if (!isBrandSlug(brand)) return null;
    const row = await prisma.title.findFirst({
      where: {
        slug,
        brand: { slug: brand },
        ...publishedWhere(await requestNow()),
      },
      include: titleInclude,
    });
    if (!row) return null;
    return toWatchTitle(asStored(row));
  },
);

export const getRelatedPublishedTitles = cache(
  async (brand: BrandSlug, current: WatchTitle): Promise<WatchTitle[]> => {
    const rows = await prisma.title.findMany({
      where: publishedWhere(await requestNow()),
      include: {
        brand: { select: { slug: true } },
        tags: { select: { tag: true } },
      },
    });
    const catalogue = rows
      .map((row) => toWatchTitle(asStored({ ...row, episodes: [] })))
      .filter((title): title is WatchTitle => title !== null);
    return relatedTitles(catalogue, brand, current);
  },
);

const placementInclude = {
  brand: { select: { slug: true } },
  title: {
    select: {
      slug: true,
      name: true,
      tagline: true,
      likesLabel: true,
      viewsLabel: true,
      brand: { select: { slug: true } },
    },
  },
} as const;

function toHero(row: {
  key: string;
  kicker: string;
  headline: string;
  deck: string;
  meta: string;
  castLine: string;
  image: string;
  imageAlt: string;
  brand: { slug: string } | null;
  title: { slug: string; tagline: string; brand: { slug: string } };
}): HeroSlide | null {
  if (!row.brand || !isBrandSlug(row.brand.slug)) return null;
  if (!isBrandSlug(row.title.brand.slug)) return null;
  return {
    id: row.key,
    brand: row.kicker,
    brandSlug: row.brand.slug,
    title: row.headline,
    tagline: row.title.tagline,
    description: row.deck,
    meta: row.meta,
    cast: row.castLine,
    image: displayPublicImage(row.image),
    imageAlt: row.imageAlt || row.headline,
    href: titleHref(row.title.brand.slug, row.title.slug),
  };
}

function toTrending(row: {
  key: string;
  showOnBoth: boolean;
  kicker: string;
  headline: string;
  meta: string;
  image: string;
  rank: string;
  genre: string;
  yearLabel: string;
  resolution: string;
  synopsis: string;
  badgeLabel: string;
  badgeTone: string;
  brand: { slug: string } | null;
  title: {
    slug: string;
    likesLabel: string;
    viewsLabel: string;
    brand: { slug: string };
  };
}): TrendingItem | null {
  const home = row.title.brand.slug;
  if (!isBrandSlug(home)) return null;
  const tone =
    row.badgeTone === "eko" || row.badgeTone === "city"
      ? row.badgeTone
      : "neutral";
  const placementBrand = row.showOnBoth
    ? "both"
    : row.brand && isBrandSlug(row.brand.slug)
      ? row.brand.slug
      : "both";
  return {
    id: row.key,
    rank: row.rank,
    categoryTag: row.kicker,
    title: row.headline,
    genre: row.genre,
    meta: row.meta,
    year: row.yearLabel,
    resolution: row.resolution,
    badge: { label: row.badgeLabel, tone },
    brand: placementBrand,
    image: displayPublicImage(row.image),
    synopsis: row.synopsis,
    href: watchHref(home, row.title.slug),
    slug: row.title.slug,
    homeBrand: home,
    likesLabel: row.title.likesLabel,
    viewsLabel: row.title.viewsLabel,
  };
}

function toLive(row: {
  slug: string;
  name: string;
  label: string;
  program: string;
  image: string;
  brand: { slug: string };
}): LiveChannel | null {
  if (!isBrandSlug(row.brand.slug)) return null;
  return {
    id: row.slug,
    name: row.name,
    label: row.label,
    program: row.program,
    brand: row.brand.slug,
    image: displayPublicImage(row.image),
  };
}

type PublishedRailTitle = {
  slug: string;
  name: string;
  tagline: string;
  synopsis: string;
  poster: string;
  year: number;
  category: string;
  badge: string | null;
  likesLabel: string;
  viewsLabel: string;
  brand: { slug: string; name: string };
};

const publishedRailSelect = {
  slug: true,
  name: true,
  tagline: true,
  synopsis: true,
  poster: true,
  year: true,
  category: true,
  badge: true,
  likesLabel: true,
  viewsLabel: true,
  brand: { select: { slug: true, name: true } },
} as const;

function titleToHero(title: PublishedRailTitle): HeroSlide | null {
  if (!isBrandSlug(title.brand.slug)) return null;
  const genre = categoryName(title.category);
  return {
    id: `hero-${title.slug}`,
    brand: title.badge
      ? `${title.brand.name} · ${title.badge}`
      : title.brand.name,
    brandSlug: title.brand.slug,
    title: title.name,
    tagline: title.tagline,
    description: title.synopsis,
    meta: `${title.year} · ${genre}`,
    cast: "",
    image: displayPublicImage(title.poster),
    imageAlt: title.name,
    href: titleHref(title.brand.slug, title.slug),
  };
}

function titleToTrending(
  title: PublishedRailTitle,
  rank: string,
): TrendingItem | null {
  if (!isBrandSlug(title.brand.slug)) return null;
  const genre = categoryName(title.category);
  const tone =
    title.brand.slug === "eko" || title.brand.slug === "city"
      ? title.brand.slug
      : "neutral";
  return {
    id: `title-${title.slug}`,
    rank,
    categoryTag: genre.toUpperCase(),
    title: title.name,
    genre,
    meta: title.tagline,
    year: String(title.year),
    resolution: "HD",
    badge: { label: title.badge ?? "NEW", tone },
    brand: title.brand.slug,
    image: displayPublicImage(title.poster),
    synopsis: title.synopsis,
    href: watchHref(title.brand.slug, title.slug),
    slug: title.slug,
    homeBrand: title.brand.slug,
    likesLabel: title.likesLabel,
    viewsLabel: title.viewsLabel,
  };
}

export const getHouseRails = cache(async () =>
  withDevDataCache("catalogue:house-rails", DEV_CATALOGUE_TTL_MS, async () => {
    const now = await requestNow();
    const published = { title: publishedWhere(now) };
    const [heroes, cards, channels, publishedTitles] = await Promise.all([
      prisma.homepagePlacement.findMany({
        where: { surface: "HERO", ...published },
        orderBy: { position: "asc" },
        include: placementInclude,
      }),
      prisma.homepagePlacement.findMany({
        where: { surface: "TRENDING", ...published },
        orderBy: { position: "asc" },
        include: placementInclude,
      }),
      prisma.liveChannel.findMany({
        orderBy: { position: "asc" },
        include: { brand: { select: { slug: true } } },
      }),
      prisma.title.findMany({
        where: publishedWhere(now),
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        select: publishedRailSelect,
      }),
    ]);

    const heroFromPlacements = heroes
      .map(toHero)
      .filter((slide): slide is HeroSlide => slide !== null);
    const trendingFromPlacements = cards
      .map(toTrending)
      .filter((item): item is TrendingItem => item !== null);

    const hero =
      heroFromPlacements.length > 0
        ? heroFromPlacements
        : publishedTitles
            .map(titleToHero)
            .filter((slide): slide is HeroSlide => slide !== null);

    const placedTrendingSlugs = new Set(
      trendingFromPlacements.map((item) => item.slug),
    );
    const trendingFallback = publishedTitles.flatMap((title, index) => {
      if (placedTrendingSlugs.has(title.slug)) return [];
      const item = titleToTrending(
        title,
        String(trendingFromPlacements.length + index + 1).padStart(2, "0"),
      );
      return item ? [item] : [];
    });
    const trending =
      trendingFromPlacements.length > 0
        ? [...trendingFromPlacements, ...trendingFallback]
        : trendingFallback;

    return {
      hero,
      trending,
      live: channels
        .map(toLive)
        .filter((channel): channel is LiveChannel => channel !== null),
    };
  }),
);

export const getStationTrending = cache(async (brand: BrandSlug) =>
  withDevDataCache(
    `catalogue:station-trending:${brand}`,
    DEV_CATALOGUE_TTL_MS,
    async () => {
      const now = await requestNow();
      const [cards, publishedTitles] = await Promise.all([
        prisma.homepagePlacement.findMany({
          where: {
            surface: "TRENDING",
            showOnBoth: false,
            brand: { slug: brand },
            title: { ...publishedWhere(now), brand: { slug: brand } },
          },
          orderBy: { position: "asc" },
          include: placementInclude,
        }),
        prisma.title.findMany({
          where: {
            ...publishedWhere(now),
            brand: { slug: brand },
          },
          orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            slug: true,
            name: true,
            tagline: true,
            synopsis: true,
            poster: true,
            year: true,
            category: true,
            badge: true,
            likesLabel: true,
            viewsLabel: true,
            brand: { select: { slug: true } },
          },
        }),
      ]);

      const fromPlacements = cards
        .map(toTrending)
        .filter((item): item is TrendingItem => item !== null);
      const placedSlugs = new Set(fromPlacements.map((item) => item.slug));

      const fromCatalogue: TrendingItem[] = publishedTitles.flatMap((title) => {
        if (!isBrandSlug(title.brand.slug) || placedSlugs.has(title.slug)) {
          return [];
        }
        return [
          {
            id: `title-${title.slug}`,
            rank: "",
            categoryTag: categoryName(title.category),
            title: title.name,
            genre: categoryName(title.category),
            meta: title.tagline,
            year: String(title.year),
            resolution: "HD",
            badge: {
              label: title.badge ?? "NEW",
              tone: brand === "eko" || brand === "city" ? brand : "neutral",
            },
            brand,
            image: displayPublicImage(title.poster),
            synopsis: title.synopsis,
            href: watchHref(title.brand.slug, title.slug),
            slug: title.slug,
            homeBrand: title.brand.slug,
            likesLabel: title.likesLabel,
            viewsLabel: title.viewsLabel,
          },
        ];
      });

      return [...fromPlacements, ...fromCatalogue];
    },
  ),
);

export const getStationHero = cache(async (brand: BrandSlug) =>
  withDevDataCache(
    `catalogue:station-hero:${brand}`,
    DEV_CATALOGUE_TTL_MS,
    async () => {
      const now = await requestNow();
      const [slides, publishedTitles] = await Promise.all([
        prisma.homepagePlacement.findMany({
          where: {
            surface: "HERO",
            brand: { slug: brand },
            title: publishedWhere(now),
          },
          orderBy: { position: "asc" },
          include: placementInclude,
        }),
        prisma.title.findMany({
          where: {
            ...publishedWhere(now),
            brand: { slug: brand },
          },
          orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
          select: publishedRailSelect,
        }),
      ]);

      const fromPlacements = slides
        .map(toHero)
        .filter((slide): slide is HeroSlide => slide !== null);
      if (fromPlacements.length > 0) return fromPlacements;

      return publishedTitles
        .map(titleToHero)
        .filter((slide): slide is HeroSlide => slide !== null);
    },
  ),
);

export type { CatalogueSearchHit };

export const getCatalogueSearch = cache(
  async (brand?: BrandSlug): Promise<CatalogueSearchHit[]> =>
    withDevDataCache(
      `catalogue:search:${brand ?? "all"}`,
      DEV_CATALOGUE_TTL_MS,
      async () => {
        const [titles, channels] = await Promise.all([
          prisma.title.findMany({
            where: {
              ...publishedWhere(await requestNow()),
              ...(brand ? { brand: { slug: brand } } : {}),
            },
            orderBy: { name: "asc" },
            select: {
              slug: true,
              name: true,
              year: true,
              badge: true,
              poster: true,
              category: true,
              brand: { select: { slug: true, name: true } },
            },
          }),
          prisma.liveChannel.findMany({
            where: brand ? { brand: { slug: brand } } : {},
            orderBy: { position: "asc" },
            include: { brand: { select: { slug: true } } },
          }),
        ]);

        const titleHits: CatalogueSearchHit[] = titles.flatMap((title) => {
          if (!isBrandSlug(title.brand.slug)) return [];
          return [
            {
              id: title.slug,
              title: title.name,
              subtitle: `${categoryName(title.category)} · ${title.year} · ${title.brand.name}`,
              badge: title.badge ?? title.brand.name,
              image: displayPublicImage(title.poster),
              href: titleHref(title.brand.slug, title.slug),
            },
          ];
        });

        const liveHits: CatalogueSearchHit[] = channels.flatMap((channel) => {
          const live = toLive(channel);
          if (!live) return [];
          return [
            {
              id: live.id,
              title: live.name,
              subtitle: `Live · ${live.program}`,
              badge: "LIVE",
              image: live.image,
              href: `/${live.brand}`,
            },
          ];
        });

        return [...titleHits, ...liveHits];
      },
    ),
);

function categoryName(category: StoredTitle["category"]) {
  return categoryLabel(category);
}
