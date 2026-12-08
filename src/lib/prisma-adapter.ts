import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";

/** Neon serverless adapter for neon.tech URLs; node-postgres for local Docker / TCP. */
export function createPrismaAdapter(connectionString: string) {
  if (connectionString.includes("neon.tech")) {
    return new PrismaNeon({ connectionString });
  }

  return new PrismaPg({ connectionString });
}
