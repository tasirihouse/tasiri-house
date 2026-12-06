import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { env } from "@/lib/env";
import {
  cmsEnvironment,
  environmentHint,
  environmentLabel,
} from "@/lib/cms/environment";
import { prisma } from "@/lib/prisma";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";
import { canAnywhere } from "@/server/auth/rbac";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings",
};

function appHost(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export default async function CmsSettingsPage() {
  const { principal } = await requireCmsTwoFactor();
  if (!canAnywhere(principal, "settings.manage")) redirect("/cms");

  const environment = cmsEnvironment();
  const brandCount = await prisma.brand.count({ where: { status: "ACTIVE" } });
  const rows = [
    { label: "Environment", value: environmentLabel(environment) },
    { label: "Host", value: appHost(env.NEXT_PUBLIC_APP_URL) },
    { label: "Email delivery", value: env.EMAIL_DELIVERY },
    { label: "Stations", value: String(brandCount) },
    {
      label: "Staff sign-in",
      value: "Authenticator required before the CMS opens",
    },
  ];

  return (
    <div>
      <CmsPageHeader
        eyebrow="Platform"
        title="Settings"
        description={environmentHint(environment)}
      />
      <dl className="border-hairline bg-linen divide-hairline divide-y rounded-2xl border">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap items-baseline justify-between gap-3 px-5 py-4"
          >
            <dt className="label-caps text-slate">{row.label}</dt>
            <dd className="text-ink text-sm font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
