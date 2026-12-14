"use client";

import {
  upsertWatchProgress,
  type WatchProgressRecord,
} from "@/lib/continue-watching";

const STORAGE_KEY = "th_continue_watching_v1";

type StoredPayload = {
  version: 1;
  items: WatchProgressRecord[];
};

/** Stable empty snapshot for useSyncExternalStore. */
export const EMPTY_WATCH_PROGRESS: WatchProgressRecord[] = [];

let cachedRaw: string | null = null;
let cachedItems: WatchProgressRecord[] = EMPTY_WATCH_PROGRESS;

function canUseStorage() {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

function parseItems(raw: string | null): WatchProgressRecord[] {
  if (!raw) return EMPTY_WATCH_PROGRESS;
  try {
    const parsed = JSON.parse(raw) as StoredPayload;
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) {
      return EMPTY_WATCH_PROGRESS;
    }
    const items = parsed.items.filter(isRecord);
    return items.length > 0 ? items : EMPTY_WATCH_PROGRESS;
  } catch {
    return EMPTY_WATCH_PROGRESS;
  }
}

/** Subscribe to local continue-watching writes (same-tab + cross-tab). */
export function subscribeWatchProgress(onStoreChange: () => void) {
  if (!canUseStorage()) return () => undefined;
  const onChange = () => onStoreChange();
  window.addEventListener("th-continue-watching", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("th-continue-watching", onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Cached read — same reference when storage unchanged (required by useSyncExternalStore). */
export function readWatchProgress(): WatchProgressRecord[] {
  if (!canUseStorage()) return EMPTY_WATCH_PROGRESS;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  cachedItems = parseItems(raw);
  return cachedItems;
}

export function writeWatchProgress(items: WatchProgressRecord[]) {
  if (!canUseStorage()) return;
  const payload: StoredPayload = { version: 1, items };
  const raw = JSON.stringify(payload);
  window.localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedItems = items.length > 0 ? items : EMPTY_WATCH_PROGRESS;
  window.dispatchEvent(
    new CustomEvent("th-continue-watching", { detail: cachedItems }),
  );
}

export function saveWatchProgress(next: WatchProgressRecord) {
  const items = upsertWatchProgress(readWatchProgress(), next);
  writeWatchProgress(items);
  return items;
}

export function clearWatchProgress(slug: string) {
  const items = readWatchProgress().filter((item) => item.slug !== slug);
  writeWatchProgress(items);
  return items;
}

function isRecord(value: unknown): value is WatchProgressRecord {
  if (!value || typeof value !== "object") return false;
  const row = value as WatchProgressRecord;
  return (
    typeof row.slug === "string" &&
    typeof row.title === "string" &&
    typeof row.brand === "string" &&
    typeof row.positionSeconds === "number" &&
    typeof row.updatedAt === "number"
  );
}
