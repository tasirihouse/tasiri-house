export async function register() {
  // Warm the Neon pool as soon as the Node runtime boots so the first
  // layout/page render does not pay a multi-second cold-connect penalty.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.SKIP_DB_WARMUP === "1") return;

  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    console.warn("[instrumentation] database warmup skipped:", error);
  }
}
