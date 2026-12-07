/**
 * Single source of truth for permission keys, global-only permissions, and built-in roles.
 * Brand scope is applied when a role is assigned to a user — roles themselves are brand-agnostic.
 */

export const PERMISSION_KEYS = [
  "content.read",
  "content.create",
  "content.update",
  "content.publish",
  "content.unpublish",
  "content.archive",
  "media.upload",
  "homepage.manage",
  "category.manage",
  "pricing.manage",
  "plan.manage",
  "payment.settings",
  "order.view",
  "refund.issue",
  "reconciliation.manage",
  "report.view",
  "report.export",
  "user.view",
  "user.manage",
  "role.assign",
  "support.view",
  "support.grant_access",
  "audit.view",
  "settings.manage",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

/** Permissions that can never come from a single-brand role grant. */
export const GLOBAL_ONLY_PERMISSIONS = [
  "category.manage",
  "plan.manage",
  "payment.settings",
  "user.manage",
  "role.assign",
  "audit.view",
  "settings.manage",
] as const satisfies readonly PermissionKey[];

export type GlobalOnlyPermission = (typeof GLOBAL_ONLY_PERMISSIONS)[number];

export const GLOBAL_ONLY_PERMISSION_SET: ReadonlySet<PermissionKey> = new Set(
  GLOBAL_ONLY_PERMISSIONS,
);

export type BuiltInRoleKey =
  | "super_admin"
  | "platform_admin"
  | "editor"
  | "publisher"
  | "producer"
  | "finance_admin"
  | "support_agent";

export type BuiltInRoleDefinition = {
  key: BuiltInRoleKey;
  name: string;
  description: string;
  permissions: readonly PermissionKey[];
};

const ALL_PERMISSIONS: readonly PermissionKey[] = PERMISSION_KEYS;

export const BUILT_IN_ROLES: readonly BuiltInRoleDefinition[] = [
  {
    key: "super_admin",
    name: "Super Admin",
    description: "Full platform access including role assignment",
    permissions: ALL_PERMISSIONS,
  },
  {
    key: "platform_admin",
    name: "Platform Admin",
    description: "Full platform access except role assignment",
    permissions: ALL_PERMISSIONS.filter((p) => p !== "role.assign"),
  },
  {
    key: "editor",
    name: "Editor",
    description: "Create and update content, manage homepage",
    permissions: [
      "content.read",
      "content.create",
      "content.update",
      "media.upload",
      "homepage.manage",
      "report.view",
    ],
  },
  {
    key: "publisher",
    name: "Publisher",
    description: "Publish, unpublish and archive content",
    permissions: [
      "content.read",
      "content.publish",
      "content.unpublish",
      "content.archive",
      "homepage.manage",
    ],
  },
  {
    key: "producer",
    name: "Producer",
    description: "Create content and upload media",
    permissions: ["content.read", "content.create", "media.upload"],
  },
  {
    key: "finance_admin",
    name: "Finance Admin",
    description: "Orders, refunds, reconciliation and pricing",
    permissions: [
      "order.view",
      "refund.issue",
      "reconciliation.manage",
      "report.view",
      "report.export",
      "pricing.manage",
    ],
  },
  {
    key: "support_agent",
    name: "Support Agent",
    description: "View users, support cases and orders",
    permissions: ["user.view", "support.view", "order.view"],
  },
] as const;
