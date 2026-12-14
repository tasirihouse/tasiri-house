import type { BrandSlug, ContinueItem } from "@/lib/landing-content";
import type { TitleKind } from "@/lib/player-content";

/** One in-progress title per viewer (latest episode wins). */
export type WatchProgressRecord = {
  titleId: string;
  slug: string;
  brand: BrandSlug;
  kind: TitleKind;
  title: string;
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  image: string;
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: number;
};

export const CONTINUE_WATCHING_LIMIT = 20;
/** Default peek threshold before a title lands on Continue Watching. */
export const CONTINUE_WATCHING_MIN_SECONDS = 7;
/** Resume player seeks skip the final slice so “finished” does not loop the credits. */
export const CONTINUE_WATCHING_COMPLETE_RATIO = 0.92;

/** Short titles need a lower bar or they can never qualify (e.g. 8s reel vs 10s min). */
export function minWatchSeconds(durationSeconds: number): number {
  if (!(durationSeconds > 0)) return CONTINUE_WATCHING_MIN_SECONDS;
  return Math.min(
    CONTINUE_WATCHING_MIN_SECONDS,
    Math.max(1, durationSeconds * 0.12),
  );
}

export function watchProgressPercent(record: WatchProgressRecord): number {
  if (!(record.durationSeconds > 0)) return 0;
  return Math.min(
    100,
    Math.max(
      0,
      Math.round((record.positionSeconds / record.durationSeconds) * 100),
    ),
  );
}

export function formatRemaining(record: WatchProgressRecord): string {
  if (!(record.durationSeconds > 0)) return "In progress";
  const left = Math.max(
    0,
    Math.round(record.durationSeconds - record.positionSeconds),
  );
  if (left < 60) return `${left}s left`;
  const minutes = Math.round(left / 60);
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours}h ${rem}m left` : `${hours}h left`;
}

export function seasonEpisodeLabel(record: WatchProgressRecord): string {
  if (record.kind === "single") return "Feature";
  return `E${record.episodeNumber}`;
}

export function toContinueItem(record: WatchProgressRecord): ContinueItem {
  return {
    id: record.slug,
    title: record.title,
    episode: record.episodeTitle,
    remaining: formatRemaining(record),
    progress: watchProgressPercent(record),
    statusLabel: "Continue",
    brand: record.brand,
    seasonEpisode: seasonEpisodeLabel(record),
    image: record.image,
  };
}

export function isContinueEligible(record: WatchProgressRecord): boolean {
  // Keep finished titles on the rail — “just watched” should still show up.
  // Player resume uses COMPLETE_RATIO separately so we do not restart at the end.
  return record.positionSeconds >= minWatchSeconds(record.durationSeconds);
}

/** Upsert by title slug, newest first, capped. Drops finished titles. */
export function upsertWatchProgress(
  existing: WatchProgressRecord[],
  next: WatchProgressRecord,
): WatchProgressRecord[] {
  const without = existing.filter((item) => item.slug !== next.slug);
  if (!isContinueEligible(next)) {
    return without.slice(0, CONTINUE_WATCHING_LIMIT);
  }
  return [next, ...without].slice(0, CONTINUE_WATCHING_LIMIT);
}

export function listContinueItems(
  records: WatchProgressRecord[],
  brand?: BrandSlug,
): ContinueItem[] {
  return records
    .filter((record) => (brand ? record.brand === brand : true))
    .filter(isContinueEligible)
    .map(toContinueItem);
}

export function findWatchProgress(
  records: WatchProgressRecord[],
  slug: string,
  episodeNumber?: number,
): WatchProgressRecord | undefined {
  const match = records.find((record) => record.slug === slug);
  if (!match) return undefined;
  if (episodeNumber != null && match.episodeNumber !== episodeNumber) {
    return undefined;
  }
  return match;
}
