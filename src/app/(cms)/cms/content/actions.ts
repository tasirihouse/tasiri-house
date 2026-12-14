"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@generated/prisma/client";
import { parseLagosDateTime } from "@/lib/cms/lagos-time";
import {
  permissionForStatus,
  type TitleStatusValue,
} from "@/lib/cms/title-status";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";
import { ForbiddenError } from "@/server/auth/errors";
import { can, type Principal } from "@/server/auth/rbac";
import { releaseBunnyMedia } from "@/server/bunny/cleanup";
import { bunnyThumbnailUrl } from "@/server/bunny/stream";
import { getCmsRequestContext } from "@/server/cms/context";
import { categoryExists } from "@/server/cms/categories";
import {
  parseEpisodeInput,
  parseTitleInput,
  TitleInputError,
  type ParsedTitleInput,
} from "@/server/cms/title-input";

export type CatalogueFormState = { error?: string } | null;

function clientIp(headerStore: Headers) {
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    null
  );
}

function revalidateCatalogue(input: {
  brandSlug: string;
  slug: string;
  titleId?: string;
}) {
  revalidatePath("/");
  revalidatePath("/eko");
  revalidatePath("/city");
  revalidatePath(`/${input.brandSlug}/title/${input.slug}`);
  revalidatePath(`/${input.brandSlug}/watch/${input.slug}`);
  revalidatePath("/cms/content");
  if (input.titleId) revalidatePath(`/cms/content/${input.titleId}`);
  revalidatePath("/cms/homepage");
  revalidatePath("/cms/categories");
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

function resolvePublishedAt(
  status: TitleStatusValue,
  raw: string,
  existing: Date | null,
) {
  const parsed = raw ? parseLagosDateTime(raw) : null;
  if (raw && !parsed) {
    throw new TitleInputError("That publish time is not valid.");
  }
  if (status === "SCHEDULED") {
    if (!parsed) {
      throw new TitleInputError(
        "Choose when this should go live. Times are Lagos.",
      );
    }
    return parsed;
  }
  if (status === "PUBLISHED") return parsed ?? existing ?? new Date();
  return existing;
}

function assertStatusChange(
  principal: Principal,
  brandId: string,
  status: TitleStatusValue,
  creating: boolean,
) {
  if (creating && status === "DRAFT") return;
  if (!can(principal, permissionForStatus(status), brandId)) {
    throw new ForbiddenError("You cannot set that status.");
  }
}

function titleData(input: ParsedTitleInput, publishedAt: Date | null) {
  return {
    brandId: input.brandId,
    name: input.name,
    slug: input.slug,
    kind: input.kind,
    orientation: input.orientation,
    category: input.category,
    tagline: input.tagline,
    synopsis: input.synopsis,
    badge: input.badge,
    ageLabel: input.ageLabel,
    year: input.year,
    poster: input.poster,
    freeThrough: input.freeThrough,
    viewsLabel: input.viewsLabel,
    likesLabel: input.likesLabel,
    savesLabel: input.savesLabel,
    status: input.status,
    publishedAt,
    tags: {
      create: input.tags.map((tag) => ({ tag })),
    },
  };
}

export async function createTitleAction(
  _previous: CatalogueFormState,
  formData: FormData,
): Promise<CatalogueFormState> {
  try {
    const input = parseTitleInput(formData);
    const ctx = await getCmsRequestContext();
    const headerStore = await headers();
    if (ctx.brandId && input.brandId !== ctx.brandId) {
      return { error: "Switch to that station before adding a title there." };
    }
    if (!can(ctx.principal, "content.create", input.brandId)) {
      return { error: "You cannot add titles for that station." };
    }
    if (!(await categoryExists(input.category))) {
      return { error: "Choose a category." };
    }
    assertStatusChange(ctx.principal, input.brandId, input.status, true);
    const publishedAt = resolvePublishedAt(
      input.status,
      input.publishedAtRaw,
      null,
    );
    const brand = await prisma.brand.findFirst({
      where: { id: input.brandId, status: "ACTIVE" },
      select: { slug: true },
    });
    if (!brand) return { error: "Choose a station." };

    const created = await prisma.$transaction(async (tx) => {
      const title = await tx.title.create({
        data: titleData(input, publishedAt),
      });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.create",
          entityType: "Title",
          entityId: title.id,
          brandId: title.brandId,
          after: { name: title.name, slug: title.slug, status: title.status },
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

export async function updateTitleAction(
  _previous: CatalogueFormState,
  formData: FormData,
): Promise<CatalogueFormState> {
  try {
    const input = parseTitleInput(formData);
    const titleId = String(formData.get("titleId") ?? "");
    const ctx = await getCmsRequestContext();
    const headerStore = await headers();
    const current = await prisma.title.findUnique({
      where: { id: titleId },
      include: { brand: { select: { slug: true } } },
    });
    if (!current) return { error: "That title is gone." };
    if (ctx.brandId && current.brandId !== ctx.brandId) {
      return { error: "That title is outside the station you are viewing." };
    }
    if (input.brandId !== current.brandId) {
      return { error: "A title stays on the station it was created for." };
    }

    const mayUpdate = can(ctx.principal, "content.update", current.brandId);
    const statusChanged = input.status !== current.status;
    if (!mayUpdate && !statusChanged && !input.publishedAtRaw) {
      return { error: "You cannot edit this title." };
    }
    if (mayUpdate && !(await categoryExists(input.category))) {
      return { error: "Choose a category." };
    }
    if (statusChanged) {
      assertStatusChange(ctx.principal, current.brandId, input.status, false);
    }
    const mayPublish = can(ctx.principal, "content.publish", current.brandId);
    const publishedAt =
      mayPublish || statusChanged
        ? resolvePublishedAt(
            input.status,
            input.publishedAtRaw,
            current.publishedAt,
          )
        : current.publishedAt;

    const previousSlug = current.slug;
    const previousPoster = current.poster;
    await prisma.$transaction(async (tx) => {
      if (mayUpdate) {
        await tx.titleTag.deleteMany({ where: { titleId: current.id } });
        await tx.title.update({
          where: { id: current.id },
          data: {
            ...titleData(input, publishedAt),
            brandId: current.brandId,
          },
        });
      } else {
        await tx.title.update({
          where: { id: current.id },
          data: {
            status: input.status,
            publishedAt,
          },
        });
      }
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: statusChanged
            ? permissionForStatus(input.status)
            : "content.update",
          entityType: "Title",
          entityId: current.id,
          brandId: current.brandId,
          before: {
            name: current.name,
            slug: current.slug,
            status: current.status,
            freeThrough: current.freeThrough,
          },
          after: mayUpdate
            ? { name: input.name, slug: input.slug, status: input.status }
            : { status: input.status },
          ip: clientIp(headerStore),
        },
        tx,
      );
    });

    if (mayUpdate && previousPoster !== input.poster) {
      await releaseBunnyMedia({ imageUrls: [previousPoster] });
    }

    revalidateCatalogue({
      brandSlug: current.brand.slug,
      slug: mayUpdate ? input.slug : current.slug,
      titleId: current.id,
    });
    if (mayUpdate && previousSlug !== input.slug) {
      revalidatePath(`/${current.brand.slug}/title/${previousSlug}`);
      revalidatePath(`/${current.brand.slug}/watch/${previousSlug}`);
    }
    redirect(`/cms/content/${current.id}`);
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

async function editableTitle(titleId: string) {
  const ctx = await getCmsRequestContext();
  const headerStore = await headers();
  const title = await prisma.title.findUnique({
    where: { id: titleId },
    select: {
      id: true,
      brandId: true,
      slug: true,
      brand: { select: { slug: true } },
    },
  });
  if (!title) throw new TitleInputError("That title is gone.");
  if (ctx.brandId && title.brandId !== ctx.brandId) {
    throw new ForbiddenError(
      "That title is outside the station you are viewing.",
    );
  }
  if (!can(ctx.principal, "content.update", title.brandId)) {
    throw new ForbiddenError();
  }
  return { ctx, ip: clientIp(headerStore), title };
}

function episodeRedirect(titleId: string, error?: string): never {
  const query = error ? `?error=${encodeURIComponent(error)}` : "";
  redirect(`/cms/content/${titleId}${query}#episodes`);
}

export async function saveEpisodeAction(formData: FormData) {
  const titleId = String(formData.get("titleId") ?? "");
  const episodeId = String(formData.get("episodeId") ?? "");
  try {
    const input = parseEpisodeInput(formData);
    const { ctx, ip, title } = await editableTitle(titleId);
    const existing = await prisma.episode.findFirst({
      where: { id: episodeId, titleId: title.id },
    });
    if (!existing) throw new TitleInputError("That episode is gone.");
    await prisma.$transaction(async (tx) => {
      await tx.episode.update({
        where: { id: existing.id },
        data: input,
      });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Episode",
          entityId: existing.id,
          brandId: title.brandId,
          before: { name: existing.name, number: existing.number },
          after: { name: input.name, number: existing.number },
          ip,
        },
        tx,
      );
    });
    await releaseBunnyMedia({
      videoIds: [
        existing.bunnyVideoId !== input.bunnyVideoId
          ? existing.bunnyVideoId
          : null,
        existing.trailerBunnyVideoId !== input.trailerBunnyVideoId
          ? existing.trailerBunnyVideoId
          : null,
      ],
      imageUrls: existing.poster !== input.poster ? [existing.poster] : [],
    });
    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
      titleId: title.id,
    });
  } catch (error) {
    const message = formError(error);
    if (message) episodeRedirect(titleId, message);
    throw error;
  }
  episodeRedirect(titleId);
}

export async function addEpisodeAction(formData: FormData) {
  const titleId = String(formData.get("titleId") ?? "");
  try {
    const input = parseEpisodeInput(formData);
    const { ctx, ip, title } = await editableTitle(titleId);
    const last = await prisma.episode.findFirst({
      where: { titleId: title.id },
      orderBy: { number: "desc" },
      select: { number: true },
    });
    const number = (last?.number ?? 0) + 1;
    await prisma.$transaction(async (tx) => {
      const episode = await tx.episode.create({
        data: { ...input, titleId: title.id, number },
      });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Episode",
          entityId: episode.id,
          brandId: title.brandId,
          after: { name: episode.name, number },
          ip,
        },
        tx,
      );
    });
    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
      titleId: title.id,
    });
  } catch (error) {
    const message = formError(error);
    if (message) episodeRedirect(titleId, message);
    throw error;
  }
  episodeRedirect(titleId);
}

