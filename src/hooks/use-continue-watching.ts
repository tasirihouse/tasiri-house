"use client";

import { useSyncExternalStore } from "react";
import {
  findWatchProgress,
  listContinueItems,
  type WatchProgressRecord,
} from "@/lib/continue-watching";
import {
  EMPTY_WATCH_PROGRESS,
  readWatchProgress,
  subscribeWatchProgress,
} from "@/lib/continue-watching-store";
import type { BrandSlug, ContinueItem } from "@/lib/landing-content";

function getSnapshot(): WatchProgressRecord[] {
  return readWatchProgress();
}

function getServerSnapshot(): WatchProgressRecord[] {
  return EMPTY_WATCH_PROGRESS;
}

export function useContinueWatching(brand?: BrandSlug): ContinueItem[] {
  const records = useSyncExternalStore(
    subscribeWatchProgress,
    getSnapshot,
    getServerSnapshot,
  );
  return listContinueItems(records, brand);
}

/** Resume position for a title episode from the local continue-watching store. */
export function useWatchResumeAt(slug: string, episodeNumber: number): number {
  return useSyncExternalStore(
    subscribeWatchProgress,
    () =>
      findWatchProgress(readWatchProgress(), slug, episodeNumber)
        ?.positionSeconds ?? 0,
    () => 0,
  );
}
