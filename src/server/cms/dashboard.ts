import "server-only";

import { prisma } from "@/lib/prisma";
import type { CmsBrandRecord } from "@/lib/cms/brand-access";
import { dashboardKind } from "@/lib/cms/dashboard-kind";
import type { DashboardModel } from "@/lib/cms/dashboard-model";
import {
  auditActionLabel,
  firstName,
  formatCount,
  formatWhen,
  lagosGreeting,
} from "@/lib/cms/format";
import {
  comparePeriods,
  parseRange,
  rangeWindow,
  type DashboardRange,
} from "@/lib/cms/metrics";
import { getCmsRequestContext } from "@/server/cms/context";
import type { PermissionKey } from "@/server/auth/permissions";
import { canAnywhere } from "@/server/auth/rbac";

const numberFormat = new Intl.NumberFormat("en-GB");

const capabilityCopy: Partial<Record<PermissionKey, string>> = {
  "content.read": "Read titles",
  "content.create": "Create titles",
  "content.update": "Edit titles",
  "content.publish": "Publish",
  "content.unpublish": "Take a title down",
  "content.archive": "Archive",
  "media.upload": "Upload media",
  "homepage.manage": "Arrange the homepage",
  "category.manage": "Manage categories",
  "report.view": "Read reports, once insights open",
};

function stationTone(slug: string): "eko" | "city" | "platform" {
  if (slug === "eko") return "eko";
  if (slug === "city") return "city";
  return "platform";
}

async function countAudit(
  brandId: string | null | undefined,
  from: Date,
  to: Date,
) {
  return prisma.auditLog.count({
    where: {
      createdAt: { gte: from, lt: to },
      ...(brandId ? { brandId } : {}),
    },
  });
}

async function loadOperations(
  brandId: string | null,
  brands: readonly CmsBrandRecord[],
  scope: string,
  range: DashboardRange,
  has: (permission: PermissionKey) => boolean,
): Promise<
  Pick<
    Extract<DashboardModel, { kind: "operations" }>,
    "kpis" | "attention" | "activity" | "stations"
  >
