"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@generated/prisma/client";
import { slugify } from "@/lib/cms/slug";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";
import { ForbiddenError } from "@/server/auth/errors";
import { can } from "@/server/auth/rbac";
import { bunnyPlaylistSrc, bunnyThumbnailUrl } from "@/server/bunny/stream";
import { getCmsRequestContext } from "@/server/cms/context";
import { categoryExists } from "@/server/cms/categories";
import { TitleInputError } from "@/server/cms/title-input";

export type UploadFormState = { error?: string } | null;

function clientIp(headerStore: Headers) {
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    null
  );
}

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, max);
}

function required(value: string, label: string) {
  if (!value) throw new TitleInputError(`${label} is required.`);
  return value;
}

function formError(error: unknown) {
  if (error instanceof TitleInputError || error instanceof ForbiddenError) {
    return error.message;
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return "That address is already used on this station.";
  }
  return null;
}

function revalidateCatalogue(input: {
  brandSlug: string;
  slug: string;
  titleId: string;
}) {
  revalidatePath("/");
  revalidatePath("/eko");
  revalidatePath("/city");
  revalidatePath(`/${input.brandSlug}/title/${input.slug}`);
  revalidatePath(`/${input.brandSlug}/watch/${input.slug}`);
  revalidatePath("/cms/content");
  revalidatePath(`/cms/content/${input.titleId}`);
  revalidatePath("/cms/homepage");
  revalidatePath("/cms/categories");
}

function parseBunnyId(raw: string, label: string) {
  const value = raw.trim();
  if (!value) throw new TitleInputError(`${label} is required.`);
  if (value.length > 80) throw new TitleInputError(`${label} looks invalid.`);
  return value;
}

function parseOptionalBunnyId(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  if (value.length > 80) throw new TitleInputError("Trailer id looks invalid.");
  return value;
}

function parseTitleMeta(formData: FormData) {
  const name = required(text(formData, "name", 120), "Title");
  const slug = slugify(text(formData, "slug", 80) || name);
  if (!slug) throw new TitleInputError("Choose an address for this title.");

  const category = text(formData, "category", 40).toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{1,39}$/.test(category)) {
    throw new TitleInputError("Choose a category.");
  }
  const orientation = text(formData, "orientation", 16);
  if (orientation !== "PORTRAIT" && orientation !== "LANDSCAPE") {
    throw new TitleInputError("Choose an orientation.");
  }
  const year = Number.parseInt(text(formData, "year", 4), 10);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new TitleInputError("Year needs to be between 1900 and 2100.");
  }

  const tags = [
    ...new Set(
      text(formData, "tags", 500)
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ].slice(0, 12);

  const freeThrough = Number.parseInt(
    text(formData, "freeThrough", 4) || "0",
    10,
  );
  if (!Number.isInteger(freeThrough) || freeThrough < 0 || freeThrough > 500) {
    throw new TitleInputError("Viewer access must be a number from 0 to 500.");
  }

  return {
    name,
    slug,
    category,
    orientation: orientation as "PORTRAIT" | "LANDSCAPE",
    year,
    tagline: required(text(formData, "tagline", 180), "Tagline"),
    synopsis: required(text(formData, "synopsis", 4000), "Synopsis"),
    badge: text(formData, "badge", 40) || null,
    ageLabel: text(formData, "ageLabel", 20) || null,
    tags,
    freeThrough,
  };
}

async function assertCategory(key: string) {
  if (!(await categoryExists(key))) {
    throw new TitleInputError("Choose a category.");
  }
}

async function assertCanCreate(brandId: string) {
  const ctx = await getCmsRequestContext();
  if (ctx.brandId && brandId !== ctx.brandId) {
    throw new TitleInputError(
      "Switch to that station before adding content there.",
    );
  }
  if (!can(ctx.principal, "content.create", brandId)) {
    throw new ForbiddenError("You cannot add titles for that station.");
  }
  if (!can(ctx.principal, "media.upload", brandId)) {
    throw new ForbiddenError("You cannot upload media for that station.");
  }
  return ctx;
}

type SeriesEpisodeDraft = {
  name: string;
  bunnyVideoId: string;
  durationLabel: string;
  poster: string;
};

