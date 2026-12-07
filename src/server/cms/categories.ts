import "server-only";

import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export function slugifyCategoryKey(raw: string) {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

export async function listCategories() {
  // Neon adapter may call randomBytes on connect — never during prerender.
  await connection();
  return prisma.category.findMany({
    orderBy: [{ position: "asc" }, { label: "asc" }],
  });
}

export async function categoryOptions() {
  const rows = await listCategories();
  return rows.map((row) => ({ value: row.key, label: row.label }));
}

export async function categoryExists(key: string) {
  const row = await prisma.category.findUnique({
    where: { key },
    select: { id: true },
  });
  return Boolean(row);
}

export async function categoryLabelMap() {
  const rows = await listCategories();
  return new Map(rows.map((row) => [row.key, row.label]));
}
