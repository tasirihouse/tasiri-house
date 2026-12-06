import type { PermissionKey } from "@/server/auth/permissions";

/**
 * CMS navigation. Adding a page is one entry in CMS_NAVIGATION.
 * The sidebar shows every released desk the person is allowed to open, and
 * hides a group that would be empty. A super admin, who holds every
 * permission, sees the full list and can switch every brand.
 * The server still checks every action.
 */

export const CMS_PHASES = [
  "foundation",
  "content",
  "commerce",
  "audience",
  "insights",
] as const;

export type CmsPhase = (typeof CMS_PHASES)[number];

/** Every phase is in the sidebar. Permission still decides who sees each item. */
export const RELEASED_CMS_PHASES: readonly CmsPhase[] = CMS_PHASES;

export const CMS_ICONS = [
  "dashboard",
  "content",
  "media",
  "homepage",
  "categories",
  "rights",
  "orders",
  "subscriptions",
  "plans",
  "refunds",
  "reconcile",
  "users",
  "support",
  "reports",
  "roles",
  "audit",
  "settings",
  "system",
] as const;

export type CmsIconName = (typeof CMS_ICONS)[number];

export type CmsNavItem = {
  label: string;
  href: string;
  icon: CmsIconName;
  /** Shown when the principal holds any one of these. Empty means any staff role. */
  permissions: readonly PermissionKey[];
  phase: CmsPhase;
  exact?: boolean;
  keywords?: readonly string[];
};

export type CmsNavGroup = {
  id: string;
  label: string;
  showLabel: boolean;
  items: readonly CmsNavItem[];
};

const contentPermissions = [
  "content.read",
  "content.create",
  "content.update",
  "content.publish",
  "content.unpublish",
  "content.archive",
] as const satisfies readonly PermissionKey[];

export const CMS_NAVIGATION: readonly CmsNavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    showLabel: false,
    items: [
      {
        label: "Dashboard",
        href: "/cms",
        icon: "dashboard",
        permissions: [],
        phase: "foundation",
        exact: true,
        keywords: ["home", "overview"],
      },
    ],
  },
  {
    id: "content",
    label: "Content",
    showLabel: true,
    items: [
      {
        label: "Content",
        href: "/cms/content",
        icon: "content",
        permissions: contentPermissions,
        phase: "content",
        keywords: ["movies", "series", "episodes", "titles"],
      },
      {
        label: "Media",
        href: "/cms/media",
        icon: "media",
        permissions: ["media.upload"],
        phase: "content",
        keywords: ["uploads", "video"],
      },
      {
        label: "Homepage",
        href: "/cms/homepage",
        icon: "homepage",
        permissions: ["homepage.manage"],
        phase: "content",
        keywords: ["rails", "hero"],
      },
      {
        label: "Categories",
        href: "/cms/categories",
        icon: "categories",
        permissions: ["category.manage"],
        phase: "content",
        keywords: ["tags"],
      },
      {
        // No dedicated rights permission yet. Editors and publishers both qualify.
        label: "Rights",
        href: "/cms/rights",
        icon: "rights",
        permissions: ["content.update", "content.publish"],
        phase: "content",
        keywords: ["licences", "expiry"],
      },
    ],
  },
  {
    id: "commerce",
    label: "Commerce",
    showLabel: true,
    items: [
      {
        label: "Orders",
        href: "/cms/orders",
        icon: "orders",
        permissions: ["order.view"],
        phase: "commerce",
        keywords: ["transactions", "payments"],
      },
      {
        label: "Subscriptions",
        href: "/cms/subscriptions",
        icon: "subscriptions",
        permissions: ["order.view"],
        phase: "commerce",
      },
      {
        label: "Plans",
        href: "/cms/plans",
        icon: "plans",
        permissions: ["plan.manage", "pricing.manage"],
        phase: "commerce",
        keywords: ["pricing"],
      },
      {
        label: "Refunds",
        href: "/cms/refunds",
        icon: "refunds",
        permissions: ["refund.issue"],
        phase: "commerce",
      },
      {
        label: "Reconciliation",
        href: "/cms/reconciliation",
        icon: "reconcile",
        permissions: ["reconciliation.manage"],
        phase: "commerce",
        keywords: ["reconcile"],
      },
    ],
  },
  {
    id: "audience",
    label: "Audience",
    showLabel: true,
    items: [
      {
        label: "Users",
        href: "/cms/users",
        icon: "users",
        permissions: ["user.view"],
        phase: "foundation",
        keywords: ["viewers", "accounts", "email"],
      },
      {
        label: "Support",
        href: "/cms/support",
        icon: "support",
        permissions: ["support.view"],
        phase: "audience",
        keywords: ["cases", "grant"],
      },
    ],
  },
  {
    id: "insights",
    label: "Insights",
    showLabel: true,
    items: [
      {
        label: "Reports",
        href: "/cms/reports",
        icon: "reports",
        permissions: ["report.view", "report.export"],
        phase: "insights",
        keywords: ["exports"],
      },
    ],
  },
  {
    id: "platform",
    label: "Platform",
    showLabel: true,
    items: [
      {
        label: "Roles",
        href: "/cms/roles",
        icon: "roles",
        permissions: ["role.assign"],
        phase: "foundation",
        keywords: ["staff", "invites", "permissions"],
      },
      {
        label: "Audit log",
        href: "/cms/audit",
        icon: "audit",
        permissions: ["audit.view"],
        phase: "foundation",
        keywords: ["activity", "history"],
      },
      {
        label: "Settings",
        href: "/cms/settings",
        icon: "settings",
        permissions: ["settings.manage"],
        phase: "foundation",
      },
      {
        label: "System",
        href: "/cms/system",
        icon: "system",
        permissions: ["settings.manage"],
        phase: "insights",
        keywords: ["health", "uptime"],
      },
    ],
  },
];

export type VisibleNavGroup = {
  id: string;
  label: string;
  showLabel: boolean;
  items: {
    label: string;
    href: string;
    icon: CmsIconName;
    exact: boolean;
    keywords: string[];
  }[];
};

export function navItemByHref(href: string) {
  for (const group of CMS_NAVIGATION) {
    const item = group.items.find((entry) => entry.href === href);
    if (item) return item;
  }
  return null;
}

export function navigationFor(
  canSee: (permission: PermissionKey) => boolean,
): VisibleNavGroup[] {
  return CMS_NAVIGATION.map((group) => ({
    id: group.id,
    label: group.label,
    showLabel: group.showLabel,
    items: group.items
      .filter((item) => {
        if (!RELEASED_CMS_PHASES.includes(item.phase)) return false;
        if (item.permissions.length === 0) return true;
        return item.permissions.some((permission) => canSee(permission));
      })
      .map((item) => ({
        label: item.label,
        href: item.href,
        icon: item.icon,
        exact: item.exact ?? false,
        keywords: [...(item.keywords ?? [])],
      })),
  })).filter((group) => group.items.length > 0);
}
