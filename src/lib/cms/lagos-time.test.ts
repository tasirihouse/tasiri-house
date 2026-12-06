import { describe, expect, it } from "vitest";
import { formatLagosInput, parseLagosDateTime } from "@/lib/cms/lagos-time";

describe("Lagos time", () => {
  it("formats UTC as WAT for a datetime input", () => {
    expect(formatLagosInput(new Date("2026-06-01T12:00:00.000Z"))).toBe(
      "2026-06-01T13:00",
    );
  });

  it("parses a Lagos wall time back to UTC", () => {
    expect(parseLagosDateTime("2026-06-01T13:00")?.toISOString()).toBe(
      "2026-06-01T12:00:00.000Z",
    );
    expect(parseLagosDateTime("")).toBeNull();
  });
});
