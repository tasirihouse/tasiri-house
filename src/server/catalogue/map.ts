import type {
  ContentCategory,
  WatchEpisode,
  WatchTitle,
} from "@/lib/player-content";
import { displayPublicImage } from "@/lib/bunny-thumbnail";
import type { BrandSlug } from "@/lib/landing-content";

const CATEGORY_LABEL: Record<string, string> = {
  DRAMA: "Drama",
  THRILLER: "Thriller",
  COMEDY: "Comedy",
  DOCUMENTARY: "Documentary",
  ACTION: "Action",
  MYSTERY: "Mystery",
  MUSIC: "Music",
  ROMANCE: "Romance",
};

export type StoredCategory = string;

export function categoryLabel(category: string): ContentCategory {
  if (CATEGORY_LABEL[category]) {
    return CATEGORY_LABEL[category] as ContentCategory;
  }
  const pretty = category
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return (pretty || category) as ContentCategory;
}

export function categoryKey(label: string): StoredCategory | null {
  const entry = Object.entries(CATEGORY_LABEL).find(
    ([, value]) => value === label,
  );
  return entry?.[0] ?? null;
}

export type StoredTitle = {
  slug: string;
  kind: "SERIES" | "SINGLE";
  orientation: "PORTRAIT" | "LANDSCAPE";
  category: StoredCategory;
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
  episodes: {
    id: string;
    number: number;
    seasonNumber: number | null;
    name: string;
    plot: string;
    durationLabel: string;
    poster: string;
    src: string;
    bunnyVideoId: string | null;
  }[];
};

export function isBrandSlug(slug: string): slug is BrandSlug {
  return slug === "eko" || slug === "city";
}

/** The shape the title page and the watch page already render. */
export function toWatchTitle(record: StoredTitle): WatchTitle | null {
  if (!isBrandSlug(record.brand.slug)) return null;

  const episodes: WatchEpisode[] = record.episodes
    .slice()
    .sort((a, b) => a.number - b.number)
    .map((episode) => ({
      id: episode.id,
      number: episode.number,
      title: episode.name,
      plot: episode.plot,
      durationLabel: episode.durationLabel,
      locked: episode.number > record.freeThrough,
      src: episode.src,
      poster: displayPublicImage(episode.poster),
      bunnyVideoId: episode.bunnyVideoId ?? undefined,
    }));

  return {
    id: record.slug,
    slug: record.slug,
    brand: record.brand.slug,
    kind: record.kind === "SERIES" ? "series" : "single",
    orientation: record.orientation === "PORTRAIT" ? "portrait" : "landscape",
    category: categoryLabel(record.category),
    title: record.name,
    tagline: record.tagline,
    synopsis: record.synopsis,
    tags: record.tags.map((tag) => tag.tag),
    viewsLabel: record.viewsLabel,
    likesLabel: record.likesLabel,
    savesLabel: record.savesLabel,
    badge: record.badge ?? undefined,
    ageLabel: record.ageLabel ?? undefined,
    year: String(record.year),
    poster: displayPublicImage(record.poster),
    freeThrough: record.freeThrough,
    episodeCount: episodes.length,
    episodes,
  };
}

export function relatedTitles(
  catalogue: WatchTitle[],
  brand: BrandSlug,
  current: WatchTitle,
  limit = 8,
): WatchTitle[] {
  const sister: BrandSlug = brand === "eko" ? "city" : "eko";

  const score = (item: WatchTitle) => {
    let value = 0;
    if (item.category === current.category) value += 3;
    value += item.tags.filter((tag) => current.tags.includes(tag)).length;
    if (item.brand === brand) value += 2;
    return value;
  };

  const ranked = (station: BrandSlug) =>
    catalogue
      .filter((item) => item.brand === station && item.slug !== current.slug)
      .sort((a, b) => score(b) - score(a));

  const mixed: WatchTitle[] = [];
  const seen = new Set<string>();
  for (const item of [...ranked(brand), ...ranked(sister)]) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    mixed.push(item);
    if (mixed.length >= limit) break;
  }
  return mixed;
}
