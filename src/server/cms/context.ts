import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { brandAccess, scopeBrandId } from "@/lib/cms/brand-access";
import { CMS_BRAND_COOKIE, CMS_SIDEBAR_COOKIE } from "@/lib/cms/cookies";
import {
  cmsEnvironment,
  environmentHint,
  environmentLabel,
} from "@/lib/cms/environment";
import { initials } from "@/lib/cms/format";
import { navigationFor } from "@/lib/cms/navigation";
import type { CmsShellModel } from "@/lib/cms/shell-model";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";
import { canAnywhere } from "@/server/auth/rbac";
import { withDevDataCache } from "@/server/dev-data-cache";

const DEV_BRANDS_TTL_MS = 30_000;

const loadActiveBrands = cache(async () =>
  withDevDataCache("cms:active-brands", DEV_BRANDS_TTL_MS, () =>
    prisma.brand.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true },
    }),
  ),
);

export const getCmsRequestContext = cache(async () => {
  const { session, principal } = await requireCmsTwoFactor();
  const [brands, roleGrants, jar] = await Promise.all([
    loadActiveBrands(),
    prisma.userRole.findMany({
      where: { userId: session.user.id },
      select: {
        role: { select: { name: true } },
        brand: { select: { name: true } },
      },
    }),
    cookies(),
  ]);

  const access = brandAccess(principal.grants, brands);
  const cookieScope = jar.get(CMS_BRAND_COOKIE)?.value;
  const scope =
    !access.locked &&
    cookieScope &&
    access.options.some((option) => option.slug === cookieScope)
      ? cookieScope
      : access.defaultScope;
  const brandLabel =
    access.options.find((option) => option.slug === scope)?.label ??
    "All brands";

  const roleNames = [
    ...new Set(roleGrants.map((grant) => grant.role.name)),
  ].slice(0, 2);
  const stationNames = [
    ...new Set(roleGrants.map((grant) => grant.brand?.name ?? "Platform")),
  ];
  const roleLine =
    roleNames.length === 0
      ? "Staff"
      : stationNames.length === 1
        ? `${roleNames.join(" · ")} · ${stationNames[0]}`
        : roleNames.join(" · ");

  return {
    session,
    principal,
    brands,
    access,
    scope,
    brandId: scopeBrandId(scope, brands),
    brandLabel,
    roleLine,
    sidebarCollapsed: jar.get(CMS_SIDEBAR_COOKIE)?.value === "1",
    environment: cmsEnvironment(),
  };
});

function missingTwoFactorWhere(brandId: string | null) {
  return {
    OR: [{ twoFactorEnabled: false }, { twoFactorEnabled: null }],
    ...(brandId ? { userRoles: { some: { brandId } } } : {}),
  };
}

export async function loadCmsShell(): Promise<CmsShellModel> {
  const ctx = await getCmsRequestContext();
  const canSee = (permission: Parameters<typeof canAnywhere>[1]) =>
    canAnywhere(ctx.principal, permission);
  const alerts: CmsShellModel["alerts"] = [];

  if (canSee("role.assign") || canSee("user.manage")) {
    const now = new Date();
    const [invites, missingTwoFactor] = await Promise.all([
      canSee("role.assign")
        ? prisma.staffInvite.count({
            where: {
              acceptedAt: null,
              expiresAt: { gt: now },
              ...(ctx.brandId ? { brandId: ctx.brandId } : {}),
            },
          })
        : Promise.resolve(0),
      prisma.staffUser.count({
        where: missingTwoFactorWhere(ctx.brandId),
      }),
    ]);

    if (invites > 0) {
      alerts.push({
        id: "invites",
        title:
          invites === 1
            ? "1 invite is still open"
            : `${invites} invites are still open`,
        detail: "Waiting on someone to accept and enrol.",
        href: "/cms/roles#invites",
      });
    }

    if (missingTwoFactor > 0 && canSee("role.assign")) {
      alerts.push({
        id: "two-factor",
        title:
          missingTwoFactor === 1
            ? "1 staff account has no authenticator"
            : `${missingTwoFactor} staff accounts have no authenticator`,
        detail: "They are sent to enrolment before the CMS opens.",
        href: "/cms/roles#accounts",
      });
    }
  }

  const environment = ctx.environment;

  return {
    nav: navigationFor(canSee),
    user: {
      name: ctx.session.user.name,
      email: ctx.session.user.email,
      initials: initials(ctx.session.user.name),
      roleLine: ctx.roleLine,
    },
    brand: {
      scope: ctx.scope,
      locked: ctx.access.locked,
      label: ctx.brandLabel,
      options: ctx.access.options,
    },
    environment,
    environmentLabel: environmentLabel(environment),
    environmentHint: environmentHint(environment),
    alerts,
    settingsHref: canSee("settings.manage") ? "/cms/settings" : null,
    sidebarCollapsed: ctx.sidebarCollapsed,
  };
}
