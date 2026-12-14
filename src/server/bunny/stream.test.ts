import { describe, expect, it } from "vitest";
import { isBunnyVideoId } from "@/server/bunny/stream";

describe("isBunnyVideoId", () => {
  it("accepts a Stream guid", () => {
    expect(isBunnyVideoId("aaae2f5a-d289-4ea5-b3e8-a10b18bef2ac")).toBe(true);
  });

  it("rejects empty or path-like values", () => {
    expect(isBunnyVideoId("")).toBe(false);
    expect(isBunnyVideoId("../videos")).toBe(false);
  });
});
