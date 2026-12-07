"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Play,
  TrendingUp,
} from "lucide-react";
import {
  trending as defaultTrending,
  type BrandSlug,
  type TrendingItem,
} from "@/lib/landing-content";
import { brandHref, watchHref } from "@/lib/brands";
import { getWatchTitle, resolveWatchSlug } from "@/lib/player-content";

function trendingWatchHref(item: TrendingItem) {
  if (item.href) return item.href;
  const fallback = item.brand === "city" ? "city" : "eko";
  const slug = resolveWatchSlug(item.id);
  if (!slug) return brandHref(fallback);
  const title = getWatchTitle(slug);
  return watchHref(title?.brand ?? fallback, slug);
}

function cardMeta(item: TrendingItem) {
  const watch = item.likesLabel ? undefined : getWatchTitle(item.id);
  return {
    likes: item.likesLabel ?? watch?.likesLabel ?? "—",
    views: item.viewsLabel ?? watch?.viewsLabel ?? item.meta,
    blurb:
      item.synopsis.length > 78
        ? `${item.synopsis.slice(0, 78).trimEnd()}…`
        : item.synopsis,
  };
}

export function TrendingRail({
  items = defaultTrending,
  brand,
  title = "Trending on Tasiri House",
}: {
  items?: TrendingItem[];
  brand?: BrandSlug;
  title?: string;
}) {
  const list = brand
    ? items.filter((item) => item.brand === brand || item.brand === "both")
    : items;
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  function syncScrollButtons() {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }

  useEffect(() => {
    syncScrollButtons();
    window.addEventListener("resize", syncScrollButtons);
    return () => window.removeEventListener("resize", syncScrollButtons);
  }, []);

  function scrollByDirection(direction: "prev" | "next") {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.65, 260);
    el.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: "smooth",
    });
  }

  if (list.length === 0) return null;

  return (
    <section
      id="trending"
      aria-labelledby="trending-heading"
      className="scroll-mt-16 space-y-[clamp(0.25rem,0.75dvh,0.6rem)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="text-eko size-4 shrink-0" aria-hidden="true" />
          <h2
            id="trending-heading"
            className="text-ink text-[clamp(0.8125rem,1.5dvh,1rem)] font-bold tracking-tight"
          >
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollByDirection("prev")}
              aria-label="Scroll trending titles left"
              className="border-hairline bg-linen text-ink hover:border-eko/40 hover:bg-canvas inline-flex size-6 items-center justify-center rounded-full border transition"
            >
              <ChevronLeft className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollByDirection("next")}
            disabled={!canScrollRight}
            aria-label="Scroll trending titles right"
            className="border-hairline bg-linen text-ink hover:border-eko/40 hover:bg-canvas inline-flex size-6 items-center justify-center rounded-full border transition disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        onScroll={syncScrollButtons}
        className="no-scrollbar -mx-[clamp(1rem,3vw,2.5rem)] flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-[clamp(1rem,3vw,2.5rem)] sm:mx-0 sm:gap-3 sm:px-0 lg:gap-3.5"
      >
        {list.map((item) => {
          const meta = cardMeta(item);
          return (
            <Link
              key={item.id}
              href={trendingWatchHref(item)}
              className="group border-hairline bg-hero relative h-[clamp(60px,9.5dvh,118px)] w-[48vw] max-w-[195px] shrink-0 snap-start overflow-hidden rounded-lg border text-left transition duration-300 sm:w-[calc((100%-2*0.75rem)/3)] sm:max-w-none lg:w-[calc((100%-3*0.875rem)/4)] xl:w-[calc((100%-4*0.875rem)/5)]"
            >
              <MediaImage
                src={item.image}
                alt={item.title}
                fill
                className="can-hover:group-hover:scale-[1.05] can-hover:group-hover:saturate-100 object-cover object-[center_22%] saturate-[0.95] transition duration-500"
                sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, (max-width: 1280px) 24vw, 20vw"
              />
              <div className="can-hover:group-hover:bg-[linear-gradient(180deg,rgba(18,18,20,0.35)_0%,rgba(18,18,20,0.82)_55%,rgba(18,18,20,0.95)_100%)] absolute inset-0 bg-[linear-gradient(90deg,rgba(18,18,20,0.92)_0%,rgba(18,18,20,0.58)_52%,rgba(18,18,20,0.12)_100%)] transition duration-300" />

              {/* Default face — fades only on fine-pointer hover */}
              <div className="can-hover:group-hover:opacity-0 relative flex h-full flex-col justify-center px-3 transition duration-300">
                <h3 className="max-w-[75%] text-[clamp(0.72rem,1.4dvh,0.975rem)] leading-[1.08] font-extrabold tracking-tight text-white uppercase">
                  {item.title}
                </h3>
                <p className="mt-1 text-[clamp(0.5625rem,1dvh,0.6875rem)] font-semibold tracking-[0.08em] text-white/65 uppercase">
                  {item.genre} · {item.resolution}
                </p>
              </div>

              {/* Hover details — absolute overlay so layout never collapses */}
              <div className="can-hover:group-hover:opacity-100 pointer-events-none absolute inset-0 flex flex-col justify-end gap-1 p-[clamp(0.5rem,1.05dvh,0.75rem)] opacity-0 transition duration-300">
                <p className="line-clamp-1 text-[clamp(0.65rem,1.15dvh,0.75rem)] leading-snug text-white/90 xl:line-clamp-2">
                  {meta.blurb}
                </p>
                <div className="flex items-center gap-3 text-[10px] font-semibold text-white/75">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="size-3 fill-current text-[#f0a090]" />
                    {meta.likes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="size-3" />
                    {meta.views}
                  </span>
                  <span className="ml-auto inline-flex size-6 items-center justify-center rounded-full bg-white/95 text-[#141413]">
                    <Play className="ml-px size-2.5 fill-current" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
