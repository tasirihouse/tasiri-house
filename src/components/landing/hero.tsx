"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Info, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  heroSlides as defaultHeroSlides,
  type HeroSlide,
} from "@/lib/landing-content";
import { cn } from "@/lib/utils";

export function LandingHero({
  slides = defaultHeroSlides,
}: {
  slides?: HeroSlide[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [infoOpen, setInfoOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeSlides = slides;
  const slideKey = safeSlides.map((slide) => slide.id).join("|");
  const boundedIndex =
    safeSlides.length > 0 ? activeIndex % safeSlides.length : 0;
  const current = safeSlides[boundedIndex];
  const isSaved = current ? savedIds.includes(current.id) : false;

  useEffect(() => {
    if (paused || infoOpen || safeSlides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeSlides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [paused, infoOpen, safeSlides.length, slideKey]);

  function handleToggleList() {
    if (!current) return;
    setSavedIds((prev) => {
      const exists = prev.includes(current.id);
      if (exists) {
        toast.info(`Removed "${current.title}" from My List`);
        return prev.filter((id) => id !== current.id);
      }
      toast.success(`Added "${current.title}" to My List`);
      return [...prev, current.id];
    });
  }

  function handleTouchStart(event: React.TouchEvent) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent) {
    if (touchStartX.current === null || safeSlides.length < 2) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 45) return;
    if (delta < 0) {
      setActiveIndex((prev) => (prev + 1) % safeSlides.length);
    } else {
      setActiveIndex(
        (prev) => (prev - 1 + safeSlides.length) % safeSlides.length,
      );
    }
  }

  if (!current) return null;

  return (
    <>
      <section
        aria-label="Featured spotlight"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="landing-hero bg-hero relative isolate overflow-hidden text-white"
      >
        {/* Background Slides */}
        {safeSlides.map((slide, index) => {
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

        {/* Mobile-first, desktop editorial & top navbar readability scrims */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,18,20,0.72)_0%,rgba(18,18,20,0.34)_35%,rgba(18,18,20,0.94)_100%)] sm:bg-[linear-gradient(90deg,rgba(18,18,20,0.92)_0%,rgba(18,18,20,0.72)_38%,rgba(18,18,20,0.22)_68%,rgba(18,18,20,0.34)_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,18,20,0.72)_0%,rgba(18,18,20,0.18)_24%,rgba(18,18,20,0.02)_52%,rgba(18,18,20,0.85)_100%)]" />

        <div className="landing-hero-inner relative mx-auto flex min-h-[300px] w-full max-w-[1560px] flex-col justify-end px-[clamp(1rem,3vw,2.5rem)] pt-[clamp(3.625rem,7dvh,5.25rem)] pb-[clamp(0.65rem,1.8dvh,1.75rem)] lg:justify-center">
          <div
            key={current.id}
            className="max-w-lg space-y-[clamp(0.25rem,0.9dvh,0.75rem)] lg:max-w-xl"
          >
            <div className="animate-rise flex items-center gap-2">
              <span
                className={cn(
                  "h-3 w-[2.5px] rounded-full",
                  current.brandSlug === "eko" ? "bg-eko" : "bg-city",
                )}
                aria-hidden="true"
              />
              <p className="label-caps tracking-[0.14em] text-white/85">
                {current.brand}
              </p>
            </div>

            <h1 className="animate-rise-delay-1 font-display text-[clamp(2rem,5.1dvh,4.5rem)] leading-[0.94] font-bold tracking-[-0.02em] text-white">
              {current.title}
            </h1>

            <p className="animate-rise-delay-2 text-[clamp(0.8125rem,1.6dvh,1.125rem)] font-semibold tracking-tight text-white">
              {current.tagline}
            </p>

            <p className="animate-rise-delay-2 landing-hero-desc line-clamp-2 max-w-md text-[clamp(0.75rem,1.35dvh,0.9375rem)] leading-relaxed whitespace-pre-wrap text-white/80">
              {current.description}
            </p>

            <div className="animate-rise-delay-2 flex flex-wrap items-center gap-2 pt-[clamp(0.15rem,0.5dvh,0.35rem)] sm:gap-2.5">
              <Link
                href={current.href}
                className={cn(
                  "inline-flex min-h-[clamp(32px,4.3dvh,42px)] items-center justify-center gap-1.5 rounded-full px-[clamp(0.85rem,2.6vw,1.375rem)] py-[clamp(0.35rem,0.85dvh,0.6rem)] text-[clamp(0.7rem,1.25dvh,0.8125rem)] font-bold tracking-[0.06em] text-white shadow-lg transition active:scale-[0.98] sm:gap-2",
                  current.brandSlug === "eko"
                    ? "bg-eko hover:bg-[#843e25]"
                    : "bg-city hover:bg-[#294966]",
                )}
              >
                <Play className="size-3.5 fill-current" />
                Watch Now
              </Link>

              <button
                type="button"
                onClick={handleToggleList}
                className={cn(
                  "inline-flex min-h-[clamp(32px,4.3dvh,42px)] items-center gap-1.5 rounded-full border px-[clamp(0.75rem,2.2vw,1.125rem)] py-[clamp(0.35rem,0.85dvh,0.6rem)] text-[clamp(0.7rem,1.25dvh,0.8125rem)] font-semibold backdrop-blur-md transition active:scale-[0.98]",
                  isSaved
                    ? "text-ink border-white/50 bg-white"
                    : "border-white/30 bg-black/45 text-white hover:bg-white/15",
                )}
              >
                {isSaved ? (
                  <Check className="text-eko size-3.5" />
                ) : (
                  <Plus className="size-3.5" />
                )}
                {isSaved ? "In My List" : "My List"}
              </button>

              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className="inline-flex min-h-[clamp(32px,4.3dvh,42px)] items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-[clamp(0.75rem,2.2vw,1.125rem)] py-[clamp(0.35rem,0.85dvh,0.6rem)] text-[clamp(0.7rem,1.25dvh,0.8125rem)] font-semibold text-white backdrop-blur-md transition hover:bg-white/15 active:scale-[0.98]"
              >
                <Info className="size-3.5" />
                More Info
              </button>
            </div>
          </div>

          {/* Interactive Slide Dots */}
          <div
            className="mt-[clamp(0.45rem,1.5dvh,1.25rem)] flex items-center gap-1.5"
            role="tablist"
            aria-label="Hero featured slides"
          >
            {safeSlides.map((slide, index) => {
              const active = index === boundedIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show ${slide.title}`}
                  onClick={() => setActiveIndex(index)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    active
                      ? cn(
                          "w-6",
                          current.brandSlug === "eko" ? "bg-eko" : "bg-city",
                        )
                      : "w-1.5 bg-white/40 hover:bg-white/75",
                  )}
                />
              );
            })}
          </div>
        </div>
      </section>

      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="border-hairline bg-linen overflow-hidden p-0 sm:max-w-lg">
          <div className="bg-hero relative aspect-video w-full overflow-hidden">
            <MediaImage
              src={current.image}
              alt={current.imageAlt}
              fill
              className="object-cover"
              sizes="520px"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute right-4 bottom-4 left-4 text-white">
              <p className="label-caps text-white/80">{current.brand}</p>
              <h2 className="font-display mt-1 text-3xl font-bold">
                {current.title}
              </h2>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <DialogHeader>
              <DialogTitle className="text-ink text-base font-semibold">
                {current.tagline}
              </DialogTitle>
              <DialogDescription className="text-slate text-sm leading-relaxed whitespace-pre-wrap">
                {current.description}
              </DialogDescription>
            </DialogHeader>

            <div className="border-hairline bg-canvas space-y-1.5 rounded-xl border p-3.5 text-xs">
              <p className="text-ink font-medium">{current.meta}</p>
              <p className="text-slate">
                <span className="text-ink font-semibold">Featuring:</span>{" "}
                {current.cast}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={current.href}
                onClick={() => setInfoOpen(false)}
                className={cn(
                  "inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition",
                  current.brandSlug === "eko"
                    ? "bg-eko hover:bg-[#843e25]"
                    : "bg-city hover:bg-[#294966]",
                )}
              >
                <Play className="size-3.5 fill-current" />
                Watch on {current.brandSlug === "eko" ? "EKO TV" : "City TV"}
              </Link>
              <button
                type="button"
                onClick={handleToggleList}
                className="border-hairline bg-canvas text-ink hover:border-eko/40 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition"
              >
                {isSaved ? (
                  <Check className="text-eko size-4" />
                ) : (
                  <Plus className="size-4" />
                )}
                {isSaved ? "Saved" : "My List"}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