function parseSeriesEpisodeDrafts(raw: string): SeriesEpisodeDraft[] {
  if (!raw.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new TitleInputError("Episode drafts look invalid.");
  }
  if (!Array.isArray(parsed)) {
    throw new TitleInputError("Episode drafts look invalid.");
  }
  if (parsed.length > 40) {
    throw new TitleInputError("Add at most 40 episodes in one go.");
  }

  return parsed.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new TitleInputError(`Episode ${index + 1} looks invalid.`);
    }
    const row = item as Record<string, unknown>;
    const name = String(row.name ?? "")
      .trim()
      .slice(0, 160);
    const bunnyVideoId = String(row.bunnyVideoId ?? "")
      .trim()
      .slice(0, 80);
    const durationLabel = String(row.durationLabel ?? "")
      .trim()
      .slice(0, 20);
    const poster = String(row.poster ?? "")
      .trim()
      .slice(0, 500);
    if (!name) {
      throw new TitleInputError(`Episode ${index + 1} needs a name.`);
    }
    if (!bunnyVideoId) {
      throw new TitleInputError(`Episode ${index + 1} needs a video.`);
    }
    if (!durationLabel) {
      throw new TitleInputError(`Episode ${index + 1} needs a duration.`);
    }
    return {
      name,
      bunnyVideoId,
      durationLabel,
      poster: poster || bunnyThumbnailUrl(bunnyVideoId) || "",
    };
  });
}

