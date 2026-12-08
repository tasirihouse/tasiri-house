"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { ArrowRight, Heart, Play } from "lucide-react";
import { useContinueWatching } from "@/hooks/use-continue-watching";
import { type BrandSlug, type ContinueItem } from "@/lib/landing-content";
import { brandHref, titleHref, watchHref } from "@/lib/brands";
import { getWatchTitle, resolveWatchSlug } from "@/lib/player-content";
import { cn } from "@/lib/utils";

function continueHref(item: ContinueItem) {
  const slug = resolveWatchSlug(item.id) ?? item.id;
  if (!slug) return brandHref(item.brand);
  const match = item.seasonEpisode.match(/E(\d+)/i);
  const episode = match?.[1] ? Number.parseInt(match[1], 10) : undefined;
  // Resume straight into the player when an episode is known; otherwise title page.
  if (Number.isFinite(episode)) {
    return watchHref(item.brand, slug, episode);
  }
  return titleHref(item.brand, slug);
}

export function ContinueWatching({
  items,
  brand,
}: {
  items?: ContinueItem[];
  brand?: BrandSlug;
}) {
  const localItems = useContinueWatching(brand);
  const list = localItems.length > 0 ? localItems : (items ?? []);

  if (list.length === 0) return null;

  return (
    <section
      id="continue-watching"
      aria-labelledby="continue-watching-heading"
      className="scroll-mt-16 space-y-[clamp(0.25rem,0.75dvh,0.6rem)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="continue-watching-heading"
          className="text-ink text-[clamp(0.8125rem,1.5dvh,1rem)] font-bold tracking-tight"
        >
          Continue Watching
        </h2>

        <Link
          href="/library"
          className={cn(
            "text-slate inline-flex items-center gap-1 text-[clamp(0.6875rem,1.2dvh,0.8125rem)] font-medium transition",
            brand === "city" ? "hover:text-city" : "hover:text-eko",
          )}
        >
          View Full History
          <ArrowRight className="size-3" />
        </Link>
      </div>

      <div className="no-scrollbar -mx-[clamp(1rem,3vw,2.5rem)] flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-[clamp(1rem,3vw,2.5rem)] sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0 lg:gap-3.5">
        {list.map((item) => {
          const isEko = item.brand === "eko";
          const watch = getWatchTitle(item.id);
          const likes = watch?.likesLabel;
          const blurb =
            item.episode.length > 52
              ? `${item.episode.slice(0, 52).trimEnd()}…`
              : item.episode;

          return (
            <Link
              key={item.id}
              href={continueHref(item)}
              className="group border-hairline bg-hero relative h-[clamp(62px,10.2dvh,144px)] w-[58vw] max-w-[225px] shrink-0 snap-start overflow-hidden rounded-lg border transition duration-300 sm:w-auto sm:max-w-none"
            >
              <MediaImage
                src={item.image}
                alt={item.title}
                fill
                className="can-hover:group-hover:scale-[1.05] can-hover:group-hover:saturate-100 object-cover object-[center_25%] saturate-[0.95] transition duration-500"
                sizes="(max-width: 640px) 58vw, 24vw"
              />
              <div className="can-hover:group-hover:bg-[linear-gradient(180deg,rgba(18,18,20,0.3)_0%,rgba(18,18,20,0.78)_50%,rgba(18,18,20,0.94)_100%)] absolute inset-0 bg-[linear-gradient(90deg,rgba(18,18,20,0.9)_0%,rgba(18,18,20,0.52)_52%,rgba(18,18,20,0.16)_100%)] transition duration-300" />

              <div className="can-hover:group-hover:opacity-0 relative flex h-full items-center justify-between gap-2 px-3 pb-1.5 transition duration-300 sm:px-3.5 sm:pb-2">
                <div className="max-w-[70%] min-w-0 space-y-0.5">
                  <h3 className="truncate text-[clamp(0.75rem,1.45dvh,0.95rem)] font-bold tracking-tight text-white">
                    {item.title}
                  </h3>
                  <p className="truncate text-[clamp(0.625rem,1.15dvh,0.75rem)] font-medium text-white/70">
                    {item.seasonEpisode} · {item.remaining}
                  </p>
                </div>

                <span
                  className="mt-auto mb-1 inline-flex size-[clamp(1.375rem,2.7dvh,2.125rem)] shrink-0 items-center justify-center rounded-full border border-white/60 bg-black/50 text-white backdrop-blur-xs"
                  aria-hidden="true"
                >
                  <Play className="ml-0.5 size-2.5 fill-current sm:size-3" />
                </span>
              </div>

              <div className="can-hover:group-hover:opacity-100 pointer-events-none absolute inset-0 flex flex-col justify-end gap-1 px-3.5 pt-3 pb-3.5 opacity-0 transition duration-300">
                <h3 className="truncate text-[clamp(0.75rem,1.45dvh,0.95rem)] font-bold text-white">
                  {item.title}
                </h3>
                <p className="line-clamp-2 text-[clamp(0.625rem,1.15dvh,0.75rem)] leading-snug text-white/80">
                  {blurb}
                </p>
                <div className="flex items-center gap-2.5 text-[10px] font-semibold text-white/70">
                  {likes ? (
                    <span className="inline-flex items-center gap-1">
                      <Heart className="size-3 fill-current text-[#f0a090]" />
                      {likes}
                    </span>
                  ) : null}
                  <span>{item.remaining}</span>
                  <span className="ml-auto text-white/55">
                    {item.progress}%
                  </span>
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-0 z-[1] h-[3px] bg-white/20">
                <div
                  className={cn(
                    "h-full transition-all duration-500",
                    isEko ? "bg-eko" : "bg-city",
                  )}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
