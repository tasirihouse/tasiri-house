"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { ArrowLeft, Bookmark, Heart, Lock, Share2 } from "lucide-react";
import { toast } from "sonner";
import { ContentUnlockDialog } from "@/components/player/content-unlock-dialog";
import { EpisodeGrid } from "@/components/player/episode-grid";
import { VideoPlayer } from "@/components/player/video-player";
import { useWatchResumeAt } from "@/hooks/use-continue-watching";
import type { BrandTheme } from "@/lib/brands";
import { CONTINUE_WATCHING_MIN_SECONDS } from "@/lib/continue-watching";
import { saveWatchProgress } from "@/lib/continue-watching-store";
import {
  episodeBatches,
  titleHref,
  watchHref,
  type WatchEpisode,
  type WatchTitle,
} from "@/lib/player-content";
import { cn } from "@/lib/utils";

function parseDurationLabel(label: string): number {
  const hours = label.match(/(\d+)\s*h/i);
  const minutes = label.match(/(\d+)\s*m/i);
  if (hours || minutes) {
    return (
      (hours ? Number.parseInt(hours[1]!, 10) * 3600 : 0) +
      (minutes ? Number.parseInt(minutes[1]!, 10) * 60 : 0)
    );
  }
  const parts = label.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  }
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0]! * 60 + parts[1]!;
  }
  return 0;
}

