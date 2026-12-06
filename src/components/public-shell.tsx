"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { isBrandSlug } from "@/lib/brands";
import type { CatalogueSearchHit } from "@/lib/catalogue-search";

export function PublicShell({
  user,
  searchHits,
  children,
}: {
  user: { name: string; email: string } | null;
  searchHits?: CatalogueSearchHit[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const segment = pathname.split("/").filter(Boolean)[0] ?? "";
  const onBrandRoute = isBrandSlug(segment);

  return (
    <>
      {!onBrandRoute ? (
        <SiteHeader user={user} searchHits={searchHits} />
      ) : null}
      {children}
    </>
  );
}
