import { CategoryNav } from "@/components/landing/category-nav";
import { ContinueWatching } from "@/components/landing/continue-watching";
import { LandingHero } from "@/components/landing/hero";
import { LiveTv } from "@/components/landing/live-tv";
import { TrendingRail } from "@/components/landing/trending";
import { getHouseRails } from "@/server/catalogue/read";

export const instant = false;

export default async function HomePage() {
  const rails = await getHouseRails();

  return (
    <main className="home-fit-screen bg-canvas flex min-h-dvh flex-1 flex-col overflow-x-clip">
      <LandingHero slides={rails.hero} />
      <CategoryNav />

      <div className="mx-auto flex w-full max-w-[1560px] shrink-0 flex-col gap-[clamp(0.45rem,1.25dvh,1.15rem)] px-[clamp(1rem,3vw,2.5rem)] py-[clamp(0.45rem,1.4dvh,1.25rem)]">
        <ContinueWatching />
        <TrendingRail items={rails.trending} />
        <LiveTv items={rails.live} />
      </div>
    </main>
  );
}
