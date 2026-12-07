import "server-only";

import { io } from "next/cache";
import { env } from "@/lib/env";
import type { WatchEpisode, WatchTitle } from "@/lib/player-content";
import { bunnyEmbedToken } from "@/server/bunny/embed-token";

/** Long enough for a feature to finish if the browser re-requests the file. */
const EMBED_TTL_SECONDS = 60 * 60 * 4;

export function signEmbedUrl(
  videoId: string,
  expires: number,
  options?: { autoplay?: boolean },
) {
  const libraryId = env.BUNNY_LIBRARY_ID;
  const key = env.BUNNY_TOKEN_KEY;
  if (!libraryId || !key) return null;

  const token = bunnyEmbedToken(key, videoId, expires);
  const query = new URLSearchParams({
    token,
    expires: String(expires),
    autoplay: options?.autoplay === false ? "false" : "true",
    preload: "true",
  });

  return `https://player.mediadelivery.net/embed/${libraryId}/${videoId}?${query}`;
}

/** Short-lived CMS preview embed. Safe to show after an upload finishes encoding. */
export function cmsPreviewEmbedUrl(videoId: string) {
  const expires = Math.floor(Date.now() / 1000) + 60 * 30;
  return signEmbedUrl(videoId, expires, { autoplay: false });
}

/**
 * Direct CDN urls from this library return 403 unless the referrer is Bunny's
 * own player. The signed embed is the URL the watch page can actually play.
 * Locked episodes are left unsigned so a playback URL is never issued for them.
 */
export async function attachBunnyEmbeds(
  title: WatchTitle,
): Promise<WatchTitle> {
  const needsEmbed = title.episodes.some(
    (episode) => episode.bunnyVideoId && !episode.locked,
  );
  if (!needsEmbed || !env.BUNNY_LIBRARY_ID || !env.BUNNY_TOKEN_KEY) {
    return title;
  }

  await io();
  const expires = Math.floor(Date.now() / 1000) + EMBED_TTL_SECONDS;

  return {
    ...title,
    episodes: title.episodes.map((episode) => withEmbed(episode, expires)),
  };
}

function withEmbed(episode: WatchEpisode, expires: number): WatchEpisode {
  if (!episode.bunnyVideoId || episode.locked) return episode;
  const embedUrl = signEmbedUrl(episode.bunnyVideoId, expires);
  if (!embedUrl) return episode;
  return { ...episode, embedUrl };
}
