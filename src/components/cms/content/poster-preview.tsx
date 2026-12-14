"use client";

import { useEffect, useState } from "react";
import { ImageIcon } from "lucide-react";
import { posterPreviewSource } from "@/lib/bunny-thumbnail";
import { cn } from "cn";

const RETRY_MS = 2000;
const FAIL_AFTER_ATTEMPTS = 20;

export function PosterPreview({
  src,
  videoId,
  alt = "",
  className,
}: {
  src?: string | null;
  videoId?: string | null;
  alt?: string;
  className?: string;
}) {
  const preview = posterPreviewSource(src, videoId);
  const resolvedVideoId = preview.videoId;
  const displaySrc = preview.displaySrc;
  const identity = `${displaySrc}|${resolvedVideoId}`;
  const [seenIdentity, setSeenIdentity] = useState(identity);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(!resolvedVideoId);

  if (identity !== seenIdentity) {
    setSeenIdentity(identity);
    setAttempt(0);
    setReady(!resolvedVideoId);
  }

  const failed =
    Boolean(resolvedVideoId) && !ready && attempt >= FAIL_AFTER_ATTEMPTS;

  useEffect(() => {
    if (!resolvedVideoId || ready) return;

    const timer = window.setInterval(() => {
      setAttempt((value) => value + 1);
    }, RETRY_MS);

    return () => window.clearInterval(timer);
  }, [ready, resolvedVideoId]);

  if (!displaySrc) return null;

  return (
    <div className="space-y-2">
      {!ready ? (
        <div
          className={cn(
            "border-hairline bg-hero text-linen/70 flex flex-col items-center justify-center gap-2 px-4 text-center",
            className,
          )}
        >
          <ImageIcon className="size-6 opacity-50" aria-hidden />
          <p className="text-sm">
            {failed
              ? "The video thumbnail is not available yet."
              : "Preparing the video thumbnail…"}
          </p>
        </div>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- CMS poster / proxied Stream thumbnail */}
      <img
        key={`${displaySrc}-${attempt}`}
        src={resolvedVideoId ? `${displaySrc}&attempt=${attempt}` : displaySrc}
        alt={alt}
        className={cn(className, !ready && "hidden")}
        onLoad={(event) => {
          if (resolvedVideoId && event.currentTarget.naturalWidth < 2) {
            setReady(false);
            return;
          }
          setReady(true);
        }}
        onError={() => {
          setReady(false);
        }}
      />
      {ready && resolvedVideoId ? (
        <p className="text-slate text-xs">
          Using the video thumbnail as the poster.
        </p>
      ) : null}
    </div>
  );
}
