import "server-only";

import { prisma } from "@/lib/prisma";
import { deleteBunnyImage } from "@/server/bunny/storage";
import { deleteBunnyVideo, isBunnyVideoId } from "@/server/bunny/stream";

export type BunnyMediaRelease = {
  videoIds?: Array<string | null | undefined>;
  imageUrls?: Array<string | null | undefined>;
};

function unique(values: Array<string | null | undefined> | undefined) {
  return [
    ...new Set((values ?? []).map((value) => value?.trim()).filter(Boolean)),
  ] as string[];
}

function logCleanupError(kind: string, id: string, error: unknown) {
  console.error(`[bunny-cleanup] could not delete ${kind} ${id}`, error);
}

export async function catalogueUsesVideo(videoId: string) {
  const [title, episode] = await Promise.all([
    prisma.title.findFirst({
      where: { trailerBunnyVideoId: videoId },
      select: { id: true },
    }),
    prisma.episode.findFirst({
      where: {
        OR: [{ bunnyVideoId: videoId }, { trailerBunnyVideoId: videoId }],
      },
      select: { id: true },
    }),
  ]);
  return Boolean(title || episode);
}

export async function catalogueUsesImage(url: string) {
  const [title, episode, placement] = await Promise.all([
    prisma.title.findFirst({
      where: { poster: url },
      select: { id: true },
    }),
    prisma.episode.findFirst({
      where: { poster: url },
      select: { id: true },
    }),
    prisma.homepagePlacement.findFirst({
      where: { image: url },
      select: { id: true },
    }),
  ]);
  return Boolean(title || episode || placement);
}

/**
 * Best-effort Bunny cleanup after the catalogue no longer points at the file.
 * CMS deletes stay successful if Bunny is down or a file is already gone.
 */
export async function releaseBunnyMedia(input: BunnyMediaRelease) {
  const videoIds = unique(input.videoIds).filter(isBunnyVideoId);
  const imageUrls = unique(input.imageUrls);

  await Promise.all([
    ...videoIds.map(async (videoId) => {
      try {
        if (await catalogueUsesVideo(videoId)) return;
        await deleteBunnyVideo(videoId);
      } catch (error) {
        logCleanupError("video", videoId, error);
      }
    }),
    ...imageUrls.map(async (url) => {
      try {
        if (await catalogueUsesImage(url)) return;
        await deleteBunnyImage(url);
      } catch (error) {
        logCleanupError("image", url, error);
      }
    }),
  ]);
}

export async function discardUnusedBunnyVideo(videoId: string) {
  if (!isBunnyVideoId(videoId)) {
    throw new Error("That Bunny video id is not valid.");
  }
  if (await catalogueUsesVideo(videoId)) {
    return { deleted: false as const, reason: "in-use" as const };
  }
  await deleteBunnyVideo(videoId);
  return { deleted: true as const };
}

export async function discardUnusedBunnyImage(url: string) {
  if (!url.trim()) {
    throw new Error("Missing image url.");
  }
  if (await catalogueUsesImage(url)) {
    return { deleted: false as const, reason: "in-use" as const };
  }
  await deleteBunnyImage(url);
  return { deleted: true as const };
}
