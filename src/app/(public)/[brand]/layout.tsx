import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandHeader } from "@/components/brand-header";
import {
  brandSlugs,
  getBrandTheme,
  isBrandSlug,
  type BrandTheme,
} from "@/lib/brands";
import { getCatalogueSearch } from "@/server/catalogue/read";
import { getSession } from "@/server/auth/session";

export const instant = false;

type BrandParams = Promise<{ brand: string }>;

export function generateStaticParams() {
  return brandSlugs.map((brand) => ({ brand }));
}

export async function generateMetadata({
  params,
}: {
  params: BrandParams;
}): Promise<Metadata> {
  const { brand: slug } = await params;
  if (!isBrandSlug(slug)) return {};
  const brand = getBrandTheme(slug);
  return {
    title: `${brand.name} — Tasiri House`,
    description: brand.description,
  };
}

function brandStyle(brand: BrandTheme): CSSProperties {
  return {
    "--brand-primary": brand.primary,
    "--brand-primary-hover": brand.primaryHover,
    "--brand-secondary": brand.secondary,
    "--brand-accent": brand.accent,
    "--brand-soft": brand.soft,
    "--brand-canvas": brand.canvas,
    "--brand-surface": brand.surface,
    "--brand-card": brand.card,
    "--brand-card-alt": brand.cardAlt,
    "--brand-ink": brand.ink,
    "--brand-muted": brand.muted,
    "--brand-border": brand.border,
    "--brand-cta-bg": brand.ctaBg,
    "--brand-cta-ink": brand.ctaInk,
    "--background": brand.canvas,
    "--foreground": brand.ink,
    "--card": brand.card,
    "--card-foreground": brand.ink,
    "--popover": brand.card,
    "--popover-foreground": brand.ink,
    "--muted": brand.cardAlt,
    "--muted-foreground": brand.muted,
    "--primary": brand.primary,
    "--primary-foreground": "#ffffff",
    "--border": brand.border,
    "--input": brand.border,
    "--ring": brand.primary,
    colorScheme: brand.mode,
  } as CSSProperties;
}

export default async function BrandLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: BrandParams;
}) {
  const [{ brand: slug }, session] = await Promise.all([params, getSession()]);
  if (!isBrandSlug(slug)) notFound();

  const brand = getBrandTheme(slug);
  const searchHits = await getCatalogueSearch(slug);

  return (
    <div
      data-brand={brand.slug}
      data-theme={brand.mode}
      className="flex flex-1 flex-col bg-[var(--brand-canvas)] text-[var(--brand-ink)]"
      style={brandStyle(brand)}
    >
      <BrandHeader
        brand={brand}
        searchHits={searchHits}
        user={
          session
            ? { name: session.user.name, email: session.user.email }
            : null
        }
      />
      {children}
    </div>
  );
}
