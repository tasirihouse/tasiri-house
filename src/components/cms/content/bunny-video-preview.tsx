"use client";

import { useEffect, useState } from "react";
import { Film } from "lucide-react";
import { cn } from "cn";
import {
  frameAspectClass,
  frameMaxWidthClass,
  type CmsFrame,
} from "@/lib/cms/frame";

type RemotePreview =
  { id: string; src: string } | { id: string; error: string };

export function BunnyVideoPreview({
  videoId,
  embedUrl,
  title,
  orientation = "LANDSCAPE",
  className,
}: {
  videoId?: string | null;
  embedUrl?: string | null;
  title: string;
  orientation?: CmsFrame;
  className?: string;
}) {
  const frameClass = cn(
    frameAspectClass(orientation),
    frameMaxWidthClass(orientation),
  );
  const [remote, setRemote] = useState<RemotePreview | null>(null);

  useEffect(() => {
    if (embedUrl || !videoId) return;

    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(
          `/api/cms/media/preview?videoId=${encodeURIComponent(videoId)}`,
        );
        const payload = (await response.json()) as {
          embedUrl?: string;
          error?: string;
        };
        if (!response.ok || !payload.embedUrl) {
          throw new Error(payload.error || "Preview unavailable.");
        }
        if (!cancelled) {
          setRemote({ id: videoId, src: payload.embedUrl });
        }
      } catch (err) {
        if (!cancelled) {
          setRemote({
            id: videoId,
            error: err instanceof Error ? err.message : "Preview unavailable.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [embedUrl, videoId]);

  const matched = remote && videoId && remote.id === videoId ? remote : null;
  const src = embedUrl ?? (matched && "src" in matched ? matched.src : null);
  const error =
    !embedUrl && matched && "error" in matched ? matched.error : null;

  if (!videoId && !embedUrl) {
    return (
      <div
        className={cn(
          "border-hairline bg-hero text-linen/60 flex flex-col items-center justify-center gap-2 rounded-2xl border",
          frameClass,
          className,
        )}
      >
        <Film className="size-6 opacity-50" aria-hidden />
        <span className="text-sm">No video yet</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={cn(
          "border-hairline bg-canvas text-slate flex items-center justify-center rounded-2xl border px-4 text-center text-sm",
          frameClass,
          className,
        )}
      >
        {error}
      </div>
    );
  }

  if (!src) {
    return (
      <div
        className={cn(
          "border-hairline bg-hero text-linen/60 flex items-center justify-center rounded-2xl border text-sm",
          frameClass,
          className,
        )}
      >
        Loading preview…
      </div>
    );
  }

  return (
    <div
      className={cn(
        "border-hairline bg-hero overflow-hidden rounded-2xl border",
        frameClass,
        className,
      )}
    >
      <iframe
        src={src}
        title={title}
        className="size-full border-0 bg-black"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
