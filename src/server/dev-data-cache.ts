import "server-only";

import { connection } from "next/server";

type Entry<T> = {
  expiresAt: number;
  value: T;
};

/**
 * Short-lived in-process cache for local development only.
 *
 * Server Component HMR re-runs Prisma/auth work on every save. Unlike `fetch`,
 * those calls are not covered by `experimental.serverComponentsHmrCache`, so
 * remote Neon round-trips dominate Fast Refresh. This cache keeps catalogue-style
 * reads warm across HMR without changing production behaviour.
 *
 * Always enters the request-time / dynamic path first (`connection()`), because
 * with `cacheComponents` a bare `Date.now()` during prerender is rejected — and
 * a cache hit would otherwise skip the catalogue helpers that already call
 * `connection()` themselves.
 */
const store = new Map<string, Entry<unknown>>();

export async function withDevDataCache<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
): Promise<T> {
  if (process.env.NODE_ENV === "production") {
    return load();
  }

  await connection();

  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value as T;
  }

  const value = await load();
  store.set(key, { expiresAt: Date.now() + ttlMs, value });
  return value;
}

export function clearDevDataCache() {
  store.clear();
}
