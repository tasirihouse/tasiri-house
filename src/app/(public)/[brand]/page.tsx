import { notFound } from "next/navigation";
import { StationExperience } from "@/components/brand/station-experience";
import { SiteFooter } from "@/components/landing/site-footer";
import {
  getBrandContinueWatching,
  getBrandTheme,
  isBrandSlug,
} from "@/lib/brands";
import { getStationHero, getStationTrending } from "@/server/catalogue/read";

export const instant = false;

export default async function BrandHomePage({
  params,
}: {
  params: Promise<{ brand: string }>;
}) {
  const { brand: slug } = await params;
  if (!isBrandSlug(slug)) notFound();

  const brand = getBrandTheme(slug);
  const [slides, catalogue] = await Promise.all([
    getStationHero(slug),
    getStationTrending(slug),
  ]);

  return (
    <main className="flex flex-1 flex-col overflow-x-clip bg-[var(--brand-canvas)] text-[var(--brand-ink)]">
      <StationExperience
        brand={brand}
        slides={slides}
        continueItems={getBrandContinueWatching(slug)}
        catalogue={catalogue}
      />
      <SiteFooter brand={slug} />
    </main>
  );
}
