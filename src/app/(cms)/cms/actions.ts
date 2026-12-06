"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { CMS_BRAND_COOKIE } from "@/lib/cms/cookies";
import { getCmsRequestContext } from "@/server/cms/context";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";
import { canAnywhere } from "@/server/auth/rbac";

export async function setCmsBrandAction(scope: string) {
  const ctx = await getCmsRequestContext();
  if (ctx.access.locked) return;
  if (!ctx.access.options.some((option) => option.slug === scope)) return;

  const jar = await cookies();
  jar.set(CMS_BRAND_COOKIE, scope, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/cms", "layout");
}

export type CmsSearchGroup = {
  viewers: { id: string; title: string; detail: string; href: string }[];
  staff: { id: string; title: string; detail: string; href: string }[];
};

export async function searchCms(query: string): Promise<CmsSearchGroup> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return { viewers: [], staff: [] };

  const { principal } = await requireCmsTwoFactor();
  const canViewUsers = canAnywhere(principal, "user.view");
  const canAssign = canAnywhere(principal, "role.assign");

  const [viewers, staff] = await Promise.all([
    canViewUsers
      ? prisma.user.findMany({
          where: {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { name: { contains: q, mode: "insensitive" } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: { id: true, name: true, email: true },
        })
      : Promise.resolve([]),
    canAssign
      ? prisma.staffUser.findMany({
          where: {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { name: { contains: q, mode: "insensitive" } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: { id: true, name: true, email: true },
        })
      : Promise.resolve([]),
  ]);

  return {
    viewers: viewers.map((viewer) => ({
      id: viewer.id,
      title: viewer.name,
      detail: viewer.email,
      href: `/cms/users?q=${encodeURIComponent(viewer.email)}`,
    })),
    staff: staff.map((member) => ({
      id: member.id,
      title: member.name,
      detail: member.email,
      href: "/cms/roles",
    })),
  };
}

export async function revokeStaffSessionAction(formData: FormData) {
  const { session } = await requireCmsTwoFactor();
  const sessionId = String(formData.get("sessionId") ?? "");
  if (!sessionId || sessionId === session.session.id) return;

  await prisma.staffSession.deleteMany({
    where: { id: sessionId, userId: session.user.id },
  });
  revalidatePath("/cms/account");
}