> {
  const { start, end, previousStart } = rangeWindow(range);
  const canViewUsers = has("user.view");
  const canAudit = has("audit.view");
  const canAssign = has("role.assign");
  const canManageUsers = has("user.manage");

  const staffWhere = brandId ? { userRoles: { some: { brandId } } } : {};
  const inviteWhere = {
    acceptedAt: null,
    expiresAt: { gt: new Date() },
    ...(brandId ? { brandId } : {}),
  };
  const missingTwoFactorWhere = {
    OR: [{ twoFactorEnabled: false }, { twoFactorEnabled: null }],
    ...staffWhere,
  };

  const [
    staffCount,
    staffWithSecondFactor,
    missingTwoFactor,
    viewerCount,
    newViewers,
    previousViewers,
    auditCount,
    previousAudit,
    pendingInvites,
    recentAudit,
    stationCounts,
  ] = await Promise.all([
    prisma.staffUser.count({ where: staffWhere }),
    canManageUsers || canAssign
      ? prisma.staffUser.count({
          where: { ...staffWhere, twoFactorEnabled: true },
        })
      : Promise.resolve(0),
    canManageUsers || canAssign
      ? prisma.staffUser.count({ where: missingTwoFactorWhere })
      : Promise.resolve(0),
    canViewUsers ? prisma.user.count() : Promise.resolve(0),
    canViewUsers
      ? prisma.user.count({ where: { createdAt: { gte: start, lt: end } } })
      : Promise.resolve(0),
    canViewUsers
      ? prisma.user.count({
          where: { createdAt: { gte: previousStart, lt: start } },
        })
      : Promise.resolve(0),
    canAudit ? countAudit(brandId, start, end) : Promise.resolve(0),
    canAudit ? countAudit(brandId, previousStart, start) : Promise.resolve(0),
    canAssign
      ? prisma.staffInvite.count({ where: inviteWhere })
      : Promise.resolve(0),
    canAudit
      ? prisma.auditLog.findMany({
          where: {
            createdAt: { gte: start, lt: end },
            ...(brandId ? { brandId } : {}),
          },
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true,
            action: true,
            entityType: true,
            createdAt: true,
            actor: { select: { name: true } },
            brand: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
    canAudit && scope === "all"
      ? Promise.all(
          brands.map(async (brand) => ({
            id: brand.id,
            label: brand.name,
            count: await prisma.auditLog.count({
              where: { brandId: brand.id, createdAt: { gte: start, lt: end } },
            }),
            tone: stationTone(brand.slug),
          })),
        )
      : Promise.resolve(null),
  ]);

  const platformAudit =
    canAudit && scope === "all"
      ? await prisma.auditLog.count({
          where: { brandId: null, createdAt: { gte: start, lt: end } },
        })
      : 0;

  const kpis: Extract<DashboardModel, { kind: "operations" }>["kpis"] = [
    {
      id: "staff",
      label: "Staff",
      value: formatCount(staffCount),
      hint: brandId
        ? "People with a role on this station."
        : "People with a CMS role.",
      comparison: null,
    },
  ];

  if (canViewUsers) {
    kpis.push(
      {
        id: "viewers",
        label: "Viewers",
        value: formatCount(viewerCount),
        hint: "Registered viewer accounts. They are not tied to a station yet, so this stays platform-wide.",
        comparison: null,
      },
      {
        id: "new-viewers",
        label: "New viewers",
        value: formatCount(newViewers),
        hint: "Viewer accounts created in this range, divided against the range before it.",
        comparison: comparePeriods(newViewers, previousViewers),
      },
    );
  }

  if (canAudit) {
    kpis.push({
      id: "audit",
      label: "Audit events",
      value: formatCount(auditCount),
      hint: brandId
        ? "Recorded actions for this station in the range."
        : "Recorded actions across the platform in the range.",
      comparison: comparePeriods(auditCount, previousAudit),
    });
  }

  if (canAssign) {
    kpis.push({
      id: "invites",
      label: "Open invites",
      value: formatCount(pendingInvites),
      hint: "Sent, not yet accepted, and not expired. A snapshot, not a trend.",
      comparison: null,
    });
  }

  if (canManageUsers || canAssign) {
    const coverage =
      staffCount === 0
        ? 0
        : Math.round((staffWithSecondFactor / staffCount) * 100);
    kpis.push({
      id: "two-factor",
      label: "Authenticator",
      value: `${numberFormat.format(coverage)}%`,
      hint: `${formatCount(staffWithSecondFactor)} of ${formatCount(staffCount)} staff on this scope have an authenticator enrolled.`,
      comparison: null,
    });
  }

  const attention: Extract<
    DashboardModel,
    { kind: "operations" }
  >["attention"] = [];
  if (canAssign && pendingInvites > 0) {
    attention.push({
      id: "invites",
      title:
        pendingInvites === 1
          ? "1 invite is waiting"
          : `${formatCount(pendingInvites)} invites are waiting`,
      detail: "Open the roles desk to see who has not accepted.",
      href: "/cms/roles#invites",
    });
  }
  if ((canAssign || canManageUsers) && missingTwoFactor > 0) {
    attention.push({
      id: "two-factor",
      title:
        missingTwoFactor === 1
          ? "1 staff account has no authenticator"
          : `${formatCount(missingTwoFactor)} staff accounts have no authenticator`,
      detail: "They are stopped at enrolment until an authenticator is on.",
      href: canAssign ? "/cms/roles#accounts" : null,
    });
  }

  const stations =
    stationCounts === null
      ? null
      : [
          ...stationCounts,
          {
            id: "platform",
            label: "Platform",
            count: platformAudit,
            tone: "platform" as const,
          },
        ];

  return {
    kpis,
    attention,
    activity: canAudit
      ? recentAudit.map((entry) => ({
          id: entry.id,
          title: auditActionLabel(entry.action),
          detail: [
            entry.actor?.name ?? "System",
            entry.entityType,
            entry.brand?.name,
          ]
            .filter(Boolean)
            .join(" · "),
          when: formatWhen(entry.createdAt),
        }))
      : null,
    stations,
  };
}

export async function loadDashboard(
  rangeRaw: string | undefined,
): Promise<DashboardModel> {
  const ctx = await getCmsRequestContext();
  const has = (permission: PermissionKey) =>
    canAnywhere(ctx.principal, permission);
  const kind = dashboardKind(has);
  const range = parseRange(rangeRaw);
  const base = {
    greeting: lagosGreeting(),
    name: firstName(ctx.session.user.name),
    brandLabel: ctx.brandLabel,
    brandSlug: ctx.scope,
    range,
  };

  if (kind === "operations") {
    const operations = await loadOperations(
      ctx.brandId,
      ctx.brands,
      ctx.scope,
      range,
      has,
    );
    return { kind, ...base, ...operations };
  }

  if (kind === "editorial") {
    const capabilities = [
      ...new Set(
        ctx.principal.grants
          .map((grant) => capabilityCopy[grant.permission])
          .filter((line): line is string => Boolean(line)),
      ),
    ];
    return { kind, ...base, capabilities };
  }

  if (kind === "support") {
    const canLookup = has("user.view");
    const recent = canLookup
      ? await prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
            createdAt: true,
          },
        })
      : [];
    return {
      kind,
      ...base,
      canLookup,
      recent: recent.map((viewer) => ({
        id: viewer.id,
        name: viewer.name,
        email: viewer.email,
        status: viewer.status,
        when: formatWhen(viewer.createdAt),
      })),
    };
  }

  return { kind, ...base };
}