export function WatchExperience({
  brand,
  title,
  initialEpisodeNumber,
}: {
  brand: BrandTheme;
  title: WatchTitle;
  initialEpisodeNumber: number;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [lockedEpisode, setLockedEpisode] = useState<WatchEpisode | null>(null);

  const initial = useMemo(() => {
    const match = title.episodes.find(
      (episode) => episode.number === initialEpisodeNumber,
    );
    return match && !match.locked
      ? match
      : (title.episodes.find((episode) => !episode.locked) ??
          title.episodes[0]!);
  }, [title, initialEpisodeNumber]);

  const [episode, setEpisode] = useState(initial);
  const [batchIndex, setBatchIndex] = useState(() => {
    const batches = episodeBatches(title.episodes.length);
    const index = batches.findIndex(
      (batch) => initial.number >= batch.start && initial.number <= batch.end,
    );
    return Math.max(0, index);
  });

  const nextEpisode = title.episodes.find(
    (item) => item.number === episode.number + 1,
  );
  const hasNext = Boolean(nextEpisode);
  const synopsisText = title.kind === "single" ? title.synopsis : episode.plot;
  const shortSynopsis =
    synopsisText.length > 110
      ? `${synopsisText.slice(0, 110).trimEnd()}…`
      : synopsisText;
  const isDark = brand.mode === "dark";

  const resumeAt = useWatchResumeAt(title.slug, episode.number);

  const recordProgress = useCallback(
    (positionSeconds: number, durationSeconds: number) => {
      if (episode.locked) return;
      saveWatchProgress({
        titleId: title.id,
        slug: title.slug,
        brand: title.brand,
        kind: title.kind,
        title: title.title,
        episodeId: episode.id,
        episodeNumber: episode.number,
        episodeTitle: episode.title,
        image: episode.poster || title.poster,
        positionSeconds,
        durationSeconds:
          durationSeconds > 0
            ? durationSeconds
            : parseDurationLabel(episode.durationLabel),
        updatedAt: Date.now(),
      });
    },
    [episode, title],
  );

  // Bunny iframe does not expose time updates — record after a short dwell and
  // flush again on leave (Activity cleanup used to cancel the timer with no save).
  useEffect(() => {
    if (episode.locked || !episode.embedUrl) return;
    const durationSeconds =
      parseDurationLabel(episode.durationLabel) || 15 * 60;
    const startedAt = Date.now();
    let saved = false;

    const save = (positionSeconds: number) => {
      saved = true;
      recordProgress(positionSeconds, durationSeconds);
    };

    const timer = window.setTimeout(() => {
      save(CONTINUE_WATCHING_MIN_SECONDS);
    }, CONTINUE_WATCHING_MIN_SECONDS * 1000);

    return () => {
      window.clearTimeout(timer);
      const watched = (Date.now() - startedAt) / 1000;
      if (!saved && watched >= 1) {
        save(Math.max(watched, CONTINUE_WATCHING_MIN_SECONDS));
      }
    };
  }, [
    episode.id,
    episode.locked,
    episode.embedUrl,
    episode.durationLabel,
    recordProgress,
  ]);

  function selectEpisode(next: WatchEpisode) {
    if (next.locked) {
      setLockedEpisode(next);
      return;
    }
    setEpisode(next);
    startTransition(() => {
      router.replace(watchHref(brand.slug, title.slug, next.number), {
        scroll: false,
      });
    });
  }

  function playNext() {
    if (!nextEpisode) return;
    selectEpisode(nextEpisode);
  }

  return (
    <div className="relative flex flex-1 flex-col bg-[var(--brand-canvas)] text-[var(--brand-ink)] lg:h-[calc(100dvh-3.5625rem)] lg:overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 55% 45% at 18% 18%, color-mix(in oklab, var(--brand-primary) 22%, transparent), transparent 70%),
            radial-gradient(ellipse 45% 40% at 88% 8%, color-mix(in oklab, var(--brand-secondary) 16%, transparent), transparent 65%),
            linear-gradient(180deg, var(--brand-soft) 0%, var(--brand-canvas) 42%, var(--brand-canvas) 100%)
          `,
        }}
      />

      <div className="relative mx-auto grid w-full max-w-[1440px] flex-1 gap-0 lg:min-h-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.85fr)] lg:grid-rows-[minmax(0,1fr)]">
        <section className="relative flex flex-col justify-start px-3 pt-3 pb-4 sm:px-5 sm:pt-4 lg:h-full lg:min-h-0 lg:px-7 lg:py-5 xl:px-8">
          <nav className="mb-3 flex shrink-0 items-center gap-2 lg:mb-4">
            <Link
              href={`/${brand.slug}`}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition",
                isDark
                  ? "border-white/15 bg-black/45 text-white hover:bg-black/65"
                  : "border-[var(--brand-border)] bg-[var(--brand-card)]/90 text-[var(--brand-ink)] hover:border-[var(--brand-primary)]",
              )}
              aria-label={`Back to ${brand.name}`}
            >
              <ArrowLeft className="size-4" />
            </Link>
            <p className="min-w-0 truncate text-xs text-[var(--brand-muted)]">
              <Link
                href={`/${brand.slug}`}
                className="transition hover:text-[var(--brand-primary)]"
              >
                Home
              </Link>
              <span className="mx-1.5 opacity-50">/</span>
              <span className="text-[var(--brand-ink)]/75">
                {title.category}
              </span>
              <span className="mx-1.5 opacity-50">/</span>
              <Link
                href={titleHref(brand.slug, title.slug)}
                className="font-medium text-[var(--brand-ink)] transition hover:text-[var(--brand-primary)]"
              >
                {title.title}
              </Link>
            </p>
          </nav>

          <div className="flex w-full items-start justify-center lg:[container-type:size] lg:min-h-0 lg:flex-1">
            <div
              className={cn(
                "overflow-hidden rounded-2xl border shadow-[0_30px_80px_-40px_rgba(0,0,0,0.55)]",
                title.orientation === "portrait"
                  ? "aspect-[9/16] w-[min(100%,380px)] lg:w-[min(100cqw,calc(100cqh*9/16),26.25rem)]"
                  : "aspect-video w-full max-w-5xl lg:w-[min(100cqw,calc(100cqh*16/9),64rem)]",
                isDark
                  ? "border-white/10 bg-black"
                  : "border-[var(--brand-border)] bg-[#0c0c0c]",
              )}
            >
              {episode.locked ? (
                <LockedStage
                  poster={episode.poster}
                  title={title.title}
                  episodeNumber={episode.number}
                  onUnlock={() => setLockedEpisode(episode)}
                />
              ) : episode.embedUrl ? (
                <BunnyEmbed
                  src={episode.embedUrl}
                  title={`${title.title} — ${episode.title}`}
                />
              ) : (
                <>
                  {nextEpisode &&
                  !nextEpisode.locked &&
                  !nextEpisode.embedUrl ? (
                    <link rel="preload" as="video" href={nextEpisode.src} />
                  ) : null}
                  <VideoPlayer
                    key={episode.id}
                    src={episode.src}
                    poster={episode.poster}
                    orientation={title.orientation}
                    title={`${title.title} — ${episode.title}`}
                    startAt={resumeAt}
                    onProgress={({ positionSeconds, durationSeconds }) => {
                      recordProgress(positionSeconds, durationSeconds);
                    }}
                    onNext={hasNext ? playNext : undefined}
                    hasNext={hasNext}
                    onEnded={() => {
                      if (nextEpisode && !nextEpisode.locked) playNext();
                    }}
                  />
                </>
              )}
            </div>
          </div>
        </section>

        <aside className="relative flex flex-col border-t border-[var(--brand-border)] bg-[color-mix(in_oklab,var(--brand-card)_88%,transparent)] px-4 py-5 backdrop-blur-md sm:px-6 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:border-t-0 lg:border-l lg:py-6">
          <div className="mb-5 space-y-3">
            <p className="font-mono text-[10px] tracking-[0.16em] text-[var(--brand-muted)] uppercase">
              {brand.wordmark} · {title.category} ·{" "}
              {title.kind === "single"
                ? "Feature"
                : `Episode ${episode.number}`}
            </p>
            <h1 className="font-display text-2xl leading-tight font-bold tracking-[-0.02em] sm:text-[1.75rem]">
              {title.kind === "single"
                ? title.title
                : `Plot of Episode ${episode.number}`}
            </h1>
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--brand-muted)]">
              {synopsisOpen ? synopsisText : shortSynopsis}
              {synopsisText.length > 110 && (
                <button
                  type="button"
                  onClick={() => setSynopsisOpen((open) => !open)}
                  className="ml-1 font-semibold text-[var(--brand-primary)]"
                >
                  {synopsisOpen ? "Less" : "More"}
                </button>
              )}
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {title.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--brand-border)] bg-[var(--brand-card-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-muted)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="mb-6 flex items-center gap-5 border-b border-[var(--brand-border)] pb-5">
            <button
              type="button"
              onClick={() => {
                setLiked((value) => !value);
                toast.success(liked ? "Removed like" : "Liked");
              }}
              className="inline-flex items-center gap-2 text-sm text-[var(--brand-muted)] transition hover:text-[var(--brand-ink)]"
            >
              <Heart
                className={cn(
                  "size-4",
                  liked &&
                    "fill-[var(--brand-primary)] text-[var(--brand-primary)]",
                )}
              />
              {title.likesLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                setSaved((value) => !value);
                toast.success(
                  saved ? "Removed from library" : "Saved to library",
                );
              }}
              className="inline-flex items-center gap-2 text-sm text-[var(--brand-muted)] transition hover:text-[var(--brand-ink)]"
            >
              <Bookmark
                className={cn(
                  "size-4",
                  saved &&
                    "fill-[var(--brand-secondary)] text-[var(--brand-secondary)]",
                )}
              />
              {title.savesLabel}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  toast.success("Link copied");
                } catch {
                  toast.message("Share this watch link from your browser");
                }
              }}
              className="inline-flex items-center gap-2 text-sm text-[var(--brand-muted)] transition hover:text-[var(--brand-ink)]"
            >
              <Share2 className="size-4" />
              Share
            </button>
          </div>

          {title.kind === "series" ? (
            <div className="space-y-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">Episodes</h2>
                  <p className="text-xs text-[var(--brand-muted)]">
                    First {title.freeThrough} free · rest unlock with access
                  </p>
                </div>
                <Link
                  href={titleHref(brand.slug, title.slug)}
                  className="text-xs font-medium text-[var(--brand-primary)]"
                >
                  {title.title}
                </Link>
              </div>
              <EpisodeGrid
                title={title}
                activeNumber={episode.number}
                batchIndex={batchIndex}
                onBatchChange={setBatchIndex}
                onSelect={selectEpisode}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-card-alt)] p-4">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--brand-muted)] uppercase">
                Single feature
              </p>
              <h2 className="font-display mt-1 text-xl font-bold">
                {title.title}
              </h2>
              <p className="mt-2 text-sm text-[var(--brand-muted)]">
                {title.tagline}
              </p>
              <p className="mt-3 text-xs text-[var(--brand-muted)]">
                Runtime {episode.durationLabel}
              </p>
            </div>
          )}
        </aside>
      </div>

      <ContentUnlockDialog
        open={lockedEpisode !== null}
        onOpenChange={(open) => {
          if (!open) setLockedEpisode(null);
        }}
        poster={lockedEpisode?.poster ?? title.poster}
        contentTitle={title.title}
        stationName={brand.name}
        episodeNumber={lockedEpisode?.number}
        freeThrough={title.freeThrough}
        onConfirm={() =>
          toast.success("Unlock flow coming soon — entitlements next")
        }
      />
    </div>
  );
}

function BunnyEmbed({ src, title }: { src: string; title: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Activity hides the watch route with display:none — iframes keep playing.
  // Blank the src on hide; restore when the page becomes visible again.
  useLayoutEffect(() => {
    const iframe = iframeRef.current;
    if (iframe) iframe.src = src;
    return () => {
      if (iframe) iframe.src = "about:blank";
    };
  }, [src]);

  return (
    <iframe
      ref={iframeRef}
      title={title}
      className="size-full border-0 bg-black"
      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      // Bunny matches Allowed Domains against this origin. Keep the origin
      // visible so localhost / production hosts can be allowlisted.
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

function LockedStage({
  poster,
  title,
  episodeNumber,
  onUnlock,
}: {
  poster: string;
  title: string;
  episodeNumber: number;
  onUnlock: () => void;
}) {
  return (
    <div className="relative size-full overflow-hidden bg-black">
      <MediaImage
        src={poster}
        alt=""
        fill
        className="object-cover opacity-50"
        sizes="(max-width:1024px) 100vw, 60vw"
        priority
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/30" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center text-white">
        <span className="flex size-16 items-center justify-center rounded-full border border-white/20 bg-black/50 backdrop-blur-md">
          <Lock className="size-6" />
        </span>
        <div>
          <p className="font-display text-2xl font-bold">{title}</p>
          <p className="mt-1 text-sm text-white/65">
            Episode {episodeNumber} is locked
          </p>
        </div>
        <button
          type="button"
          onClick={onUnlock}
          className="rounded-full px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase"
          style={{ backgroundColor: "var(--brand-primary)" }}
        >
          Unlock to play
        </button>
      </div>
    </div>
  );
}
