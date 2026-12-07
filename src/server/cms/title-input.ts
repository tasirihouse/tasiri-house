import { slugify } from "@/lib/cms/slug";
import { isTitleStatus, type TitleStatusValue } from "@/lib/cms/title-status";

export class TitleInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TitleInputError";
  }
}

export type StoredCategoryInput = string;

export type ParsedTitleInput = {
  brandId: string;
  name: string;
  slug: string;
  kind: "SERIES" | "SINGLE";
  orientation: "PORTRAIT" | "LANDSCAPE";
  category: StoredCategoryInput;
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
  tags: string[];
  status: TitleStatusValue;
  publishedAtRaw: string;
};

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, max);
}

function required(value: string, label: string) {
  if (!value) throw new TitleInputError(`${label} is required.`);
  return value;
}

export function parseTitleInput(formData: FormData): ParsedTitleInput {
  const name = required(text(formData, "name", 120), "Name");
  const requestedSlug = text(formData, "slug", 80);
  const slug = slugify(requestedSlug || name);
  if (!slug) throw new TitleInputError("Choose an address for this title.");

  const kind = text(formData, "kind", 16);
  if (kind !== "SERIES" && kind !== "SINGLE") {
    throw new TitleInputError("Choose series or movie.");
  }

  const orientation = text(formData, "orientation", 16);
  if (orientation !== "PORTRAIT" && orientation !== "LANDSCAPE") {
    throw new TitleInputError("Choose an orientation.");
  }

  const category = text(formData, "category", 40).toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{1,39}$/.test(category)) {
    throw new TitleInputError("Choose a category.");
  }

  const status = text(formData, "status", 20);
  if (!isTitleStatus(status)) {
    throw new TitleInputError("Choose a status.");
  }

  const year = Number.parseInt(text(formData, "year", 4), 10);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new TitleInputError("Year needs to be between 1900 and 2100.");
  }

  const freeThrough = Number.parseInt(
    text(formData, "freeThrough", 4) || "0",
    10,
  );
  if (!Number.isInteger(freeThrough) || freeThrough < 0 || freeThrough > 500) {
    throw new TitleInputError("Viewer access must be a number from 0 to 500.");
  }

  const tags = [
    ...new Set(
      text(formData, "tags", 500)
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
  if (tags.length > 12) throw new TitleInputError("Use at most 12 tags.");
  if (tags.some((tag) => tag.length > 40)) {
    throw new TitleInputError("Each tag must be 40 characters or fewer.");
  }

  return {
    brandId: required(text(formData, "brandId", 40), "Station"),
    name,
    slug,
    kind,
    orientation,
    category: category as StoredCategoryInput,
    tagline: required(text(formData, "tagline", 180), "Tagline"),
    synopsis: required(text(formData, "synopsis", 4000), "Synopsis"),
    badge: text(formData, "badge", 40) || null,
    ageLabel: text(formData, "ageLabel", 20) || null,
    year,
    poster: required(text(formData, "poster", 500), "Poster"),
    freeThrough,
    viewsLabel: text(formData, "viewsLabel", 20) || "0",
    likesLabel: text(formData, "likesLabel", 20) || "0",
    savesLabel: text(formData, "savesLabel", 20) || "0",
    tags,
    status,
    publishedAtRaw: text(formData, "publishedAt", 20),
  };
}

export function parseFreeThrough(raw: string) {
  const freeThrough = Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(freeThrough) || freeThrough < 0 || freeThrough > 500) {
    throw new TitleInputError("Viewer access must be a number from 0 to 500.");
  }
  return freeThrough;
}

export type ParsedEpisodeInput = {
  name: string;
  plot: string;
  durationLabel: string;
  poster: string;
  src: string;
  bunnyVideoId: string | null;
  trailerBunnyVideoId: string | null;
  seasonNumber: number | null;
};

export function parseEpisodeInput(formData: FormData): ParsedEpisodeInput {
  const seasonRaw = text(formData, "seasonNumber", 4);
  let seasonNumber: number | null = null;
  if (seasonRaw) {
    seasonNumber = Number.parseInt(seasonRaw, 10);
    if (
      !Number.isInteger(seasonNumber) ||
      seasonNumber < 1 ||
      seasonNumber > 50
    ) {
      throw new TitleInputError("Season number must be from 1 to 50.");
    }
  }

  const bunny = text(formData, "bunnyVideoId", 80);
  const trailer = text(formData, "trailerBunnyVideoId", 80);
  const src = text(formData, "src", 500);
  if (!bunny && !src) {
    throw new TitleInputError("Upload a video or provide a video file URL.");
  }

  return {
    name: required(text(formData, "name", 160), "Episode name"),
    plot: required(text(formData, "plot", 4000), "Plot"),
    durationLabel: required(text(formData, "durationLabel", 20), "Duration"),
    poster: required(text(formData, "poster", 500), "Poster"),
    src: src || (bunny ? `bunny://${bunny}` : ""),
    bunnyVideoId: bunny || null,
    trailerBunnyVideoId: trailer || null,
    seasonNumber,
  };
}
