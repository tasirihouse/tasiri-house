import "server-only";

import { createHash } from "node:crypto";
import { env } from "@/lib/env";

const TUS_TTL_SECONDS = 60 * 60;

export class BunnyStreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BunnyStreamError";
  }
}

function requireStreamConfig() {
  const libraryId = env.BUNNY_LIBRARY_ID;
  const apiKey = env.BUNNY_API_KEY;
  if (!libraryId || !apiKey) {
    throw new BunnyStreamError(
      "Bunny Stream is not configured. Set BUNNY_LIBRARY_ID and BUNNY_API_KEY.",
    );
  }
  return { libraryId, apiKey };
}

export function bunnyThumbnailUrl(videoId: string) {
  const host = env.BUNNY_CDN_HOSTNAME;
  if (!host) return null;
  return `https://${host}/${videoId}/thumbnail.jpg`;
}

export function bunnyPlaylistSrc(videoId: string) {
  const host = env.BUNNY_CDN_HOSTNAME;
  if (!host) return `bunny://${videoId}`;
  return `https://${host}/${videoId}/playlist.m3u8`;
}

const BUNNY_VIDEO_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isBunnyVideoId(value: string) {
  return BUNNY_VIDEO_ID.test(value);
}

/** Remove a Stream video, including HLS files and Stream thumbnails. */
export async function deleteBunnyVideo(videoId: string) {
  if (!isBunnyVideoId(videoId)) {
    throw new BunnyStreamError("That Bunny video id is not valid.");
  }
  const { libraryId, apiKey } = requireStreamConfig();
  const response = await fetch(
    `https://video.bunnycdn.com/library/${libraryId}/videos/${encodeURIComponent(videoId)}`,
    {
      method: "DELETE",
      headers: {
        AccessKey: apiKey,
        Accept: "application/json",
      },
    },
  );

  if (response.ok || response.status === 404) return;

  const detail = await response.text().catch(() => "");
  throw new BunnyStreamError(
    `Could not delete Bunny video (${response.status}). ${detail.slice(0, 180)}`,
  );
}

/** Create an empty Bunny Stream video object, then upload bytes with TUS. */
export async function createBunnyVideo(title: string) {
  const { libraryId, apiKey } = requireStreamConfig();
  const response = await fetch(
    `https://video.bunnycdn.com/library/${libraryId}/videos`,
    {
      method: "POST",
      headers: {
        AccessKey: apiKey,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: title.slice(0, 200) || "Untitled upload" }),
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new BunnyStreamError(
      `Could not create Bunny video (${response.status}). ${detail.slice(0, 180)}`,
    );
  }

  const body = (await response.json()) as { guid?: string };
  if (!body.guid) {
    throw new BunnyStreamError("Bunny did not return a video id.");
  }

  return { libraryId, videoId: body.guid };
}

export function createTusUploadAuth(videoId: string) {
  const { libraryId, apiKey } = requireStreamConfig();
  const expires = Math.floor(Date.now() / 1000) + TUS_TTL_SECONDS;
  const signature = createHash("sha256")
    .update(`${libraryId}${apiKey}${expires}${videoId}`)
    .digest("hex");

  return {
    libraryId,
    videoId,
    expires,
    signature,
    endpoint: "https://video.bunnycdn.com/tusupload",
    thumbnailUrl: bunnyThumbnailUrl(videoId),
  };
}

export async function prepareBunnyUpload(title: string) {
  const created = await createBunnyVideo(title);
  return createTusUploadAuth(created.videoId);
}