export async function createSeriesFromUploadAction(
  _previous: UploadFormState,
  formData: FormData,
): Promise<UploadFormState> {
  try {
    const brandId = required(text(formData, "brandId", 40), "Station");
    const ctx = await assertCanCreate(brandId);
    const headerStore = await headers();
    const meta = parseTitleMeta(formData);
    await assertCategory(meta.category);
    const poster = required(text(formData, "poster", 500), "Poster");
    const trailerBunnyVideoId = parseOptionalBunnyId(
      text(formData, "trailerBunnyVideoId", 80),
    );
    const episodeDrafts = parseSeriesEpisodeDrafts(
      text(formData, "episodesJson", 200_000),
    );
    for (const draft of episodeDrafts) {
      if (!draft.poster) draft.poster = poster;
    }

    const brand = await prisma.brand.findFirst({
      where: { id: brandId, status: "ACTIVE" },
      select: { slug: true },
    });
    if (!brand) return { error: "Choose a station." };

    const created = await prisma.$transaction(async (tx) => {
      const title = await tx.title.create({
        data: {
          brandId,
          name: meta.name,
          slug: meta.slug,
          kind: "SERIES",
          orientation: meta.orientation,
          category: meta.category,
          tagline: meta.tagline,
          synopsis: meta.synopsis,
          badge: meta.badge,
          ageLabel: meta.ageLabel,
          year: meta.year,
          poster,
          trailerBunnyVideoId,
          freeThrough: meta.freeThrough,
          status: "DRAFT",
          tags: { create: meta.tags.map((tag) => ({ tag })) },
          episodes:
            episodeDrafts.length === 0
              ? undefined
              : {
                  create: episodeDrafts.map((draft, index) => ({
                    number: index + 1,
                    name: draft.name,
                    plot: meta.synopsis,
                    durationLabel: draft.durationLabel,
                    poster: draft.poster || poster,
                    src: bunnyPlaylistSrc(draft.bunnyVideoId),
                    bunnyVideoId: draft.bunnyVideoId,
                  })),
                },
        },
      });

      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.create",
          entityType: "Title",
          entityId: title.id,
          brandId,
          after: {
            name: title.name,
            slug: title.slug,
            kind: "SERIES",
            freeThrough: title.freeThrough,
            trailerBunnyVideoId,
            episodeCount: episodeDrafts.length,
          },
          ip: clientIp(headerStore),
        },
        tx,
      );
      return title;
    });

    revalidateCatalogue({
      brandSlug: brand.slug,
      slug: created.slug,
      titleId: created.id,
    });
    redirect(`/cms/content/${created.id}`);
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function createMovieFromUploadAction(
  _previous: UploadFormState,
  formData: FormData,
): Promise<UploadFormState> {
  try {
    const brandId = required(text(formData, "brandId", 40), "Station");
    const ctx = await assertCanCreate(brandId);
    const headerStore = await headers();
    const meta = parseTitleMeta(formData);
    await assertCategory(meta.category);

    const bunnyVideoId = parseBunnyId(
      text(formData, "bunnyVideoId", 80),
      "Main video",
    );
    const durationLabel = required(
      text(formData, "durationLabel", 20),
      "Duration",
    );
    const poster =
      text(formData, "poster", 500) || bunnyThumbnailUrl(bunnyVideoId) || "";
    if (!poster) {
      throw new TitleInputError(
        "Upload a poster, or wait until the film thumbnail is ready.",
      );
    }

    const brand = await prisma.brand.findFirst({
      where: { id: brandId, status: "ACTIVE" },
      select: { slug: true },
    });
    if (!brand) return { error: "Choose a station." };

    const created = await prisma.$transaction(async (tx) => {
      const title = await tx.title.create({
        data: {
          brandId,
          name: meta.name,
          slug: meta.slug,
          kind: "SINGLE",
          orientation: meta.orientation,
          category: meta.category,
          tagline: meta.tagline,
          synopsis: meta.synopsis,
          badge: meta.badge,
          ageLabel: meta.ageLabel,
          year: meta.year,
          poster,
          freeThrough: meta.freeThrough,
          status: "DRAFT",
          tags: { create: meta.tags.map((tag) => ({ tag })) },
          episodes: {
            create: {
              number: 1,
              name: "Feature",
              plot: meta.synopsis,
              durationLabel,
              poster,
              src: bunnyPlaylistSrc(bunnyVideoId),
              bunnyVideoId,
            },
          },
        },
        include: { episodes: { select: { id: true } } },
      });

      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.create",
          entityType: "Title",
          entityId: title.id,
          brandId,
          after: {
            name: title.name,
            slug: title.slug,
            kind: "SINGLE",
            freeThrough: title.freeThrough,
            bunnyVideoId,
          },
          ip: clientIp(headerStore),
        },
        tx,
      );
      return title;
    });

    revalidateCatalogue({
      brandSlug: brand.slug,
      slug: created.slug,
      titleId: created.id,
    });
    redirect(`/cms/content/${created.id}`);
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function createEpisodeFromUploadAction(
  _previous: UploadFormState,
  formData: FormData,
): Promise<UploadFormState> {
  try {
    const ctx = await getCmsRequestContext();
    const headerStore = await headers();
    const titleId = required(text(formData, "titleId", 40), "Series");

    const series = await prisma.title.findUnique({
      where: { id: titleId },
      select: {
        id: true,
        brandId: true,
        slug: true,
        kind: true,
        poster: true,
        brand: { select: { slug: true } },
        episodes: {
          orderBy: { number: "desc" },
          take: 1,
          select: { number: true },
        },
      },
    });
    if (!series || series.kind !== "SERIES") {
      return { error: "Choose a series to add this episode to." };
    }
    if (ctx.brandId && series.brandId !== ctx.brandId) {
      return { error: "That series is outside the station you are viewing." };
    }
    if (
      !can(ctx.principal, "content.update", series.brandId) &&
      !can(ctx.principal, "content.create", series.brandId)
    ) {
      return { error: "You cannot add episodes for that station." };
    }
    if (!can(ctx.principal, "media.upload", series.brandId)) {
      return { error: "You cannot upload media for that station." };
    }

    const bunnyVideoId = parseBunnyId(
      text(formData, "bunnyVideoId", 80),
      "Episode video",
    );
    const durationLabel = required(
      text(formData, "durationLabel", 20),
      "Duration",
    );
    const poster =
      text(formData, "poster", 500) ||
      bunnyThumbnailUrl(bunnyVideoId) ||
      series.poster;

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

    const number = (series.episodes[0]?.number ?? 0) + 1;
    const episode = await prisma.$transaction(async (tx) => {
      const created = await tx.episode.create({
        data: {
          titleId: series.id,
          number,
          seasonNumber,
          name: required(text(formData, "name", 160), "Episode name"),
          plot: required(text(formData, "plot", 4000), "Plot"),
          durationLabel,
          poster,
          src: bunnyPlaylistSrc(bunnyVideoId),
          bunnyVideoId,
        },
      });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Episode",
          entityId: created.id,
          brandId: series.brandId,
          after: {
            name: created.name,
            number,
            bunnyVideoId,
          },
          ip: clientIp(headerStore),
        },
        tx,
      );
      return created;
    });

    revalidateCatalogue({
      brandSlug: series.brand.slug,
      slug: series.slug,
      titleId: series.id,
    });
    redirect(`/cms/content/${series.id}?added=${episode.id}#episodes`);
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}