export async function deleteEpisodeAction(formData: FormData) {
  const titleId = String(formData.get("titleId") ?? "");
  const episodeId = String(formData.get("episodeId") ?? "");
  try {
    const { ctx, ip, title } = await editableTitle(titleId);
    const existing = await prisma.episode.findFirst({
      where: { id: episodeId, titleId: title.id },
    });
    if (!existing) throw new TitleInputError("That episode is gone.");
    await prisma.$transaction(async (tx) => {
      await tx.episode.delete({ where: { id: existing.id } });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Episode",
          entityId: existing.id,
          brandId: title.brandId,
          before: { name: existing.name, number: existing.number },
          ip,
        },
        tx,
      );
    });
    await releaseBunnyMedia({
      videoIds: [existing.bunnyVideoId, existing.trailerBunnyVideoId],
      imageUrls: [existing.poster],
    });
    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
      titleId: title.id,
    });
  } catch (error) {
    const message = formError(error);
    if (message) episodeRedirect(titleId, message);
    throw error;
  }
  episodeRedirect(titleId);
}

export type DeleteResult = { error?: string } | null;

export async function deleteEpisodeByIdAction(input: {
  titleId: string;
  episodeId: string;
}): Promise<DeleteResult> {
  try {
    const { ctx, ip, title } = await editableTitle(input.titleId);
    const existing = await prisma.episode.findFirst({
      where: { id: input.episodeId, titleId: title.id },
    });
    if (!existing) return { error: "That episode is already gone." };
    await prisma.$transaction(async (tx) => {
      await tx.episode.delete({ where: { id: existing.id } });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Episode",
          entityId: existing.id,
          brandId: title.brandId,
          before: { name: existing.name, number: existing.number },
          ip,
        },
        tx,
      );
    });
    await releaseBunnyMedia({
      videoIds: [existing.bunnyVideoId, existing.trailerBunnyVideoId],
      imageUrls: [existing.poster],
    });
    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
      titleId: title.id,
    });
    return null;
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function deleteTitleAction(
  titleId: string,
): Promise<DeleteResult> {
  try {
    const ctx = await getCmsRequestContext();
    const headerStore = await headers();
    const title = await prisma.title.findUnique({
      where: { id: titleId },
      select: {
        id: true,
        name: true,
        slug: true,
        brandId: true,
        kind: true,
        poster: true,
        trailerBunnyVideoId: true,
        brand: { select: { slug: true } },
        episodes: {
          select: {
            poster: true,
            bunnyVideoId: true,
            trailerBunnyVideoId: true,
          },
        },
      },
    });
    if (!title) return { error: "That title is already gone." };
    if (ctx.brandId && title.brandId !== ctx.brandId) {
      return { error: "That title is outside the station you are viewing." };
    }
    if (
      !can(ctx.principal, "content.archive", title.brandId) &&
      !can(ctx.principal, "content.update", title.brandId)
    ) {
      return { error: "You cannot delete that title." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.title.delete({ where: { id: title.id } });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.archive",
          entityType: "Title",
          entityId: title.id,
          brandId: title.brandId,
          before: {
            name: title.name,
            slug: title.slug,
            kind: title.kind,
          },
          ip: clientIp(headerStore),
        },
        tx,
      );
    });

    await releaseBunnyMedia({
      videoIds: [
        title.trailerBunnyVideoId,
        ...title.episodes.flatMap((episode) => [
          episode.bunnyVideoId,
          episode.trailerBunnyVideoId,
        ]),
      ],
      imageUrls: [
        title.poster,
        ...title.episodes.map((episode) => episode.poster),
      ],
    });

    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
    });
    return null;
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function saveTitleMediaAction(
  _previous: CatalogueFormState,
  formData: FormData,
): Promise<CatalogueFormState> {
  try {
    const titleId = String(formData.get("titleId") ?? "").trim();
    const { ctx, ip, title } = await editableTitle(titleId);
    const full = await prisma.title.findUnique({
      where: { id: title.id },
      select: {
        id: true,
        kind: true,
        poster: true,
        trailerBunnyVideoId: true,
        episodes: {
          orderBy: { number: "asc" },
          take: 1,
          select: {
            id: true,
            bunnyVideoId: true,
            durationLabel: true,
            poster: true,
            src: true,
          },
        },
      },
    });
    if (!full) return { error: "That title is gone." };

    const uploadedPoster = String(formData.get("poster") ?? "")
      .trim()
      .slice(0, 500);

    const bunnyVideoId =
      String(formData.get("bunnyVideoId") ?? "")
        .trim()
        .slice(0, 80) || null;
    const durationLabel = String(formData.get("durationLabel") ?? "")
      .trim()
      .slice(0, 20);
    const trailerBunnyVideoId =
      String(formData.get("trailerBunnyVideoId") ?? "")
        .trim()
        .slice(0, 80) || null;
    const clearMain = String(formData.get("clearMainVideo") ?? "") === "1";
    const clearTrailer = String(formData.get("clearTrailer") ?? "") === "1";

    const { bunnyPlaylistSrc } = await import("@/server/bunny/stream");
    const nextTrailerId = clearTrailer
      ? null
      : (trailerBunnyVideoId ?? full.trailerBunnyVideoId);
    const feature = full.episodes[0];
    const previousMainId = feature?.bunnyVideoId ?? null;
    const nextMainId =
      full.kind === "SINGLE"
        ? clearMain
          ? null
          : (bunnyVideoId ?? previousMainId)
        : previousMainId;

    const poster =
      uploadedPoster ||
      (full.kind === "SINGLE" && nextMainId
        ? bunnyThumbnailUrl(nextMainId)
        : "") ||
      "";
    if (!poster) {
      return {
        error:
          full.kind === "SINGLE"
            ? "Upload a poster, or keep the film so its thumbnail can be used."
            : "Poster is required.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.title.update({
        where: { id: full.id },
        data: {
          poster,
          trailerBunnyVideoId: nextTrailerId,
        },
      });

      if (full.kind === "SINGLE" && full.episodes[0]) {
        const feature = full.episodes[0];
        if (clearMain) {
          await tx.episode.update({
            where: { id: feature.id },
            data: {
              bunnyVideoId: null,
              src: "",
              poster,
            },
          });
        } else if (bunnyVideoId) {
          await tx.episode.update({
            where: { id: feature.id },
            data: {
              bunnyVideoId,
              src: bunnyPlaylistSrc(bunnyVideoId),
              durationLabel: durationLabel || feature.durationLabel,
              poster,
            },
          });
        } else if (poster !== feature.poster) {
          await tx.episode.update({
            where: { id: feature.id },
            data: { poster },
          });
        }
      }

      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Title",
          entityId: full.id,
          brandId: title.brandId,
          after: {
            poster,
            bunnyVideoId: clearMain ? null : bunnyVideoId,
            trailerBunnyVideoId: clearTrailer ? null : trailerBunnyVideoId,
          },
          ip,
        },
        tx,
      );
    });

    await releaseBunnyMedia({
      videoIds: [
        previousMainId !== nextMainId ? previousMainId : null,
        full.trailerBunnyVideoId !== nextTrailerId
          ? full.trailerBunnyVideoId
          : null,
      ],
      imageUrls: [
        full.poster !== poster ? full.poster : null,
        feature?.poster && feature.poster !== poster ? feature.poster : null,
      ],
    });

    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
      titleId: title.id,
    });
    redirect(`/cms/content/${title.id}`);
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function saveEpisodeMediaAction(
  _previous: CatalogueFormState,
  formData: FormData,
): Promise<CatalogueFormState> {
  try {
    const titleId = String(formData.get("titleId") ?? "").trim();
    const episodeId = String(formData.get("episodeId") ?? "").trim();
    const { ctx, ip, title } = await editableTitle(titleId);
    const existing = await prisma.episode.findFirst({
      where: { id: episodeId, titleId: title.id },
    });
    if (!existing) return { error: "That episode is gone." };

    const name = String(formData.get("name") ?? "")
      .trim()
      .slice(0, 160);
    const plot = String(formData.get("plot") ?? "")
      .trim()
      .slice(0, 4000);
    const poster = String(formData.get("poster") ?? "")
      .trim()
      .slice(0, 500);
    const durationLabel = String(formData.get("durationLabel") ?? "")
      .trim()
      .slice(0, 20);
    const bunnyVideoId =
      String(formData.get("bunnyVideoId") ?? "")
        .trim()
        .slice(0, 80) || null;
    const clearVideo = String(formData.get("clearVideo") ?? "") === "1";
    const seasonRaw = String(formData.get("seasonNumber") ?? "").trim();
    let seasonNumber: number | null = null;
    if (seasonRaw) {
      seasonNumber = Number.parseInt(seasonRaw, 10);
      if (
        !Number.isInteger(seasonNumber) ||
        seasonNumber < 1 ||
        seasonNumber > 50
      ) {
        return { error: "Season number must be from 1 to 50." };
      }
    }

    if (!name) return { error: "Episode name is required." };
    if (!plot) return { error: "Plot is required." };
    if (!poster) return { error: "Poster is required." };
    if (!durationLabel) return { error: "Duration is required." };

    const { bunnyPlaylistSrc } = await import("@/server/bunny/stream");
    const nextBunny = clearVideo
      ? null
      : (bunnyVideoId ?? existing.bunnyVideoId);
    const nextSrc = nextBunny
      ? bunnyPlaylistSrc(nextBunny)
      : existing.src.startsWith("bunny://")
        ? ""
        : existing.src;

    await prisma.$transaction(async (tx) => {
      await tx.episode.update({
        where: { id: existing.id },
        data: {
          name,
          plot,
          poster,
          durationLabel,
          seasonNumber,
          bunnyVideoId: nextBunny,
          src: nextSrc || existing.src,
        },
      });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "content.update",
          entityType: "Episode",
          entityId: existing.id,
          brandId: title.brandId,
          after: { name, bunnyVideoId: nextBunny },
          ip,
        },
        tx,
      );
    });

    await releaseBunnyMedia({
      videoIds:
        existing.bunnyVideoId !== nextBunny ? [existing.bunnyVideoId] : [],
      imageUrls: existing.poster !== poster ? [existing.poster] : [],
    });

    revalidateCatalogue({
      brandSlug: title.brand.slug,
      slug: title.slug,
      titleId: title.id,
    });
    redirect(`/cms/content/${title.id}#episodes`);
  } catch (error) {
    const message = formError(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function movePlacementAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const direction = formData.get("direction") === "up" ? -1 : 1;
  const ctx = await getCmsRequestContext();
  const headerStore = await headers();
  const current = await prisma.homepagePlacement.findUnique({
    where: { id },
  });
  if (!current) redirect("/cms/homepage");
  if (ctx.brandId && current.brandId !== ctx.brandId) {
    redirect("/cms/homepage");
  }
  if (!can(ctx.principal, "homepage.manage", current.brandId)) {
    redirect("/cms/homepage");
  }

  const managesEveryStation = can(ctx.principal, "homepage.manage");
  const siblings = await prisma.homepagePlacement.findMany({
    where: {
      surface: current.surface,
      ...(ctx.brandId
        ? { brandId: ctx.brandId }
        : managesEveryStation
          ? {}
          : { brandId: current.brandId }),
    },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  });
  const index = siblings.findIndex((row) => row.id === current.id);
  const neighbor = siblings[index + direction];
  if (!neighbor || !can(ctx.principal, "homepage.manage", neighbor.brandId)) {
    redirect("/cms/homepage");
  }

  await prisma.$transaction(async (tx) => {
    await tx.homepagePlacement.update({
      where: { id: current.id },
      data: { position: neighbor.position },
    });
    await tx.homepagePlacement.update({
      where: { id: neighbor.id },
      data: { position: current.position },
    });
    await writeAudit(
      {
        actorId: ctx.session.user.id,
        action: "homepage.manage",
        entityType: "HomepagePlacement",
        entityId: current.id,
        brandId: current.brandId,
        before: { position: current.position },
        after: { position: neighbor.position, swappedWith: neighbor.id },
        ip: clientIp(headerStore),
      },
      tx,
    );
  });

  revalidatePath("/");
  revalidatePath("/eko");
  revalidatePath("/city");
  revalidatePath("/cms/homepage");
  redirect("/cms/homepage");
}
