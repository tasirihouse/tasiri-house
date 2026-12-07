import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/prisma";
import type { UserStatus } from "@generated/prisma/client";
import { ForbiddenError } from "@/server/auth/errors";
import {
  GLOBAL_ONLY_PERMISSION_SET,
  type PermissionKey,
} from "@/server/auth/permissions";

export type PermissionGrant = {
  permission: PermissionKey;
  brandId: string | null;
};

export type Principal = {
  userId: string;
  status: UserStatus;
  grants: PermissionGrant[];
};

export const loadPrincipal = cache(
  async (userId: string): Promise<Principal> => {
    const user = await prisma.staffUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        userRoles: {
          select: {
            brandId: true,
            role: {
              select: {
                permissions: {
                  select: {
                    permission: { select: { key: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return { userId, status: "DELETED", grants: [] };
    }

    const grants: PermissionGrant[] = [];
    for (const userRole of user.userRoles) {
      for (const rolePermission of userRole.role.permissions) {
        grants.push({
          permission: rolePermission.permission.key as PermissionKey,
          brandId: userRole.brandId,
        });
      }
    }

    return {
      userId: user.id,
      status: user.status,
      grants,
    };
  },
);

/**
 * Fail-closed access check.
 * - User must be ACTIVE
 * - A grant matches if it is global (brandId null), or the permission is not
 *   global-only and the grant's brand matches the brand being checked
 * - If no brandId is passed, only global grants count
 */
export function can(
  principal: Principal,
  permission: PermissionKey,
  brandId?: string | null,
): boolean {
  if (principal.status !== "ACTIVE") {
    return false;
  }

  const isGlobalOnly = GLOBAL_ONLY_PERMISSION_SET.has(permission);

  return principal.grants.some((grant) => {
    if (grant.permission !== permission) {
      return false;
    }

    // Global grant covers any brand (and no-brand checks)
    if (grant.brandId === null) {
      return true;
    }

    // Brand-scoped grant: never valid for global-only permissions
    if (isGlobalOnly) {
      return false;
    }

    // No brand requested → only global grants count
    if (brandId === undefined || brandId === null) {
      return false;
    }

    return grant.brandId === brandId;
  });
}

/**
 * True when the principal holds the permission on any brand, or globally.
 * Use this to decide whether a navigation entry exists. Page actions still
 * call can() with the brand being touched.
 * A brand-scoped grant never counts for a global-only permission.
 */
export function canAnywhere(
  principal: Principal,
  permission: PermissionKey,
): boolean {
  if (principal.status !== "ACTIVE") {
    return false;
  }

  const isGlobalOnly = GLOBAL_ONLY_PERMISSION_SET.has(permission);

  return principal.grants.some((grant) => {
    if (grant.permission !== permission) {
      return false;
    }
    if (isGlobalOnly && grant.brandId !== null) {
      return false;
    }
    return true;
  });
}

export function assertCan(
  principal: Principal,
  permission: PermissionKey,
  brandId?: string | null,
): void {
  if (!can(principal, permission, brandId)) {
    throw new ForbiddenError();
  }
}

export function principalHasAnyStaffRole(principal: Principal): boolean {
  return principal.grants.length > 0;
}
