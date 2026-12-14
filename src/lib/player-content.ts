import type { BrandSlug } from "@/lib/landing-content";

export type VideoOrientation = "portrait" | "landscape";
export type TitleKind = "series" | "single";
export type ContentCategory =
  | "Drama"
  | "Thriller"
  | "Comedy"
  | "Documentary"
  | "Action"
  | "Mystery"
  | "Music"
  | "Romance";

export type WatchEpisode = {
  id: string;
  number: number;
  title: string;
  plot: string;
  durationLabel: string;
  locked: boolean;
  /** Direct MP4 for fast progressive playback */
  src: string;
  poster: string;
  /** Bunny Stream video guid. The watch page signs an embed URL for it. */
  bunnyVideoId?: string;
  /** Request-time signed player URL. Never stored in the catalogue. */
  embedUrl?: string;
};

export type WatchTitle = {
  id: string;
  slug: string;
  brand: BrandSlug;
  kind: TitleKind;
  orientation: VideoOrientation;
  category: ContentCategory;
  title: string;
  tagline: string;
  synopsis: string;
  tags: string[];
  viewsLabel: string;
  likesLabel: string;
  savesLabel: string;
  badge?: string;
  ageLabel?: string;
  year: string;
  poster: string;
  freeThrough: number;
  episodeCount: number;
  episodes: WatchEpisode[];
};

export const contentCategories: ContentCategory[] = [
  "Drama",
  "Thriller",
  "Comedy",
  "Documentary",
  "Action",
  "Mystery",
  "Music",
  "Romance",
];

/**
 * Legacy in-memory catalogue. Public title/watch pages read from Postgres.
 * Kept empty so seeds and client fallbacks do not reintroduce mock shows.
 */
export const watchTitles: WatchTitle[] = [];

const titleBySlug = new Map(watchTitles.map((title) => [title.slug, title]));

export function resolveWatchSlug(idOrSlug: string): string | null {
  if (titleBySlug.has(idOrSlug)) return idOrSlug;
  return null;
}

export function getWatchTitle(slug: string): WatchTitle | undefined {
  const resolved = resolveWatchSlug(slug);
  return resolved ? titleBySlug.get(resolved) : undefined;
}

export function getBrandWatchTitles(brand: BrandSlug): WatchTitle[] {
  return watchTitles.filter((title) => title.brand === brand);
}

/**
 * Title-page recommendations: same-brand first, then sister-TV picks.
 * Brand station grids stay brand-only; cross-TV discovery lives here.
 */
export function getRelatedWatchTitles(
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

  const sameBrand = getBrandWatchTitles(brand)
    .filter((item) => item.slug !== current.slug)
    .sort((a, b) => score(b) - score(a));

  const sisterBrand = getBrandWatchTitles(sister)
    .filter((item) => item.slug !== current.slug)
    .sort((a, b) => score(b) - score(a));

  const mixed: WatchTitle[] = [];
  const seen = new Set<string>();

  for (const item of [...sameBrand, ...sisterBrand]) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    mixed.push(item);
    if (mixed.length >= limit) break;
  }

  return mixed;
}

export function getTitlesByCategory(
  brand: BrandSlug,
  category: ContentCategory,
): WatchTitle[] {
  return getBrandWatchTitles(brand).filter(
    (title) => title.category === category,
  );
}

export function getWatchEpisode(
  title: WatchTitle,
  episodeNumber: number,
): WatchEpisode | undefined {
  return title.episodes.find((episode) => episode.number === episodeNumber);
}

export function titleHref(brand: BrandSlug, titleIdOrSlug: string) {
  const slug = resolveWatchSlug(titleIdOrSlug) ?? titleIdOrSlug;
  return `/${brand}/title/${slug}`;
}

export function watchHref(
  brand: BrandSlug,
  titleIdOrSlug: string,
  episode?: number,
) {
  const slug = resolveWatchSlug(titleIdOrSlug) ?? titleIdOrSlug;
  const base = `/${brand}/watch/${slug}`;
  if (episode && episode > 1) return `${base}?ep=${episode}`;
  return base;
}

export function episodeBatches(total: number, size = 50) {
  const batches: { label: string; start: number; end: number }[] = [];
  for (let start = 1; start <= total; start += size) {
    const end = Math.min(start + size - 1, total);
    batches.push({ label: `${start}-${end}`, start, end });
  }
  return batches;
}
