import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@generated/prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  // Runtime uses the pooled Neon URL; migrations use DIRECT_URL via prisma.config.ts
  const adapter = new PrismaNeon({
    connectionString: env.DATABASE_URL,
  });

  return new PrismaClient({ adapter });
}

// Dev keeps one client on globalThis. After `prisma generate` that instance
// is missing new models, so replace it when a catalogue delegate is absent.
const cached = globalForPrisma.prisma;
export const prisma =
  cached && "title" in cached && "category" in cached
    ? cached
    : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
