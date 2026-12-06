import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Play, Radio, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function AuthShell({
  title,
  description,
  mode,
  children,
}: {
  title: string;
  description?: string;
  mode?: "sign-in" | "sign-up" | "cms";
  children: React.ReactNode;
}) {
  const isSignUp = mode === "sign-up";
  const isCms = mode === "cms";

  return (
    <div className="bg-canvas text-ink grid min-h-dvh flex-1 lg:grid-cols-12">
      {/* Left Cinematic Visual Panel (Desktop) */}
      <aside className="bg-hero relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:col-span-5 lg:flex xl:col-span-6 xl:p-14">
        <Image
          src={
            isSignUp
              ? "/media/landing/continue-2.jpg"
              : "/media/landing/hero-eyo-festival.jpg"
          }
          alt={
            isSignUp
              ? "Lagos skyline and nightlife for The City TV"
              : "Eyo festival ceremony for EKO TV"
          }
          fill
          priority
          className="object-cover object-center opacity-70"
          sizes="(max-width: 1024px) 0px, 50vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,18,20,0.72)_0%,rgba(18,18,20,0.35)_45%,rgba(18,18,20,0.95)_100%)]" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="group flex items-center gap-2">
            <span className="text-xl font-extrabold tracking-[-0.03em] text-white">
              Tasiri House
            </span>
            <span
              className="bg-eko inline-flex size-5 items-center justify-center rounded-full text-white shadow-xs transition-transform group-hover:scale-105"
              aria-hidden="true"
            >
              <Play className="ml-0.5 size-2.5 fill-current" />
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3.5 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md transition hover:bg-white/15"
          >
            <ArrowLeft className="size-3.5" />
            Back to hub
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-eko/90 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-white uppercase">
              <Sparkles className="size-3" />
              EKO TV
            </span>
            <span className="bg-city/90 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-white uppercase">
              <Radio className="size-3" />
              The City TV
            </span>
          </div>

          <h2 className="font-display text-4xl leading-[1.06] font-bold tracking-tight text-white xl:text-5xl">
            {isCms
              ? "Staff access for EKO TV and The City TV."
              : isSignUp
                ? "Join West Africa’s dual-station streaming home."
                : "One Tasiri House pass across EKO TV and The City TV."}
          </h2>

          <p className="text-sm leading-relaxed text-white/80 xl:text-base">
            Stream 4K originals, live broadcast desks, and curated West African
            documentaries — with a unified watchlist, progress sync, and account
            security across both stations.
          </p>

          <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-5 text-xs text-white/80">
            <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 backdrop-blur-md">
              <p className="font-semibold text-white">Unified Watchlist</p>
              <p className="mt-1 text-white/70">
                Save titles from both stations in one library.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 backdrop-blur-md">
              <p className="font-semibold text-white">24/7 Live Channels</p>
              <p className="mt-1 text-white/70">
                Instant access to 7 live broadcast feeds.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <div className="flex flex-col justify-between px-4 py-6 sm:px-8 sm:py-8 lg:col-span-7 xl:col-span-6">
        {/* Mobile Top Bar */}
        <header className="mx-auto flex w-full max-w-[440px] items-center justify-between lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-ink text-lg font-extrabold tracking-[-0.03em]">
              Tasiri House
            </span>
            <span
              className="bg-eko inline-flex size-5 items-center justify-center rounded-full text-white"
              aria-hidden="true"
            >
              <Play className="ml-0.5 size-2.5 fill-current" />
            </span>
          </Link>
          <Link
            href="/"
            className="border-hairline bg-linen text-ink hover:border-eko/40 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition"
          >
            <ArrowLeft className="size-3.5" />
            Home
          </Link>
        </header>

        <main className="mx-auto my-auto w-full max-w-[440px] py-6 sm:py-10">
          {mode && mode !== "cms" && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="border-hairline bg-linen mb-5 grid grid-cols-2 rounded-full border p-1 shadow-2xs"
            >
              <Link
                href="/sign-in"
                role="tab"
                aria-selected={mode === "sign-in"}
                className={cn(
                  "flex min-h-[38px] items-center justify-center rounded-full text-xs font-semibold transition",
                  mode === "sign-in"
                    ? "bg-ink text-white shadow-xs"
                    : "text-slate hover:text-ink",
                )}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                role="tab"
                aria-selected={mode === "sign-up"}
                className={cn(
                  "flex min-h-[38px] items-center justify-center rounded-full text-xs font-semibold transition",
                  mode === "sign-up"
                    ? "bg-ink text-white shadow-xs"
                    : "text-slate hover:text-ink",
                )}
              >
                Create account
              </Link>
            </div>
          )}

          <div className="border-hairline bg-linen rounded-2xl border p-6 shadow-sm sm:p-8">
            <div className="mb-6 space-y-1.5">
              <p className="label-caps text-eko">
                {isCms ? "Staff CMS" : "Tasiri House Account"}
              </p>
              <h1 className="font-display text-ink text-2xl font-bold tracking-tight sm:text-3xl">
                {title}
              </h1>
              {description ? (
                <p className="text-slate text-sm leading-relaxed">
                  {description}
                </p>
              ) : null}
            </div>

            {children}
          </div>

          <div className="text-slate mt-5 flex items-center justify-center gap-2 text-xs">
            <ShieldCheck className="text-eko size-3.5" />
            <span>Protected session across Tasiri House</span>
          </div>
        </main>

        <footer className="text-slate mx-auto flex w-full max-w-[440px] flex-wrap items-center justify-between gap-2 text-[11px]">
          <span>© 2026 Tasiri House</span>
          <div className="flex items-center gap-3">
            <Link href="/eko" className="hover:text-eko">
              EKO TV
            </Link>
            <Link href="/city" className="hover:text-city">
              City TV
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
