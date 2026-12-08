import { describe, expect, it } from "vitest";
import {
  formatRemaining,
  isContinueEligible,
  listContinueItems,
  upsertWatchProgress,
  type WatchProgressRecord,
} from "@/lib/continue-watching";

function record(overrides?: Partial<WatchProgressRecord>): WatchProgressRecord {
  return {
    titleId: "t1",
    slug: "lagos-nights",
    brand: "eko",
    kind: "series",
    title: "Lagos Nights",
    episodeId: "e1",
    episodeNumber: 2,
    episodeTitle: "The Deal",
    image: "/poster.jpg",
    positionSeconds: 120,
    durationSeconds: 600,
    updatedAt: 1,
    ...overrides,
  };
}

describe("continue watching helpers", () => {
  it("upserts by slug and keeps the newest first", () => {
    const first = record({ slug: "a", updatedAt: 1, positionSeconds: 30 });
    const second = record({ slug: "b", updatedAt: 2, positionSeconds: 40 });
    const updatedA = record({
      slug: "a",
      updatedAt: 3,
      positionSeconds: 90,
      episodeNumber: 3,
    });

    const items = upsertWatchProgress(
      upsertWatchProgress([first], second),
      updatedA,
    );

    expect(items.map((item) => item.slug)).toEqual(["a", "b"]);
    expect(items[0]?.episodeNumber).toBe(3);
  });

  it("ignores tiny peeks but keeps finished and short-form watches", () => {
    expect(
      isContinueEligible(record({ positionSeconds: 6, durationSeconds: 600 })),
    ).toBe(false);
    expect(
      isContinueEligible(
        record({ positionSeconds: 560, durationSeconds: 600 }),
      ),
    ).toBe(true);
    // 8s reel: 1s is enough once past ~12% of duration
    expect(
      isContinueEligible(record({ positionSeconds: 1.2, durationSeconds: 8 })),
    ).toBe(true);

    const kept = upsertWatchProgress(
      [],
      record({
        slug: "done",
        positionSeconds: 600,
        durationSeconds: 600,
      }),
    );
    expect(kept).toHaveLength(1);
    expect(kept[0]?.slug).toBe("done");
  });

  it("formats remaining time and maps rail items", () => {
    expect(
      formatRemaining(record({ positionSeconds: 120, durationSeconds: 600 })),
    ).toBe("8m left");
    const items = listContinueItems(
      [record(), record({ slug: "city-story", brand: "city" })],
      "eko",
    );
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe("lagos-nights");
    expect(items[0]?.seasonEpisode).toBe("E2");
    expect(items[0]?.progress).toBe(20);
  });
});
