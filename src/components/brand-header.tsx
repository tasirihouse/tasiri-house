"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Play,
  Search,
  User as UserIcon,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  brandHref,
  brandSlugs,
  getBrandTheme,
  type BrandTheme,
} from "@/lib/brands";
import type { CatalogueSearchHit } from "@/lib/catalogue-search";
import {
  continueWatching,
  liveChannels,
  trending,
} from "@/lib/landing-content";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function BrandHeader({
  brand,
  user,
  searchHits,
}: {
  brand: BrandTheme;
  user: { name?: string | null; email: string } | null;
  searchHits?: CatalogueSearchHit[];
}) {
  const router = useRouter();
  const sister = getBrandTheme(brand.sister);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  async function signOut() {
    setMobileOpen(false);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const initials = user
    ? (user.name ?? user.email)
        .split(/[\s@]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || brand.shortName.slice(0, 2)
    : null;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const scoped = searchHits ?? [
      ...trending
        .filter((item) => item.brand === brand.slug || item.brand === "both")
        .map((item) => ({
          id: item.id,
          title: item.title,
          subtitle: `${item.genre} · ${item.year} · ${item.resolution}`,
          badge: item.badge.label,
          image: item.image,
          href: brandHref(brand.slug),
        })),
      ...continueWatching
        .filter((item) => item.brand === brand.slug)
        .map((item) => ({
          id: item.id,
          title: item.title,
          subtitle: `${item.seasonEpisode} · ${item.episode}`,
          badge: brand.shortName,
          image: item.image,
          href: brandHref(brand.slug),
        })),
      ...liveChannels
        .filter((ch) => ch.brand === brand.slug)
        .map((ch) => ({
          id: ch.id,
          title: ch.name,
          subtitle: `Live · ${ch.program}`,
          badge: "LIVE",
          image: ch.image,
          href: brandHref(brand.slug),
        })),
    ];

    if (!q) return scoped.slice(0, 6);
    return scoped
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(q) ||
          entry.subtitle.toLowerCase().includes(q) ||
          entry.badge.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [brand.shortName, brand.slug, query, searchHits]);

  const stations = brandSlugs.map((slug) => getBrandTheme(slug));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--brand-border)] bg-[var(--brand-surface)]/95 text-[var(--brand-ink)] backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1560px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex h-full min-w-0 items-center gap-6 lg:gap-9">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-border)] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[var(--brand-muted)] uppercase transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-ink)]"
                aria-label="Back to Tasiri House home"
              >
                <Play className="size-2.5 fill-current" />
                <span className="hidden sm:inline">Tasiri House</span>
              </Link>

              <Link
                href={brandHref(brand.slug)}
                className="group flex min-w-0 items-center gap-2 focus-visible:outline-none"
                onClick={() => setMobileOpen(false)}
              >
                <span
                  className="size-2 shrink-0 rounded-full bg-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <span className="font-display truncate text-lg font-bold tracking-[-0.02em] sm:text-xl">
                  {brand.wordmark}
                </span>
              </Link>
            </div>

            <nav
              aria-label={`${brand.name} navigation`}
              className="hidden h-full items-center gap-6 lg:flex"
            >
              {brand.nav.map((link) => {
                const isHash = link.href.includes("#");
                const active = !isHash && Boolean(link.matchExact);

                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    className={cn(
                      "relative flex h-full items-center text-[13px] whitespace-nowrap transition-colors",
                      active
                        ? "font-semibold text-[var(--brand-ink)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[var(--brand-primary)]"
                        : "text-[var(--brand-muted)] hover:text-[var(--brand-ink)]",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Compact Desktop TV Station Switcher */}
            <nav
              aria-label="Switch TV station"
              className="hidden items-center rounded-full border border-[var(--brand-border)] bg-[var(--brand-card-alt)] p-0.5 md:inline-flex"
            >
              {stations.map((station) => {
                const isCurrent = station.slug === brand.slug;
                return (
                  <Link
                    key={station.slug}
                    href={brandHref(station.slug)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition",
                      isCurrent
                        ? "shadow-xs"
                        : "text-[var(--brand-muted)] hover:text-[var(--brand-ink)]",
                    )}
                    style={
                      isCurrent
                        ? {
                            backgroundColor: brand.ctaBg,
                            color: brand.ctaInk,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: isCurrent
                          ? brand.ctaInk
                          : station.primary,
                      }}
                      aria-hidden="true"
                    />
                    {station.slug === "city" ? "City TV" : station.name}
                  </Link>
                );
              })}
            </nav>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="size-10 rounded-full text-[var(--brand-muted)] hover:bg-[var(--brand-card-alt)] hover:text-[var(--brand-ink)] sm:size-9"
              aria-label={`Search ${brand.name}`}
            >
              <Search className="size-4" />
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className="hidden items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-card)] py-1 pr-2 pl-1 text-xs font-semibold text-[var(--brand-ink)] transition hover:border-[var(--brand-primary)] sm:inline-flex"
                      aria-label="Account menu"
                    />
                  }
                >
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[10px] font-bold text-white">
                    {initials}
                  </span>
                  <ChevronDown className="size-3.5 text-[var(--brand-muted)]" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-56 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-card)] p-1.5 text-[var(--brand-ink)] shadow-lg"
                >
                  <div className="px-2.5 py-2">
                    <p className="truncate text-xs font-semibold">
                      {user.name?.trim() || user.email}
                    </p>
                    <p className="truncate text-[11px] text-[var(--brand-muted)]">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator className="bg-[var(--brand-border)]" />
                  <DropdownMenuItem
                    onClick={() => router.push("/account")}
                    className="cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-[var(--brand-card-alt)]"
                  >
                    <UserIcon className="mr-2 size-3.5 text-[var(--brand-muted)]" />
                    Account Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/library")}
                    className="cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-[var(--brand-card-alt)]"
                  >
                    <Play className="mr-2 size-3.5 text-[var(--brand-muted)]" />
                    My Library
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-[var(--brand-border)]" />
                  <DropdownMenuItem
                    onClick={signOut}
                    className="text-destructive cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-[var(--brand-card-alt)]"
                  >
                    <LogOut className="mr-2 size-3.5" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/sign-in"
                className="hidden items-center rounded-full px-4 py-1.5 text-xs font-semibold transition hover:opacity-90 sm:inline-flex"
                style={{
                  backgroundColor: brand.ctaBg,
                  color: brand.ctaInk,
                }}
              >
                Sign in
              </Link>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 rounded-full text-[var(--brand-ink)] hover:bg-[var(--brand-card-alt)] lg:hidden"
              onClick={() => setMobileOpen((value) => !value)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Always-Visible TV Station Switcher */}
        <nav
          aria-label="Switch TV station"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-[var(--brand-border)]/70 px-4 py-1.5 md:hidden"
        >
          <Link
            href="/"
            className="shrink-0 rounded-full border border-[var(--brand-border)] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[var(--brand-muted)] transition hover:text-[var(--brand-ink)]"
          >
            All TV
          </Link>
          {stations.map((station) => {
            const isCurrent = station.slug === brand.slug;
            return (
              <Link
                key={station.slug}
                href={brandHref(station.slug)}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition",
                  isCurrent
                    ? "border-transparent shadow-xs"
                    : "border-[var(--brand-border)] bg-[var(--brand-card-alt)] text-[var(--brand-ink)]",
                )}
                style={
                  isCurrent
                    ? {
                        backgroundColor: brand.ctaBg,
                        color: brand.ctaInk,
                      }
                    : undefined
                }
              >
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: isCurrent ? brand.ctaInk : station.primary,
                  }}
                  aria-hidden="true"
                />
                {station.slug === "city" ? "City TV" : station.name}
              </Link>
            );
          })}
        </nav>

        {mobileOpen && (
          <div className="border-t border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 pt-3 pb-5 lg:hidden">
            <div className="mx-auto max-w-[1440px] space-y-4">
              <div className="border-b border-[var(--brand-border)] pb-3">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--brand-primary)] uppercase">
                  {brand.stationLabel} · {brand.editionBadge}
                </p>
                <p className="font-display mt-1 text-xl font-bold text-[var(--brand-ink)]">
                  {brand.wordmark}
                </p>
              </div>

              <nav
                aria-label={`${brand.name} mobile navigation`}
                className="divide-y divide-[var(--brand-border)]"
              >
                {brand.nav.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-[46px] items-center justify-between text-sm transition",
                      link.matchExact
                        ? "font-semibold text-[var(--brand-primary)]"
                        : "text-[var(--brand-ink)]",
                    )}
                  >
                    <span>{link.label}</span>
                    <ChevronRight className="size-4 text-[var(--brand-muted)]" />
                  </Link>
                ))}
              </nav>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center rounded-lg border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-ink)]"
                >
                  Tasiri House Hub
                </Link>
                <Link
                  href={brandHref(sister.slug)}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center gap-1 rounded-lg text-xs font-semibold"
                  style={{
                    backgroundColor: brand.ctaBg,
                    color: brand.ctaInk,
                  }}
                >
                  {sister.wordmark}
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent
          style={
            {
              "--background": brand.card,
              "--foreground": brand.ink,
              "--border": brand.border,
              "--popover": brand.card,
              "--popover-foreground": brand.ink,
              "--muted": brand.cardAlt,
              "--muted-foreground": brand.muted,
            } as React.CSSProperties
          }
          className="border-[var(--brand-border)] bg-[var(--brand-card)] p-0 text-[var(--brand-ink)] sm:max-w-lg"
        >
          <DialogHeader className="border-b border-[var(--brand-border)] px-4 pt-4 pb-3">
            <DialogTitle className="font-display text-xl text-[var(--brand-ink)]">
              Search {brand.wordmark}
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--brand-muted)]">
              Titles, live channels, and originals on {brand.name}.
            </DialogDescription>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--brand-muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${brand.shortName}…`}
                className="h-11 border-[var(--brand-border)] bg-[var(--brand-canvas)] pl-9 text-sm text-[var(--brand-ink)] placeholder:text-[var(--brand-muted)]"
                autoFocus
              />
            </div>
          </DialogHeader>

          <div className="max-h-[55vh] space-y-1 overflow-y-auto p-3">
            {searchResults.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--brand-muted)]">
                No titles matched “{query}”.
              </p>
            ) : (
              searchResults.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-[var(--brand-card-alt)]"
                >
                  <div className="bg-hero relative h-12 w-20 shrink-0 overflow-hidden rounded-md">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--brand-ink)]">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[var(--brand-muted)]">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded border border-[var(--brand-border)] px-2 py-0.5 font-mono text-[10px] text-[var(--brand-muted)] uppercase">
                    {item.badge}
                  </span>
                </Link>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
