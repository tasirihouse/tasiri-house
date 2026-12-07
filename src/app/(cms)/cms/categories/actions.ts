"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";
import { canAnywhere } from "@/server/auth/rbac";
import { getCmsRequestContext } from "@/server/cms/context";
import { slugifyCategoryKey } from "@/server/cms/categories";

export type CategoryFormState = { error?: string } | null;

function clientIp(headerStore: Headers) {
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    null
  );
}

export async function createCategoryAction(
  _previous: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "category.manage")) {
    return { error: "Only platform admins can add categories." };
  }

  const label = String(formData.get("label") ?? "")
    .trim()
    .slice(0, 60);
  if (!label) return { error: "Category name is required." };

  const key =
    slugifyCategoryKey(String(formData.get("key") ?? "") || label) ||
    slugifyCategoryKey(label);
  if (!key || key.length < 2) {
    return { error: "Choose a short key like DRAMA or TRUE_CRIME." };
  }

  const last = await prisma.category.findFirst({
    orderBy: { position: "desc" },
    select: { position: true },
  });

  try {
    const headerStore = await headers();
    const created = await prisma.$transaction(async (tx) => {
      const category = await tx.category.create({
        data: {
          key,
          label,
          position: (last?.position ?? -1) + 1,
        },
      });
      await writeAudit(
        {
          actorId: ctx.session.user.id,
          action: "category.manage",
          entityType: "Category",
          entityId: category.id,
          after: { key: category.key, label: category.label },
          ip: clientIp(headerStore),
        },
        tx,
      );
      return category;
    });

    revalidatePath("/cms/categories");
    revalidatePath("/cms/content");
    revalidatePath("/cms/content/new");
    redirect(`/cms/categories?added=${created.key}`);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "That category key is already used." };
    }
    throw error;
  }
}

export async function deleteCategoryAction(formData: FormData) {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "category.manage")) {
    redirect("/cms");
  }

  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
  });
  if (!category) redirect("/cms/categories");

  const inUse = await prisma.title.count({
    where: { category: category.key },
  });
  if (inUse > 0) {
    redirect(
      `/cms/categories?error=${encodeURIComponent(
        `“${category.label}” is used by ${inUse} title${inUse === 1 ? "" : "s"}.`,
      )}`,
    );
  }

  const headerStore = await headers();
  await prisma.$transaction(async (tx) => {
    await tx.category.delete({ where: { id: category.id } });
    await writeAudit(
      {
        actorId: ctx.session.user.id,
        action: "category.manage",
        entityType: "Category",
        entityId: category.id,
        before: { key: category.key, label: category.label },
        ip: clientIp(headerStore),
      },
      tx,
    );
  });

  revalidatePath("/cms/categories");
  revalidatePath("/cms/content");
  revalidatePath("/cms/content/new");
  redirect("/cms/categories");
}
