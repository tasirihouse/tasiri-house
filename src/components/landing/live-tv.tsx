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

const channelStyles: Record<string, string> = {
  "live-1": "from-[#5e2b19] via-[#7c3b24] to-[#4a2113] border-eko/50",
  "live-2": "from-[#21364b] via-[#314f6c] to-[#19293a] border-city/50",
  "live-3": "from-[#18181b] via-[#27272a] to-[#141416] border-white/15",
  "live-4": "from-[#542218] via-[#6e2f20] to-[#3f1911] border-eko/45",
  "live-5": "from-[#35231b] via-[#4b3126] to-[#261913] border-eko/35",
  "live-6": "from-[#1e3244] via-[#2a455d] to-[#162533] border-city/45",
  "live-7": "from-[#1c232d] via-[#283240] to-[#13181f] border-city/35",
};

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

        <div className="no-scrollbar -mx-[clamp(1rem,3vw,2.5rem)] flex snap-x snap-mandatory gap-2 overflow-x-auto px-[clamp(1rem,3vw,2.5rem)] sm:mx-0 sm:gap-2.5 sm:px-0 lg:grid lg:grid-cols-7 lg:overflow-visible">
          {channels.map((channel) => {
            const tileTone =
              channelStyles[channel.id] ??
              (channel.brand === "eko"
                ? "from-[#5e2b19] to-[#4a2113] border-eko/40"
                : "from-[#21364b] to-[#19293a] border-city/40");

            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => setSelectedChannel(channel)}
                className={cn(
                  "group can-hover:hover:-translate-y-0.5 can-hover:hover:shadow-md relative flex h-[clamp(36px,5.4dvh,76px)] w-[34vw] max-w-[140px] shrink-0 snap-start items-center justify-center overflow-hidden rounded-lg border bg-gradient-to-br px-2.5 text-center transition duration-200 sm:w-[22vw] sm:max-w-[160px] lg:w-auto lg:max-w-none xl:px-3",
                  tileTone,
                )}
              >
                <Image
                  src={channel.image}
                  alt=""
                  fill
                  aria-hidden="true"
                  className="can-hover:group-hover:scale-105 can-hover:group-hover:opacity-30 object-cover opacity-20 mix-blend-luminosity transition duration-300"
                  sizes="(max-width: 640px) 34vw, (max-width: 1024px) 22vw, 14vw"
                />
                <span className="relative truncate text-[clamp(0.65rem,1.25dvh,0.875rem)] font-extrabold tracking-tight text-white uppercase">
                  {channel.name}
                </span>
                <span
                  className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-emerald-400"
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
            <div className="bg-hero relative aspect-video w-full overflow-hidden">
              <Image
                src={selectedChannel.image}
                alt={selectedChannel.name}
                fill
                className="object-cover"
                sizes="460px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                Live Broadcast
              </span>
              <div className="absolute right-4 bottom-3 left-4 text-white">
                <p className="text-[11px] font-semibold text-white/75">
                  {selectedChannel.label}
                </p>
                <h3 className="font-display text-2xl font-bold">
                  {selectedChannel.name}
                </h3>
              </div>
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
