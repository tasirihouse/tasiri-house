"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Check, Eye, Heart, Info, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useContinueWatching } from "@/hooks/use-continue-watching";
import { type BrandTheme, titleHref, watchHref } from "@/lib/brands";
import type {
  ContinueItem,
  HeroSlide,
  TrendingItem,
} from "@/lib/landing-content";
import { getWatchTitle, resolveWatchSlug } from "@/lib/player-content";
import { cn } from "@/lib/utils";

function episodeFromContinue(item: ContinueItem) {
  const match = item.seasonEpisode.match(/E(\d+)/i);
  if (!match?.[1]) return undefined;
  const value = Number.parseInt(match[1], 10);
  return Number.isFinite(value) ? value : undefined;
}

function stationTitleHref(
  brandSlug: BrandTheme["slug"],
  item: Pick<TrendingItem, "id" | "href" | "homeBrand">,
) {
  if (item.homeBrand && item.homeBrand !== brandSlug) return `/${brandSlug}`;
  if (item.href) return item.href;
  const slug = resolveWatchSlug(item.id);
  if (!slug) return `/${brandSlug}`;
  const owned = getWatchTitle(slug);
  // Brand pages only deep-link titles that belong to this station.
  if (owned && owned.brand !== brandSlug) return `/${brandSlug}`;
  return watchHref(brandSlug, slug);
}

function stationContinueHref(
  brandSlug: BrandTheme["slug"],
  item: ContinueItem,
) {
  // Prefer the stored slug; legacy in-memory lookup is only a fallback.
  const slug = resolveWatchSlug(item.id) ?? item.id;
  if (!slug) return `/${brandSlug}`;
  if (item.brand !== brandSlug) return `/${brandSlug}`;
  const owned = getWatchTitle(slug);
  if (owned && owned.brand !== brandSlug) return `/${brandSlug}`;
  const episode = episodeFromContinue(item);
  if (episode) return watchHref(brandSlug, slug, episode);
  return watchHref(brandSlug, slug);
}

const filterOptions = [
  "All",
  "Originals",
  "Drama",
  "Documentary",
  "Music & Culture",
] as const;

type FilterOption = (typeof filterOptions)[number];

