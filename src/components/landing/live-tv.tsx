"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Play, Tv } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  liveChannels as defaultChannels,
  type BrandSlug,
  type LiveChannel,
} from "@/lib/landing-content";
import { brandHref } from "@/lib/brands";
import { cn } from "@/lib/utils";

export function LiveTv({
  items = defaultChannels,
  brand,
}: {
  items?: LiveChannel[];
  brand?: BrandSlug;
}) {
  const channels = brand
    ? items.filter((channel) => channel.brand === brand)
    : items;
  const [selectedChannel, setSelectedChannel] = useState<LiveChannel | null>(
    null,
  );

  if (channels.length === 0) return null;

  return (
    <>
      <section
        id="live-tv"
        aria-labelledby="live-tv-heading"
        className="scroll-mt-16 space-y-[clamp(0.25rem,0.75dvh,0.6rem)]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <Tv className="text-ink size-4 shrink-0" aria-hidden="true" />
            <h2
              id="live-tv-heading"
              className="text-ink text-[clamp(0.8125rem,1.5dvh,1rem)] font-bold tracking-tight"
            >
              Live TV
            </h2>
          </div>

          <p className="text-slate inline-flex items-center gap-1.5 text-[clamp(0.6875rem,1.2dvh,0.8125rem)] font-medium">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
            {channels.length} Channels On Air
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:max-w-xl">
          {channels.map((channel) => {
            const isEko = channel.brand === "eko";

            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => setSelectedChannel(channel)}
                className={cn(
                  "group can-hover:hover:-translate-y-0.5 can-hover:hover:shadow-md relative flex h-[clamp(72px,10dvh,112px)] items-center justify-center overflow-hidden rounded-xl border transition duration-200",
                  isEko
                    ? "border-eko/30 bg-transparent p-4 sm:p-5"
                    : "border-city/40 bg-[#0b1a14] p-2 sm:p-3",
                )}
              >
                <span className="relative block h-full w-full">
                  <Image
                    src={channel.image}
                    alt={channel.name}
                    fill
                    className="can-hover:group-hover:scale-105 object-contain transition duration-300"
                    sizes="(max-width: 1024px) 50vw, 280px"
                  />
                </span>
                <span
                  className="absolute top-2 right-2 size-1.5 rounded-full bg-emerald-400"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      <Dialog
        open={selectedChannel !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedChannel(null);
        }}
      >
        {selectedChannel && (
          <DialogContent className="border-hairline bg-linen overflow-hidden p-0 sm:max-w-md">
            <div
              className={cn(
                "relative aspect-video w-full overflow-hidden",
                selectedChannel.brand === "eko" ? "bg-linen" : "bg-[#0b1a14]",
              )}
            >
              <Image
                src={selectedChannel.image}
                alt={selectedChannel.name}
                fill
                className={cn(
                  "object-contain",
                  selectedChannel.brand === "eko" ? "p-8" : "p-4",
                )}
                sizes="460px"
              />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                Live Broadcast
              </span>
            </div>

            <div className="space-y-4 p-5">
              <DialogHeader>
                <DialogTitle className="text-ink text-sm font-semibold">
                  On Air Now: {selectedChannel.program}
                </DialogTitle>
                <DialogDescription className="text-slate text-sm">
                  24/7 live stream across the Tasiri House{" "}
                  {selectedChannel.brand === "eko" ? "EKO TV" : "City TV"}{" "}
                  broadcast network.
                </DialogDescription>
              </DialogHeader>

              <Link
                href={brandHref(selectedChannel.brand)}
                onClick={() => setSelectedChannel(null)}
                className={cn(
                  "inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition",
                  selectedChannel.brand === "eko"
                    ? "bg-eko hover:bg-[#843e25]"
                    : "bg-city hover:bg-[#294966]",
                )}
              >
                <Play className="size-3.5 fill-current" />
                Tune in on{" "}
                {selectedChannel.brand === "eko" ? "EKO TV" : "City TV"}
              </Link>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
