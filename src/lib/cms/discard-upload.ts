async function discard(path: string, body: Record<string, string>) {
  try {
    await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // Catalogue edits should keep working if Bunny cleanup is unavailable.
  }
}

export function discardUnusedBunnyVideo(videoId: string | null | undefined) {
  if (!videoId) return;
  void discard("/api/cms/media/delete-video", { videoId });
}

export function discardUnusedBunnyImage(url: string | null | undefined) {
  if (!url) return;
  void discard("/api/cms/media/delete-image", { url });
}
