import "server-only";

import { bunnyThumbnailUrl, isBunnyVideoId } from "@/server/bunny/stream";

const BUNNY_PLAYER_REFERER = "https://player.mediadelivery.net/";

export async function fetchBunnyThumbnail(videoId: string) {
  if (!isBunnyVideoId(videoId)) return null;
  const url = bunnyThumbnailUrl(videoId);
  if (!url) return null;

  const response = await fetch(url, {
    headers: {
      Referer: BUNNY_PLAYER_REFERER,
      Accept: "image/jpeg,image/*",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return { ok: false as const, status: response.status };
  }

  return {
    ok: true as const,
    status: 200,
    bytes: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") || "image/jpeg",
  };
}
