# Local development performance

## Why this app feels slower than Vite + NestJS

Vite only recompiles client modules. NestJS keeps a long-lived API process. This App Router app re-executes **Server Components, nested layouts, Better Auth session lookups, and Prisma queries** on navigation and on many HMR refreshes.

Turbopack was already the default here (Next.js 16.4.6). Compile time was not the main pain — **remote Neon round-trips inside layouts** were.

### Neon latency from this machine (`us-east-1`)

| Query pattern                        | Time  |
| ------------------------------------ | ----- |
| Cold `brand.findMany`                | ~2.8s |
| Warm `title.findMany(50)`            | ~0.5s |
| Session-like parallel (3 queries)    | ~2.7s |
| Catalogue search (titles + channels) | ~0.8s |

Reproduce with `pnpm perf:db`.

## Before vs after (local `next dev`)

| Metric                         | Before                                           | After                                       |
| ------------------------------ | ------------------------------------------------ | ------------------------------------------- |
| Dev server Ready               | ~3.0s                                            | ~0.3s                                       |
| `/` first compile + render     | ~1.6–3.8s app code                               | ~3.2–3.6s app (still pays cold Neon)        |
| `/` warm / HMR-adjacent render | ~1.6s+ app code                                  | **~60–70ms** app code                       |
| `/eko` first render            | ~1.5–3.9s app (+ duplicate house layout fetches) | ~1.5–2.1s app (no house double-fetch)       |
| `/eko` warm / after file touch | multi-second                                     | **~50–60ms**                                |
| Next.js compile on edit        | ~66–430ms                                        | unchanged order of magnitude (already fine) |

Baseline evidence from the previous long-lived server: `/cms` and `/cms/content` spent **~6.4s in application-code** with only ~5–21ms in Next compile.

## Root causes (ranked)

1. **Critical — Remote Neon from Europe**: every SC render / HMR refresh re-queries Postgres over WAN. Prisma is **not** covered by `serverComponentsHmrCache` (fetch-only).
2. **High — Nested public layouts**: `(public)/layout` and `[brand]/layout` both ran `getSession` + `getCatalogueSearch` (session was not request-memoized).
3. **High — CMS shell + dashboard**: auth, RBAC, brands, alerts, then heavy dashboard aggregations — many sequential Neon round-trips per CMS navigation.
4. **Medium — Large client islands**: 50 `"use client"` modules; several 500–800 LOC editors/headers increase HMR graph size when those files change.
5. **Medium — Prisma client under `src/generated`**: thousands of generated lines inside the app tree.
6. **Low — Dev bundler**: Turbopack already on; filesystem cache already default in Next 16.1+.

## Changes shipped

1. **Neon connection warmup** — `src/instrumentation.ts`
2. **Request-scoped memo** — `getSession`, `loadPrincipal`
3. **Layout split** — house chrome in `(public)/(house)`; brand routes no longer pay house search/session
4. **Dev-only TTL cache** — `src/server/dev-data-cache.ts` for catalogue reads + CMS brands (no-op in production; uses `connection()` so `cacheComponents` prerender stays valid)
5. **Prisma output** — `generated/prisma` (outside `src/`), imported via `@generated/*`
6. **Next config** — `preloadEntriesOnStart: false`, `serverComponentsHmrCancellation: true`, `optimizePackageImports`, `serverExternalPackages`, explicit Turbopack `root`
7. **Lazy CMS command palette** — loaded only when Cmd-K / search opens

## Commands

```bash
pnpm perf:db          # Neon latency probe
pnpm dev              # Turbopack (default)
pnpm dev:clean        # wipe .next then start
NEXT_DEV_FETCH_LOGS=1 pnpm dev
SKIP_DB_WARMUP=1 pnpm dev
```

## Remaining bottlenecks

- Cold first hit after idle still talks to Neon (~1.5–3.5s+ depending on route).
- Authenticated CMS pages still do many live queries (dashboard / content tables); only brands use the short TTL cache.
- Oversized client components (`title-editor`, `upload-wizard`, headers) still costly when **those** files are the ones you edit.
- No local database in the default `.env` — largest remaining leap for Vite-like feel.

## Recommended next steps

1. Run a **local Postgres** for day-to-day UI work; keep Neon for preview/prod.
2. Split the large CMS/public client modules and lazy-load upload/editor surfaces.
3. Optionally add short TTL caching for CMS dashboard aggregations in development only.
4. Consider a Neon region closer to developers if a shared remote DB remains the default.
