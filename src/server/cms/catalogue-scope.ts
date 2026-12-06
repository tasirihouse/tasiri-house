import "server-only";

import type { PermissionKey } from "@/server/auth/permissions";
import { can, type Principal } from "@/server/auth/rbac";

export function allowedBrandIds(
  principal: Principal,
  permission: PermissionKey,
  brands: { id: string }[],
  scopeBrandId: string | null,
) {
  const granted = brands
    .filter((brand) => can(principal, permission, brand.id))
    .map((brand) => brand.id);
  if (!scopeBrandId) return granted;
  return granted.filter((id) => id === scopeBrandId);
}
