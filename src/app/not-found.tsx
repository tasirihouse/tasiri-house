import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found — Tasiri House",
};

export default function NotFound() {
  return (
    <main className="bg-canvas relative flex min-h-dvh flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_12%,_rgba(154,74,46,0.18),_transparent_42%),radial-gradient(ellipse_at_88%_78%,_rgba(59,91,120,0.16),_transparent_48%),linear-gradient(180deg,_rgba(252,251,249,0.2),_transparent_40%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,_rgba(154,74,46,0.08),_transparent_70%)] blur-2xl"
      />
      <div
        aria-hidden
        className="border-hairline/80 pointer-events-none absolute inset-x-6 top-[42%] h-px sm:inset-x-16"
      />

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16 sm:px-10">
        <p className="animate-rise label-caps text-eko">404</p>
        <p className="animate-rise font-display text-ink mt-4 text-4xl tracking-tight sm:text-5xl">
          Tasiri House
        </p>
        <h1 className="animate-rise-delay-1 font-display text-ink mt-4 text-3xl tracking-tight sm:text-5xl">
          This reel never made the cut.
        </h1>
        <p className="animate-rise-delay-2 text-slate mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
          The page you asked for is not here. It may have moved, expired, or
          never been published. Pick a station and keep watching.
        </p>

        <div className="animate-rise-delay-2 mt-10 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-ink text-linen hover:bg-ink/90 inline-flex h-11 items-center rounded-full px-5 text-sm font-medium transition"
          >
            Back home
          </Link>
          <Link
            href="/eko"
            className="border-hairline bg-linen text-ink hover:border-ink/30 inline-flex h-11 items-center rounded-full border px-5 text-sm font-medium transition"
          >
            EKO TV
          </Link>
          <Link
            href="/city"
            className="border-hairline bg-linen text-ink hover:border-ink/30 inline-flex h-11 items-center rounded-full border px-5 text-sm font-medium transition"
          >
            City TV
          </Link>
        </div>

        <p className="animate-rise-delay-2 text-slate mt-12 text-sm">
          Looking for the desk?{" "}
          <Link href="/cms" className="text-ink underline underline-offset-4">
            Open CMS
          </Link>
        </p>
      </div>
    </main>
  );
}