export function StationExperience({
  brand,
  slides,
  continueItems,
  catalogue,
}: {
  brand: BrandTheme;
  slides: HeroSlide[];
  continueItems: ContinueItem[];
  catalogue: TrendingItem[];
}) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [flagshipInfoOpen, setFlagshipInfoOpen] = useState(false);
  const localContinue = useContinueWatching(brand.slug);
  const continueRail = localContinue.length > 0 ? localContinue : continueItems;

  const boundedIndex = slides.length > 0 ? activeSlideIndex % slides.length : 0;
  const flagship = slides[boundedIndex];
  const isSaved = flagship ? savedIds.includes(flagship.id) : false;

  useEffect(() => {
    if (paused || flagshipInfoOpen || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [paused, flagshipInfoOpen, slides.length]);

  const brandCatalogue = useMemo(
    () =>
      catalogue.filter((item) => {
        if (item.brand !== brand.slug) return false;
        if (item.homeBrand) return item.homeBrand === brand.slug;
        const watch = getWatchTitle(item.id);
        return !watch || watch.brand === brand.slug;
      }),
    [catalogue, brand.slug],
  );

  const filteredCatalogue = useMemo(() => {
    if (activeFilter === "All") return brandCatalogue;
    if (activeFilter === "Originals") {
      return brandCatalogue.filter(
        (item) =>
          item.badge.label === "ORIGINAL" ||
          item.badge.label === "CITY EXCLUSIVE" ||
          item.badge.label === "FREE",
      );
    }
    if (activeFilter === "Drama") {
      return brandCatalogue.filter((item) =>
        /drama|thriller|action|mystery|comedy/i.test(item.genre),
      );
    }
    if (activeFilter === "Documentary") {
      return brandCatalogue.filter((item) =>
        /doc/i.test(item.genre + " " + item.categoryTag),
      );
    }
    return brandCatalogue.filter((item) =>
      /music|night|comedy|culture/i.test(item.genre + " " + item.categoryTag),
    );
  }, [activeFilter, brandCatalogue]);

  function toggleSaved(id: string, title: string) {
    setSavedIds((prev) => {
      if (prev.includes(id)) {
        toast.info(`Removed "${title}" from My List`);
        return prev.filter((item) => item !== id);
      }
      toast.success(`Added "${title}" to My List`);
      return [...prev, id];
    });
  }

  const themedDialogStyle = {
    "--background": brand.card,
    "--foreground": brand.ink,
    "--border": brand.border,
    "--popover": brand.card,
    "--popover-foreground": brand.ink,
    "--muted": brand.cardAlt,
    "--muted-foreground": brand.muted,
  } as CSSProperties;

  return (
    <div className="flex flex-1 flex-col bg-[var(--brand-canvas)] text-[var(--brand-ink)]">
      {/* 1. Immediate Featured Video Hero */}
      {flagship && (
        <section
          aria-label={`${brand.name} featured video`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="bg-hero relative isolate overflow-hidden text-white"
        >
          {slides.map((slide, index) => {
            const active = index === boundedIndex;
            return (
              <div
                key={slide.id}
                aria-hidden={!active}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700 ease-out",
                  active ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <MediaImage
                  src={slide.image}
                  alt={slide.imageAlt}
                  fill
                  priority={index === 0}
                  className={cn(
                    "object-cover object-[center_22%] sm:object-[62%_24%]",
                    active && "animate-kenburns",
                  )}
                  sizes="100vw"
                />
              </div>
            );
          })}

          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,18,20,0.22)_0%,rgba(18,18,20,0.48)_50%,rgba(18,18,20,0.92)_100%)] sm:bg-[linear-gradient(90deg,rgba(18,18,20,0.92)_0%,rgba(18,18,20,0.7)_40%,rgba(18,18,20,0.2)_72%,rgba(18,18,20,0.34)_100%)]" />

          <div className="relative mx-auto flex min-h-[340px] w-full max-w-[1560px] flex-col justify-end px-[clamp(1rem,3vw,2.5rem)] pt-12 pb-6 sm:min-h-[380px] sm:pb-8 lg:h-[clamp(330px,46dvh,460px)] lg:min-h-[330px] lg:justify-center lg:py-5">
            <div key={flagship.id} className="max-w-lg space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-[2.5px] rounded-full bg-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <p className="label-caps tracking-[0.14em] text-white/85">
                  {flagship.brand}
                </p>
              </div>

              <h1 className="font-display text-[clamp(2.25rem,1rem+3.5vw,3.75rem)] leading-[0.94] font-bold tracking-[-0.02em] text-white">
                {flagship.title}
              </h1>

              <p className="text-sm font-medium text-white/85 sm:text-base">
                {flagship.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href={
                    resolveWatchSlug(flagship.id)
                      ? titleHref(brand.slug, flagship.id)
                      : flagship.href
                  }
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-[0.06em] shadow-lg transition hover:opacity-90 active:scale-[0.98]"
                  style={{
                    backgroundColor: brand.ctaBg,
                    color: brand.ctaInk,
                  }}
                >
                  <Play className="size-3.5 fill-current" />
                  Watch Now
                </Link>

                <button
                  type="button"
                  onClick={() => toggleSaved(flagship.id, flagship.title)}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md transition",
                    isSaved
                      ? "text-ink border-white/60 bg-white"
                      : "border-white/30 bg-black/45 text-white hover:bg-white/15",
                  )}
                >
                  {isSaved ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                  {isSaved ? "In My List" : "My List"}
                </button>

                <button
                  type="button"
                  onClick={() => setFlagshipInfoOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/15"
                >
                  <Info className="size-3.5" />
                  Info
                </button>
              </div>
            </div>

            {slides.length > 1 && (
              <div
                className="mt-4 flex items-center gap-1.5"
                role="tablist"
                aria-label={`${brand.name} featured videos`}
              >
                {slides.map((slide, idx) => {
                  const active = idx === boundedIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show ${slide.title}`}
                      onClick={() => setActiveSlideIndex(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-300",
                        active
                          ? "w-6 bg-[var(--brand-primary)]"
                          : "w-1.5 bg-white/40 hover:bg-white/75",
                      )}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Straight to Station Videos & Live Streams */}
      <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-6 px-[clamp(1rem,3vw,2.5rem)] py-5 lg:gap-7 lg:py-6">
        {/* Continue Watching — auto from what they just played (browser store). */}
        {continueRail.length > 0 && (
          <section
            id="continue-watching"
            aria-labelledby="brand-continue-heading"
            className="scroll-mt-16 space-y-2.5"
          >
            <h2
              id="brand-continue-heading"
              className="text-sm font-bold tracking-tight text-[var(--brand-ink)] sm:text-[15px]"
            >
              Continue Watching
            </h2>

            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-3.5 xl:grid-cols-4">
              {continueRail.map((item) => (
                <Link
                  key={item.id}
                  href={stationContinueHref(brand.slug, item)}
                  className="group bg-hero relative aspect-[2.15/1] w-[72vw] max-w-[280px] shrink-0 snap-start overflow-hidden rounded-lg border border-[var(--brand-border)] text-left transition duration-300 sm:w-auto sm:max-w-none"
                >
                  <MediaImage
                    src={item.image}
                    alt={item.title}
                    fill
                    className="can-hover:group-hover:scale-[1.04] object-cover object-[center_25%] transition duration-500"
                    sizes="(max-width: 640px) 72vw, (max-width: 1024px) 48vw, (max-width: 1280px) 32vw, 24vw"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(18,18,20,0.9)_0%,rgba(18,18,20,0.52)_52%,rgba(18,18,20,0.16)_100%)]" />

                  <div className="relative flex h-full items-center justify-between gap-2 px-3.5 pb-1">
                    <div className="max-w-[68%] min-w-0 space-y-0.5">
                      <h3 className="truncate text-[13px] font-bold tracking-tight text-white sm:text-sm">
                        {item.title}
                      </h3>
                      <p className="truncate text-[10px] font-medium text-white/70">
                        {item.seasonEpisode} · {item.remaining}
                      </p>
                    </div>

                    <span
                      className="can-hover:group-hover:text-ink can-hover:group-hover:scale-110 can-hover:group-hover:bg-white mt-auto mb-1.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-white/60 bg-black/50 text-white backdrop-blur-xs transition duration-300"
                      aria-hidden="true"
                    >
                      <Play className="ml-0.5 size-3 fill-current" />
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
                    <div
                      className="h-full bg-[var(--brand-primary)] transition-all duration-500"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Station Videos Grid */}
        <section
          id="videos"
          aria-labelledby="station-videos-heading"
          className="scroll-mt-16 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="station-videos-heading"
              className="text-sm font-bold tracking-tight text-[var(--brand-ink)] sm:text-[15px]"
            >
              {brand.name} Videos
            </h2>

            <div
              role="tablist"
              aria-label={`Filter ${brand.name} videos`}
              className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0"
            >
              {filterOptions.map((option) => {
                const active = activeFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveFilter(option)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition",
                      active
                        ? "border-transparent"
                        : "border-[var(--brand-border)] text-[var(--brand-muted)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-ink)]",
                    )}
                    style={
                      active
                        ? {
                            backgroundColor: brand.ctaBg,
                            color: brand.ctaInk,
                          }
                        : undefined
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredCatalogue.length === 0 ? (
            <div className="flex items-center justify-between rounded-lg border border-[var(--brand-border)] bg-[var(--brand-card)] px-4 py-6">
              <p className="text-xs text-[var(--brand-muted)]">
                {brandCatalogue.length === 0
                  ? "No published titles yet. Add them in the CMS."
                  : `No videos in “${activeFilter}”.`}
              </p>
              {brandCatalogue.length > 0 && activeFilter !== "All" ? (
                <button
                  type="button"
                  onClick={() => setActiveFilter("All")}
                  className="text-xs font-semibold text-[var(--brand-primary)] underline underline-offset-4"
                >
                  Show all
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredCatalogue.map((item) => {
                const watch = item.likesLabel
                  ? undefined
                  : getWatchTitle(item.id);
                const likes = item.likesLabel ?? watch?.likesLabel ?? "—";
                const views = item.viewsLabel ?? watch?.viewsLabel ?? item.meta;
                const blurb =
                  item.synopsis.length > 90
                    ? `${item.synopsis.slice(0, 90).trimEnd()}…`
                    : item.synopsis;

                return (
                  <Link
                    key={item.id}
                    href={stationTitleHref(brand.slug, item)}
                    className="group bg-hero relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[var(--brand-border)] text-left transition duration-300 focus-visible:outline-none"
                  >
                    <MediaImage
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover object-[center_22%] transition duration-500 group-hover:scale-[1.05]"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 48vw, 24vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/15 transition duration-300 group-hover:from-black/95 group-hover:via-black/55 group-hover:to-black/25" />

                    <span className="absolute top-2.5 left-2.5 z-[1] rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold tracking-[0.06em] text-white uppercase backdrop-blur-xs">
                      {item.badge.label}
                    </span>

                    {/* Default face */}
                    <div className="can-hover:group-hover:opacity-0 absolute right-3 bottom-2.5 left-3 flex items-end justify-between gap-2 transition duration-300">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold tracking-tight text-white uppercase">
                          {item.title}
                        </h3>
                        <p className="truncate text-[10px] font-medium text-white/75">
                          {item.genre} · {item.meta}
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white/90">
                        {item.resolution}
                      </span>
                    </div>

                    {/* Hover details — fine-pointer only; touch keeps default face */}
                    <div className="can-hover:group-hover:opacity-100 pointer-events-none absolute inset-0 flex flex-col justify-end gap-2 p-3.5 opacity-0 transition duration-300">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-sm font-extrabold tracking-tight text-white uppercase">
                          {item.title}
                        </h3>
                        <span className="text-ink inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-white/95 shadow-md">
                          <Play className="ml-0.5 size-3.5 fill-current" />
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-snug text-white/85">
                        {blurb}
                      </p>
                      <div className="flex items-center gap-3 text-[10px] font-semibold text-white/70">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="size-3 fill-current text-[#f0a090]" />
                          {likes}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3" />
                          {views}
                        </span>
                        <span className="ml-auto">{item.genre}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Flagship Watch / Info Modal */}
      {flagship && (
        <Dialog open={flagshipInfoOpen} onOpenChange={setFlagshipInfoOpen}>
          <DialogContent
            style={themedDialogStyle}
            className="overflow-hidden border-[var(--brand-border)] bg-[var(--brand-card)] p-0 text-[var(--brand-ink)] sm:max-w-lg"
          >
            <div className="bg-hero relative aspect-video w-full overflow-hidden">
              <MediaImage
                src={flagship.image}
                alt={flagship.title}
                fill
                className="object-cover"
                sizes="520px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute right-4 bottom-3.5 left-4 text-white">
                <p className="font-mono text-[10px] tracking-[0.14em] text-white/75 uppercase">
                  {flagship.brand} · {flagship.meta}
                </p>
                <h3 className="font-display text-3xl font-bold">
                  {flagship.title}
                </h3>
              </div>
            </div>
            <div className="space-y-4 p-5">
              <DialogHeader>
                <DialogTitle className="text-base font-semibold text-[var(--brand-ink)]">
                  {flagship.tagline}
                </DialogTitle>
                <DialogDescription className="text-sm whitespace-pre-wrap text-[var(--brand-muted)]">
                  {flagship.description}
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-2.5">
                <Link
                  href={
                    resolveWatchSlug(flagship.id)
                      ? watchHref(brand.slug, flagship.id)
                      : flagship.href
                  }
                  onClick={() => setFlagshipInfoOpen(false)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-wider uppercase"
                  style={{
                    backgroundColor: brand.ctaBg,
                    color: brand.ctaInk,
                  }}
                >
                  <Play className="size-3.5 fill-current" />
                  Play Video
                </Link>
                <Link
                  href="/library"
                  onClick={() => setFlagshipInfoOpen(false)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[var(--brand-border)] px-4 py-2 text-xs font-semibold text-[var(--brand-ink)] transition hover:border-[var(--brand-primary)]"
                >
                  Library
                </Link>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
