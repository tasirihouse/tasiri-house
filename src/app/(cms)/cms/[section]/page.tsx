import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CmsDesk, isCmsDesk } from "@/components/cms/desks/cms-desk";
import { navItemByHref } from "@/lib/cms/navigation";
import { getCmsRequestContext } from "@/server/cms/context";
import { canAnywhere } from "@/server/auth/rbac";

export const instant = false;

type Params = Promise<{ section: string }>;
type SearchParams = Promise<{ kind?: string | string[] }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { section } = await params;
  const item = navItemByHref(`/cms/${section}`);
  return { title: item?.label ?? "CMS" };
}

export default async function CmsSectionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { section } = await params;
  const item = navItemByHref(`/cms/${section}`);
  if (!item || item.href === "/cms" || !isCmsDesk(section)) notFound();

  const ctx = await getCmsRequestContext();
  const allowed =
    item.permissions.length === 0 ||
    item.permissions.some((permission) =>
      canAnywhere(ctx.principal, permission),
    );
  if (!allowed) redirect("/cms");

  const query = await searchParams;
  const kindRaw = Array.isArray(query.kind) ? query.kind[0] : query.kind;

  return (
    <CmsDesk
      section={section}
      brandLabel={ctx.brandLabel}
      brandSlug={ctx.scope}
      kind={kindRaw ?? "movies"}
    />
  );
}
