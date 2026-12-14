import { describe, expect, it } from "vitest";
import { createGuestId, isGuestId } from "@/lib/guest";

describe("guest id", () => {
  it("accepts uuid v4 values", () => {
    expect(isGuestId("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isGuestId(createGuestId())).toBe(true);
  });

  it("rejects empty or forged values", () => {
    expect(isGuestId(undefined)).toBe(false);
    expect(isGuestId("")).toBe(false);
    expect(isGuestId("not-a-uuid")).toBe(false);
    expect(isGuestId("550e8400-e29b-11d4-a716-446655440000")).toBe(false); // not v4
  });
});
