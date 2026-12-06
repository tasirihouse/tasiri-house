import { describe, expect, it } from "vitest";
import { comparePeriods, parseRange, rangeWindow } from "@/lib/cms/metrics";

describe("dashboard metrics", () => {
  it("falls back to 30 days", () => {
    expect(parseRange(undefined)).toBe("30d");
    expect(parseRange("year")).toBe("30d");
    expect(parseRange("7d")).toBe("7d");
  });

  it("splits a range from the range before it", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");
    const window = rangeWindow("7d", now);
    expect(window.end).toBe(now);
    expect(window.start.toISOString()).toBe("2026-06-08T12:00:00.000Z");
    expect(window.previousStart.toISOString()).toBe("2026-06-01T12:00:00.000Z");
  });

  it("compares a period with the one before it", () => {
    expect(comparePeriods(10, 10)).toBe("Level with the prior range");
    expect(comparePeriods(0, 0)).toBe("Level with the prior range");
    expect(comparePeriods(4, 0)).toBe("None in the prior range");
    expect(comparePeriods(15, 10)).toBe("+50% vs the prior range");
    expect(comparePeriods(5, 10)).toBe("-50% vs the prior range");
  });
});
