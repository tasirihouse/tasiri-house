import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TitleDetail } from "@/components/player/title-detail";
import { getBrandTheme, isBrandSlug } from "@/lib/brands";
import {
  getPublishedTitle,
  getRelatedPublishedTitles,
} from "@/server/catalogue/read";

export const instant = false;

type TitleParams = Promise<{ brand: string; titleId: string }>;

export async function generateMetadata({
  params,
}: {
  params: TitleParams;
}): Promise<Metadata> {
  const { brand: slug, titleId } = await params;
  if (!isBrandSlug(slug)) return {};
  const title = await getPublishedTitle(slug, titleId);
  if (!title) return {};
  const brand = getBrandTheme(slug);
  return {
    title: `${title.title} — ${brand.name}`,
    description: title.synopsis,
  };
}

export default async function TitlePage({ params }: { params: TitleParams }) {
  const { brand: slug, titleId } = await params;
  if (!isBrandSlug(slug)) notFound();

  const title = await getPublishedTitle(slug, titleId);
  if (!title) notFound();
  const related = await getRelatedPublishedTitles(slug, title);

  return (
    <main className="flex flex-1 flex-col">
      <TitleDetail
        brand={getBrandTheme(slug)}
        title={title}
        related={related}
      />
    </main>
  );
}
