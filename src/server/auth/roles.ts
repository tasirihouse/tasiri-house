import "server-only";

import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";
import { ForbiddenError } from "@/server/auth/errors";
import { assertCan, loadPrincipal } from "@/server/auth/rbac";

export type BrandScope = "eko" | "city" | "all";

function scopeToBrandId(
  scope: BrandScope,
  brands: { id: string; slug: string }[],
): string | null {
  if (scope === "all") return null;
  const brand = brands.find((b) => b.slug === scope);
  if (!brand) {
    throw new Error(`Unknown brand scope: ${scope}`);
  }
  return brand.id;
}

async function countGlobalSuperAdmins() {
  const role = await prisma.role.findUnique({
    where: { key: "super_admin" },
    select: { id: true },
  });
  if (!role) return 0;

  return prisma.userRole.count({
    where: { roleId: role.id, brandId: null },
  });
}

export async function listUsersForAdmin(actorUserId: string) {
  const principal = await loadPrincipal(actorUserId);
  assertCan(principal, "user.view");

  return prisma.staffUser.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      emailVerified: true,
      twoFactorEnabled: true,
      createdAt: true,
      userRoles: {
        select: {
          id: true,
          brandId: true,
          role: { select: { id: true, key: true, name: true } },
          brand: { select: { id: true, slug: true, name: true } },
        },
      },
    },
  });
}

export async function listAssignableRoles(actorUserId: string) {
  const principal = await loadPrincipal(actorUserId);
  assertCan(principal, "role.assign");

  return prisma.role.findMany({
    orderBy: { key: "asc" },
    select: { id: true, key: true, name: true, description: true },
  });
}

export async function assignRole(input: {
  actorUserId: string;
  targetUserId: string;
  roleKey: string;
  scope: BrandScope;
  ip?: string | null;
}) {
  const principal = await loadPrincipal(input.actorUserId);
  assertCan(principal, "role.assign");

  const [role, brands, target] = await Promise.all([
    prisma.role.findUnique({ where: { key: input.roleKey } }),
    prisma.brand.findMany({ select: { id: true, slug: true, name: true } }),
    prisma.staffUser.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, email: true },
    }),
  ]);

  if (!role) throw new ForbiddenError("Unknown role");
  if (!target) throw new ForbiddenError("User not found");

  const brandId = scopeToBrandId(input.scope, brands);

  const existing = await prisma.userRole.findFirst({
    where: {
      userId: input.targetUserId,
      roleId: role.id,
      brandId,
    },
  });
  if (existing) {
    return existing;
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.userRole.create({
      data: {
        userId: input.targetUserId,
        roleId: role.id,
        brandId,
        grantedBy: input.actorUserId,
      },
      include: {
        role: true,
        brand: true,
      },
    });

    await writeAudit(
      {
        actorId: input.actorUserId,
        action: "role.assign",
        entityType: "UserRole",
        entityId: created.id,
        brandId,
        before: null,
        after: {
          userId: created.userId,
          roleKey: role.key,
          brandId,
          scope: input.scope,
        },
        ip: input.ip,
      },
      tx,
    );

    return created;
  });
}

export async function removeRole(input: {
  actorUserId: string;
  userRoleId: string;
  ip?: string | null;
}) {
  const principal = await loadPrincipal(input.actorUserId);
  assertCan(principal, "role.assign");

  const grant = await prisma.userRole.findUnique({
    where: { id: input.userRoleId },
    include: {
      role: true,
      brand: true,
    },
  });

  if (!grant) {
    throw new ForbiddenError("Role grant not found");
  }

  const isGlobalSuperAdmin =
    grant.role.key === "super_admin" && grant.brandId === null;

  if (isGlobalSuperAdmin && grant.userId === input.actorUserId) {
    const count = await countGlobalSuperAdmins();
    if (count <= 1) {
      throw new ForbiddenError(
        "You cannot remove your own last super_admin grant",
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    await tx.userRole.delete({ where: { id: grant.id } });

    await writeAudit(
      {
        actorId: input.actorUserId,
        action: "role.remove",
        entityType: "UserRole",
        entityId: grant.id,
        brandId: grant.brandId,
        before: {
          userId: grant.userId,
          roleKey: grant.role.key,
          brandId: grant.brandId,
          brandSlug: grant.brand?.slug ?? null,
        },
        after: null,
        ip: input.ip,
      },
      tx,
    );

    return { ok: true as const };
  });
}
