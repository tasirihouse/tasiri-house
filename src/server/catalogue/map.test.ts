import { describe, expect, it } from "vitest";
import { relatedTitles, toWatchTitle } from "@/server/catalogue/map";
import type { WatchTitle } from "@/lib/player-content";

function stored(overrides?: Partial<Parameters<typeof toWatchTitle>[0]>) {
  return {
    slug: "aje",
    kind: "SERIES" as const,
    orientation: "PORTRAIT" as const,
    category: "DRAMA" as const,
    name: "AJÉ",
    tagline: "Power.",
    synopsis: "A kingdom.",
    badge: "ORIGINAL",
    ageLabel: "All Ages",
    year: 2026,
    poster: "/poster.jpg",
    freeThrough: 2,
    viewsLabel: "12.4M",
    likesLabel: "12.4k",
    savesLabel: "48.2k",
    brand: { slug: "eko" },
    tags: [{ tag: "Royalty" }],
    episodes: [
      {
        id: "ep1",
        number: 1,
        seasonNumber: 1,
        name: "Open",
        plot: "The ledger goes missing.",
        durationLabel: "02:19",
        poster: "/poster.jpg",
        src: "/a.mp4",
        bunnyVideoId: null,
      },
      {
        id: "ep3",
        number: 3,
        seasonNumber: 1,
        name: "Locked",
        plot: "A decree.",
        durationLabel: "03:12",
        poster: "/poster.jpg",
        src: "/b.mp4",
        bunnyVideoId: "guid",
      },
    ],
    ...overrides,
  };
}

describe("toWatchTitle()", () => {
  it("locks episodes past the free count and keeps the watch-page shape", () => {
    const title = toWatchTitle(stored());
    expect(title?.kind).toBe("series");
    expect(title?.orientation).toBe("portrait");
    expect(title?.episodeCount).toBe(2);
    expect(title?.episodes[0]?.locked).toBe(false);
    expect(title?.episodes[1]?.locked).toBe(true);
    expect(title?.episodes[1]?.bunnyVideoId).toBe("guid");
    expect(title?.episodes[0]?.embedUrl).toBeUndefined();
  });
});

describe("relatedTitles()", () => {
  const current = toWatchTitle(stored())!;
  const sister = toWatchTitle(
    stored({
      slug: "lagos-life",
      name: "Lagos Life",
      brand: { slug: "city" },
      category: "THRILLER",
      tags: [{ tag: "Royalty" }],
    }),
  )!;
  const same = toWatchTitle(
    stored({
      slug: "bigger-dreams",
      name: "Bigger Dreams",
      category: "DRAMA",
      tags: [{ tag: "Royalty" }, { tag: "Lagos" }],
    }),
  )!;

  it("prefers the same station, then the sister station", () => {
    const related = relatedTitles(
      [current, sister, same].filter(Boolean) as WatchTitle[],
      "eko",
      current,
    );
    expect(related.map((item) => item.slug)).toEqual([
      "bigger-dreams",
      "lagos-life",
    ]);
  });
});
