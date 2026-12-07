import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { brandHref, getBrandTheme, type BrandTheme } from "@/lib/brands";
import type { BrandSlug } from "@/lib/landing-content";

export function SiteFooter({ brand }: { brand?: BrandSlug }) {
  const theme: BrandTheme | null = brand ? getBrandTheme(brand) : null;
  const sister = theme ? getBrandTheme(theme.sister) : null;

  return (
    <footer
      className={
        theme
          ? "mt-auto border-t border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-ink)]"
          : "border-hairline bg-linen mt-auto border-t"
      }
    >
      <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-4 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px]">
          {theme ? (
            <>
              <Link
                href={brandHref(theme.slug)}
                className="inline-flex items-center"
                aria-label={theme.name}
              >
                <BrandLogo brand={theme} />
              </Link>
              <span className="text-[var(--brand-muted)]" aria-hidden="true">
                •
              </span>
              <Link
                href="/"
                className="text-[var(--brand-muted)] transition hover:text-[var(--brand-ink)]"
              >
                A Tasiri House Station
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/"
                className="text-ink font-extrabold tracking-[-0.02em]"
              >
                Tasiri House
              </Link>
              <span className="text-slate/50" aria-hidden="true">
                •
              </span>
              <span className="text-slate">
                EKO TV &amp; THE CITY TV Broadcast Network
              </span>
            </>
          )}
        </div>

        <nav
          aria-label="Footer navigation"
          className={
            theme
              ? "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--brand-muted)]"
              : "text-slate flex flex-wrap items-center gap-x-5 gap-y-2 text-xs"
          }
        >
          {theme && sister ? (
            <>
              <Link
                href={brandHref(sister.slug)}
                className="font-medium transition hover:text-[var(--brand-primary)]"
              >
                Switch to {sister.wordmark}
              </Link>
              <Link
                href="/"
                className="transition hover:text-[var(--brand-ink)]"
              >
                Tasiri House Hub
              </Link>
            </>
          ) : (
            <>
              <Link href="/eko" className="hover:text-eko transition">
                EKO TV
              </Link>
              <Link href="/city" className="hover:text-city transition">
                City TV
              </Link>
            </>
          )}
          <span className="cursor-default opacity-75">Privacy Policy</span>
          <span className="cursor-default opacity-75">Terms of Service</span>
          <span className="cursor-default opacity-75">Help Center</span>
          <span
            className={
              theme
                ? "font-semibold text-[var(--brand-ink)]"
                : "text-ink font-semibold"
            }
          >
            © 2026 Tasiri House
          </span>
        </nav>
      </div>
    </footer>
  );
}
