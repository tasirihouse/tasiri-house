# Tasiri House

Streaming platform for **EKO TV** and **The City TV** — Nigerian stories, documentaries, and live channels.

Built with Next.js, Prisma, Better Auth, and Neon Postgres.

## Getting Started

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3008](http://localhost:3008).

Local edit/HMR feel is dominated by remote Neon round-trips during Server Component renders. See [docs/local-dev-performance.md](docs/local-dev-performance.md) for the audit, shipped optimizations, and how to benchmark DB latency (`pnpm perf:db`).
