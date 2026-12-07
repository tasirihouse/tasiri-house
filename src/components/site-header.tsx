"use client";

import { MediaImage } from "@/components/media-image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Play,
  Radio,
  Search,
  Sparkles,
  User as UserIcon,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { brandHref } from "@/lib/brands";
import type { CatalogueSearchHit } from "@/lib/catalogue-search";
import {
  continueWatching,
  liveChannels,
  trending,
} from "@/lib/landing-content";
import { cn } from "@/lib/utils";

const primaryLinks = [
  { href: "/", label: "Home", matchExact: true, tier: "core" as const },
  { href: "/eko", label: "EKO TV", tier: "core" as const },
  { href: "/city", label: "City TV", tier: "core" as const },
  { href: "/#trending", label: "Originals", tier: "more" as const },
  {
    href: "/#continue-watching",
    label: "Movies & Series",
    tier: "more" as const,
  },
  { href: "/#trending", label: "Documentaries", tier: "more" as const },
  { href: "/#live-tv", label: "Explore", tier: "more" as const },
  { href: "/library", label: "My Library", tier: "core" as const },
];

const coreLinks = primaryLinks.filter((link) => link.tier === "core");
const moreLinks = primaryLinks.filter((link) => link.tier === "more");

export function SiteHeader({
  user,
  searchHits,
}: {
  user: { name: string; email: string } | null;
  searchHits?: CatalogueSearchHit[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isLanding = pathname === "/";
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
    ? user.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || "TH"
    : null;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const titles = searchHits ?? [
      ...trending.map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: `${item.genre} · ${item.year} · ${item.resolution}`,
        badge: item.badge.label,
        image: item.image,
        href: brandHref(item.brand === "city" ? "city" : "eko"),
      })),
      ...continueWatching.map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: `${item.seasonEpisode} · ${item.episode}`,
        badge: item.brand === "eko" ? "EKO TV" : "CITY TV",
        image: item.image,
        href: brandHref(item.brand),
      })),
      ...liveChannels.map((ch) => ({
        id: ch.id,
        title: ch.name,
        subtitle: `Live · ${ch.program}`,
        badge: "LIVE",
        image: ch.image,
        href: brandHref(ch.brand),
      })),
    ];

    if (!q) return titles.slice(0, 6);
    return titles
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(q) ||
          entry.subtitle.toLowerCase().includes(q) ||
          entry.badge.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [query, searchHits]);

  return (
    <>
      <header
        className={cn(
          "z-40 h-14 transition-colors",
          isLanding
            ? "absolute inset-x-0 top-0 bg-transparent text-white"
            : "sticky top-0 border-b border-[color:var(--brand-border,var(--hairline))] bg-[color:var(--brand-surface,var(--linen))]/95 text-[color:var(--brand-ink,var(--ink))] backdrop-blur-xl",
        )}
      >
        <div className="mx-auto flex h-full w-full max-w-[1560px] items-center justify-between gap-4 px-[clamp(1rem,3vw,2.5rem)]">
          <div className="flex h-full items-center gap-5 xl:gap-9">
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2 focus-visible:outline-none"
              onClick={() => setMobileOpen(false)}
            >
              <span
                className={cn(
                  "text-[17px] font-extrabold tracking-[-0.03em] sm:text-lg",
                  isLanding
                    ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]"
                    : "text-ink",
                )}
              >
                Tasiri House
              </span>
              <span
                className="bg-eko inline-flex size-5 items-center justify-center rounded-full text-white shadow-xs transition-transform group-hover:scale-105"
                aria-hidden="true"
              >
                <Play className="ml-0.5 size-2.5 fill-current" />
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden h-full items-center gap-4 lg:flex xl:gap-6"
            >
              {coreLinks.map((link) => {
                const isHash = link.href.includes("#");
                const active = !isHash
                  ? link.matchExact
                    ? pathname === link.href
                    : pathname.startsWith(link.href)
                  : false;

                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    className={cn(
                      "relative flex h-full items-center text-[13px] whitespace-nowrap transition-colors",
                      isLanding
                        ? active
                          ? "after:bg-eko font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] after:absolute after:inset-x-0 after:bottom-2.5 after:h-[2.5px] after:rounded-full"
                          : "font-medium text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] hover:text-white"
                        : active
                          ? "text-ink after:bg-eko font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full"
                          : "text-slate hover:text-ink font-medium",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}

              {/* Secondary links: Explore menu at lg, full row at xl */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className={cn(
                        "relative flex h-full items-center gap-1 text-[13px] whitespace-nowrap transition-colors xl:hidden",
                        isLanding
                          ? "font-medium text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] hover:text-white"
                          : "text-slate hover:text-ink font-medium",
                      )}
                    />
                  }
                >
                  More
                  <ChevronDown className="size-3.5 opacity-80" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  sideOffset={4}
                  className="border-hairline bg-linen w-48 rounded-xl border p-1.5 shadow-lg"
                >
                  {moreLinks.map((link) => (
                    <DropdownMenuItem
                      key={link.label}
                      className="cursor-pointer rounded-lg p-0 text-xs font-medium"
                    >
                      <Link
                        href={link.href}
                        className="block w-full px-2.5 py-2"
                      >
                        {link.label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {moreLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "relative hidden h-full items-center text-[13px] whitespace-nowrap transition-colors xl:flex",
                    isLanding
                      ? "font-medium text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] hover:text-white"
                      : "text-slate hover:text-ink font-medium",
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className={cn(
                "size-10 rounded-full sm:size-9",
                isLanding
                  ? "text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] hover:bg-white/15 hover:text-white"
                  : "text-slate hover:bg-canvas hover:text-ink",
              )}
              aria-label="Search titles and channels"
            >
              <Search className="size-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "relative size-10 rounded-full sm:size-9",
                      isLanding
                        ? "text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] hover:bg-white/15 hover:text-white"
                        : "text-slate hover:bg-canvas hover:text-ink",
                    )}
                    aria-label="Notifications"
                  />
                }
              >
                <Bell className="size-4" />
                <span
                  className={cn(
                    "bg-eko absolute top-2.5 right-2.5 size-1.5 rounded-full ring-2",
                    isLanding ? "ring-black/50" : "ring-linen",
                  )}
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="border-hairline bg-linen w-72 rounded-xl border p-2 shadow-lg"
              >
                <DropdownMenuLabel className="text-slate px-2 py-1.5 text-xs font-semibold tracking-wider uppercase">
                  On Air & Updates
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => router.push("/eko")}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg p-2.5"
                >
                  <Sparkles className="text-eko mt-0.5 size-4 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-ink text-xs font-semibold">
                      AJÉ — New Episode Streaming
                    </p>
                    <p className="text-slate text-[11px]">
                      EKO TV Original · 4K HDR available now
                    </p>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/city")}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg p-2.5"
                >
                  <Radio className="text-city mt-0.5 size-4 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-ink text-xs font-semibold">
                      The City Live
                    </p>
                    <p className="text-slate text-[11px]">
                      2 channels currently broadcasting on air
                    </p>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className={cn(
                        "hidden items-center gap-1.5 rounded-full border py-1 pr-2 pl-1 text-xs font-semibold transition sm:inline-flex",
                        isLanding
                          ? "border-white/30 bg-black/35 text-white backdrop-blur-md hover:border-white/60"
                          : "border-hairline bg-canvas text-ink hover:border-eko/30",
                      )}
                      aria-label="Account menu"
                    />
                  }
                >
                  <span
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full text-[11px] font-bold",
                      isLanding ? "bg-eko text-white" : "bg-eko-soft text-eko",
                    )}
                  >
                    {initials}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-3.5",
                      isLanding ? "text-white/85" : "text-slate",
                    )}
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="border-hairline bg-linen w-56 rounded-xl border p-1.5 shadow-lg"
                >
                  <div className="px-2.5 py-2">
                    <p className="text-ink truncate text-xs font-semibold">
                      {user.name}
                    </p>
                    <p className="text-slate truncate text-[11px]">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => router.push("/account")}
                    className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <UserIcon className="text-slate mr-2 size-3.5" />
                    Account Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/library")}
                    className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <Play className="text-slate mr-2 size-3.5" />
                    My Library
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={signOut}
                    className="text-destructive cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <LogOut className="mr-2 size-3.5" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/sign-in"
                className="bg-eko hidden items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#843e25] sm:inline-flex"
              >
                Sign in
              </Link>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(
                "size-10 rounded-full lg:hidden",
                isLanding
                  ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] hover:bg-white/15"
                  : "text-ink hover:bg-canvas",
              )}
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

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-hairline bg-linen border-t px-4 pt-3 pb-5 shadow-xl lg:hidden">
            <div className="mx-auto max-w-[1560px] space-y-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                className="border-hairline bg-canvas text-slate flex h-11 w-full items-center gap-2.5 rounded-xl border px-3.5 text-left text-sm"
              >
                <Search className="text-slate size-4" />
                <span>Search shows, live channels, originals…</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/eko"
                  onClick={() => setMobileOpen(false)}
                  className="border-eko/20 bg-eko-soft/70 flex flex-col justify-between rounded-xl border p-3.5 transition active:scale-[0.99]"
                >
                  <span className="label-caps text-eko">Station 01</span>
                  <span className="font-display text-ink mt-1 text-lg font-semibold">
                    EKO TV →
                  </span>
                </Link>
                <Link
                  href="/city"
                  onClick={() => setMobileOpen(false)}
                  className="border-city/20 bg-city-soft/80 flex flex-col justify-between rounded-xl border p-3.5 transition active:scale-[0.99]"
                >
                  <span className="label-caps text-city">Station 02</span>
                  <span className="font-display text-ink mt-1 text-lg font-semibold">
                    City TV →
                  </span>
                </Link>
              </div>

              <nav
                aria-label="Mobile navigation"
                className="divide-hairline/70 border-hairline bg-canvas/50 divide-y rounded-xl border"
              >
                {primaryLinks.map((link) => {
                  const isHash = link.href.includes("#");
                  const active = !isHash
                    ? link.matchExact
                      ? pathname === link.href
                      : pathname.startsWith(link.href)
                    : false;
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex min-h-[46px] items-center justify-between px-4 text-sm transition",
                        active ? "text-eko font-semibold" : "text-ink",
                      )}
                    >
                      <span>{link.label}</span>
                      <ChevronRight className="text-slate/60 size-4" />
                    </Link>
                  );
                })}
              </nav>

              {user ? (
                <div className="border-hairline bg-canvas flex items-center justify-between gap-3 rounded-xl border p-3">
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <span className="bg-eko inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-ink truncate text-sm font-semibold">
                        {user.name}
                      </p>
                      <p className="text-slate truncate text-xs">
                        View account
                      </p>
                    </div>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={signOut}
                    className="border-hairline bg-linen shrink-0 text-xs"
                  >
                    Sign out
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/sign-in"
                    onClick={() => setMobileOpen(false)}
                    className="bg-eko flex h-11 items-center justify-center rounded-xl text-sm font-semibold text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/sign-up"
                    onClick={() => setMobileOpen(false)}
                    className="border-hairline bg-canvas text-ink flex h-11 items-center justify-center rounded-xl border text-sm font-semibold"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="border-hairline bg-linen p-0 sm:max-w-lg">
          <DialogHeader className="border-hairline border-b px-4 pt-4 pb-3">
            <DialogTitle className="font-display text-ink text-xl">
              Search Tasiri House
            </DialogTitle>
            <DialogDescription className="text-slate text-xs">
              Find originals, series, documentaries, and live channels across
              Tasiri House — EKO TV & City TV.
            </DialogDescription>
            <div className="relative mt-2">
              <Search className="text-slate pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try AJÉ, Lagos Life, 4K, News…"
                className="border-hairline bg-canvas h-11 pl-9 text-sm"
                autoFocus
              />
            </div>
          </DialogHeader>

          <div className="max-h-[55vh] space-y-1 overflow-y-auto p-3">
            {searchResults.length === 0 ? (
              <p className="text-slate py-8 text-center text-sm">
                No titles matched “{query}”.
              </p>
            ) : (
              searchResults.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setSearchOpen(false)}
                  className="hover:bg-canvas flex items-center gap-3 rounded-lg p-2 transition"
                >
                  <div className="bg-hero relative h-12 w-20 shrink-0 overflow-hidden rounded-md">
                    <MediaImage
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-ink truncate text-sm font-semibold">
                      {item.title}
                    </p>
                    <p className="text-slate truncate text-xs">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="label-caps border-hairline bg-canvas text-ink shrink-0 rounded-full border px-2 py-0.5 text-[10px]">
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
