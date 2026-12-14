const STREAM_THUMBNAIL =
  /^https:\/\/[^/]+\.b-cdn\.net\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/thumbnail\.jpg(?:\?.*)?$/i;

export function streamThumbnailVideoId(url: string | null | undefined) {
  const match = url?.trim().match(STREAM_THUMBNAIL);
  return match?.[1] ?? null;
}

export function cmsThumbnailSrc(videoId: string) {
  return `/api/cms/media/thumbnail?videoId=${encodeURIComponent(videoId)}`;
}

export function publicThumbnailSrc(videoId: string) {
  return `/api/media/thumbnail?videoId=${encodeURIComponent(videoId)}`;
}

export function posterPreviewSource(
  src?: string | null,
  videoId?: string | null,
) {
  const streamFromSrc = streamThumbnailVideoId(src);
  if (src?.trim() && !streamFromSrc) {
    return { displaySrc: src, videoId: "" };
  }

  const resolvedVideoId = videoId || streamFromSrc || "";
  return {
    displaySrc: resolvedVideoId
      ? cmsThumbnailSrc(resolvedVideoId)
      : (src ?? ""),
    videoId: resolvedVideoId,
  };
}

export function displayCmsImage(url: string) {
  const videoId = streamThumbnailVideoId(url);
  return videoId ? cmsThumbnailSrc(videoId) : url;
}

export function displayPublicImage(url: string) {
  const videoId = streamThumbnailVideoId(url);
  return videoId ? publicThumbnailSrc(videoId) : url;
}
