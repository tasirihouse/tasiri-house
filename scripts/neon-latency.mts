import "dotenv/config";
import { performance } from "node:perf_hooks";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function time(label: string, fn: () => Promise<unknown>) {
  const t0 = performance.now();
  await fn();
  console.log(`${label}: ${(performance.now() - t0).toFixed(1)}ms`);
}

await time("brand.findMany", () =>
  prisma.brand.findMany({ where: { status: "ACTIVE" } }),
);
await time("title.findMany(50)", () =>
  prisma.title.findMany({
    take: 50,
    select: { id: true, slug: true, name: true },
  }),
);
await time("session-like parallel x3", () =>
  Promise.all([
    prisma.brand.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, slug: true, name: true },
    }),
    prisma.userRole.findMany({ take: 10 }),
    prisma.staffInvite.count({ where: { acceptedAt: null } }),
  ]),
);
await time("catalogue search titles+channels", () =>
  Promise.all([
    prisma.title.findMany({
      take: 100,
      select: {
        slug: true,
        name: true,
        year: true,
        badge: true,
        poster: true,
        category: true,
        brand: { select: { slug: true, name: true } },
      },
    }),
    prisma.liveChannel.findMany({
      include: { brand: { select: { slug: true } } },
    }),
  ]),
);
await prisma.$disconnect();
