"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Bookmark,
  ChevronRight,
  Eye,
  Heart,
  Lock,
  Play,
  Share2,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { ContentUnlockDialog } from "@/components/player/content-unlock-dialog";
import type { BrandTheme } from "@/lib/brands";
import {
  titleHref,
  watchHref,
  type WatchEpisode,
  type WatchTitle,
} from "@/lib/player-content";
import { cn } from "@/lib/utils";

export function TitleDetail({
  brand,
  title,
  related,
}: {
  brand: BrandTheme;
  title: WatchTitle;
  related: WatchTitle[];
}) {
  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [liked, setLiked] = useState(false);
  const [lockedEpisode, setLockedEpisode] = useState<WatchEpisode | null>(null);

  const shortSynopsis =
    title.synopsis.length > 180
      ? `${title.synopsis.slice(0, 180).trimEnd()}…`
      : title.synopsis;

  const previewEpisodes = title.episodes.slice(0, 12);
  const watchStart = watchHref(brand.slug, title.slug);

  return (
    <div className="relative flex flex-1 flex-col bg-[var(--brand-canvas)] text-[var(--brand-ink)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-90"
        style={{
          background: `
            radial-gradient(ellipse 70% 80% at 85% 20%, color-mix(in oklab, var(--brand-primary) 18%, transparent), transparent 60%),
            radial-gradient(ellipse 50% 60% at 10% 0%, color-mix(in oklab, var(--brand-secondary) 14%, transparent), transparent 55%),
            linear-gradient(180deg, var(--brand-soft) 0%, var(--brand-canvas) 100%)
          `,
        }}
      />

      <div className="relative mx-auto w-full max-w-[1200px] px-4 pt-5 pb-14 sm:px-6 lg:px-10">
        <section className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(260px,340px)] lg:gap-12">
          <div className="order-2 space-y-5 lg:order-1">
            <div className="space-y-3">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[var(--brand-muted)] uppercase">
                {brand.wordmark} · {title.category} · {title.year}
              </p>
              <h1 className="font-display text-4xl leading-[0.95] font-bold tracking-[-0.03em] sm:text-5xl lg:text-[3.35rem]">
                {title.title}
              </h1>
              <p className="text-base font-medium text-[var(--brand-muted)] sm:text-lg">
                {title.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--brand-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-4 text-[var(--brand-primary)]" />
                {title.viewsLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="size-4 text-[var(--brand-secondary)]" />
                {title.savesLabel}
              </span>
              {title.kind === "series" ? (
                <span className="font-mono text-[11px] tracking-wide uppercase">
                  {title.episodeCount} episodes · first {title.freeThrough} free
                </span>
              ) : (
                <span className="font-mono text-[11px] tracking-wide uppercase">
                  Feature · {title.episodes[0]?.durationLabel}
                </span>
              )}
            </div>

            <p className="max-w-xl text-sm leading-relaxed whitespace-pre-wrap text-[var(--brand-ink)]/80 sm:text-[15px]">
              {synopsisOpen ? title.synopsis : shortSynopsis}
              {title.synopsis.length > 180 && (
                <button
                  type="button"
                  onClick={() => setSynopsisOpen((open) => !open)}
                  className="ml-1 font-semibold text-[var(--brand-primary)]"
                >
                  {synopsisOpen ? "Less" : "More"}
                </button>
              )}
            </p>

            <div className="flex flex-wrap gap-2">
              {title.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--brand-border)] bg-[var(--brand-card)] px-3 py-1.5 text-xs font-medium text-[var(--brand-muted)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={watchStart}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 text-sm font-bold tracking-wide shadow-sm transition hover:opacity-90 active:scale-[0.98]"
                style={{
                  backgroundColor: "var(--brand-cta-bg)",
                  color: "var(--brand-cta-ink)",
                }}
              >
                <Play className="size-4 fill-current" />
                Watch Now
              </Link>

              <IconAction
                label={saved ? "In My List" : "Add to List"}
                onClick={() => {
                  setSaved((value) => !value);
                  toast.success(
                    saved ? "Removed from My List" : "Added to My List",
                  );
                }}
              >
                <Bookmark className={cn("size-4", saved && "fill-current")} />
              </IconAction>

              <IconAction
                label="Share"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    toast.success("Link copied");
                  } catch {
                    toast.message("Share from your browser menu");
                  }
                }}
              >
                <Share2 className="size-4" />
              </IconAction>

              <IconAction
                label={liked ? "Liked" : "Like"}
                onClick={() => {
                  setLiked((value) => !value);
                  toast.success(liked ? "Removed like" : "Liked");
                }}
              >
                <Heart className={cn("size-4", liked && "fill-current")} />
              </IconAction>

              <IconAction
                label="Watch on Mobile"
                onClick={() =>
                  toast.message("Scan coming soon — open this page on mobile")
                }
              >
                <Smartphone className="size-4" />
              </IconAction>
            </div>
          </div>

          <div className="order-1 mx-auto w-full max-w-[320px] lg:order-2 lg:mx-0 lg:justify-self-end">
            <Link
              href={watchStart}
              className="group relative block aspect-[2/3] overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-card-alt)] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.45)]"
              aria-label={`Watch ${title.title}`}
            >
              <MediaImage
                src={title.poster}
                alt={title.title}
                fill
                priority
                className="object-cover transition duration-500 group-hover:scale-[1.03]"
                sizes="320px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="inline-flex size-14 items-center justify-center rounded-full bg-white/95 text-[#141413] shadow-md transition group-hover:scale-105">
                  <Play className="ml-0.5 size-5 fill-current" />
                </span>
              </span>
              {title.badge && (
                <span
                  className="absolute top-3 left-3 rounded-md px-2 py-1 text-[10px] font-bold tracking-wider text-white uppercase"
                  style={{ backgroundColor: "var(--brand-primary)" }}
                >
                  {title.badge}
                </span>
              )}
              {title.orientation === "portrait" && (
                <span className="absolute top-3 right-3 rounded-md bg-black/55 px-2 py-1 text-[10px] font-bold tracking-wider text-white/90 uppercase backdrop-blur-sm">
                  Vertical
                </span>
              )}
              <div className="absolute right-3 bottom-3 left-3">
                <p className="font-display text-2xl font-bold text-white drop-shadow">
                  {title.title}
                </p>
              </div>
            </Link>
          </div>
        </section>

        {title.kind === "series" && (
          <section className="mt-12 space-y-4">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-sm font-semibold tracking-tight sm:text-base">
                Full Episodes of {title.title}
                <span className="ml-1 text-[var(--brand-muted)]">
                  · {title.episodeCount}
                </span>
              </h2>
              <Link
                href={watchStart}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] transition hover:opacity-80"
              >
                All Episodes
                <ChevronRight className="size-3.5" />
              </Link>
            </div>

            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {previewEpisodes.map((episode) => (
                <EpisodeCard
                  key={episode.id}
                  brand={brand}
                  title={title}
                  episode={episode}
                  onLockedSelect={setLockedEpisode}
                />
              ))}
              <Link
                href={watchStart}
                className="flex h-[148px] w-[108px] shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-card-alt)] text-center transition hover:border-[var(--brand-primary)]"
              >
                <span className="text-xs font-semibold">All Episodes</span>
                <ChevronRight className="size-4 text-[var(--brand-primary)]" />
              </Link>
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-14 space-y-4">
            <h2 className="text-sm font-semibold tracking-tight sm:text-base">
              More to watch
            </h2>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={watchHref(item.brand, item.slug)}
                  className="group w-[42vw] max-w-[180px] shrink-0 space-y-2 sm:w-auto sm:max-w-none"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-card-alt)]">
                    <MediaImage
                      src={item.poster}
                      alt={item.title}
                      fill
                      className="object-cover transition duration-500 group-hover:scale-[1.04]"
                      sizes="180px"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    {item.brand !== brand.slug ? (
                      <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold tracking-wide text-white uppercase backdrop-blur-sm">
                        {item.brand === "eko" ? "EKO TV" : "City TV"}
                      </span>
                    ) : null}
                    <p className="font-display absolute right-2 bottom-2 left-2 text-sm font-bold text-white">
                      {item.title}
                    </p>
                  </div>
                  <p className="truncate text-xs text-[var(--brand-muted)]">
                    {item.category} · {item.viewsLabel} views
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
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

