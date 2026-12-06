import type { PermissionKey } from "@/server/auth/permissions";

export type DashboardKind =
  "operations" | "editorial" | "support" | "finance" | "home";

const editorialPermissions: readonly PermissionKey[] = [
  "content.read",
  "content.create",
  "content.update",
  "content.publish",
  "content.unpublish",
  "content.archive",
  "media.upload",
  "homepage.manage",
  "category.manage",
];

const financePermissions: readonly PermissionKey[] = [
  "order.view",
  "refund.issue",
  "reconciliation.manage",
  "report.view",
  "report.export",
  "pricing.manage",
  "plan.manage",
  "payment.settings",
];

/**
 * One shell, different desks. Platform tools win, then the catalogue,
 * then viewer lookup, then money. A super admin holds every permission
 * and lands on operations.
 */
export function dashboardKind(
  has: (permission: PermissionKey) => boolean,
): DashboardKind {
  if (has("role.assign") || has("audit.view") || has("settings.manage")) {
    return "operations";
  }
  if (editorialPermissions.some((permission) => has(permission))) {
    return "editorial";
  }
  if (has("user.view") || has("support.view")) {
    return "support";
  }
  if (financePermissions.some((permission) => has(permission))) {
    return "finance";
  }
  return "home";
}