function IconAction({
  children,
  label,
  onClick,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--brand-border)] bg-[var(--brand-card)] text-[var(--brand-ink)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
    >
      {children}
    </button>
  );
}

function EpisodeCard({
  brand,
  title,
  episode,
  onLockedSelect,
}: {
  brand: BrandTheme;
  title: WatchTitle;
  episode: WatchEpisode;
  onLockedSelect: (episode: WatchEpisode) => void;
}) {
  const href = episode.locked
    ? titleHref(brand.slug, title.slug)
    : watchHref(brand.slug, title.slug, episode.number);

  return (
    <Link
      href={href}
      onClick={(event) => {
        if (episode.locked) {
          event.preventDefault();
          onLockedSelect(episode);
        }
      }}
      className="group relative h-[148px] w-[108px] shrink-0 overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-card-alt)]"
    >
      <MediaImage
        src={episode.poster}
        alt=""
        fill
        className="object-cover transition duration-500 group-hover:scale-105"
        sizes="108px"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
      {episode.locked && (
        <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
          <Lock className="size-3" />
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-2.5 text-white">
        <p className="text-[11px] font-bold tracking-wide">
          Ep {episode.number}
        </p>
        <p className="line-clamp-2 text-[10px] leading-snug text-white/75">
          {episode.title}
        </p>
      </div>
    </Link>
  );
}
