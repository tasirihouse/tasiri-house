import { describe, expect, it } from "vitest";
import { bunnyEmbedToken } from "@/server/bunny/embed-token";

describe("bunnyEmbedToken", () => {
  it("hashes key, video id, and expiry with no separator", () => {
    expect(
      bunnyEmbedToken(
        "4742a81b-bf15-42fe-8b1c-8fcb9024c550",
        "32d140e2-e4f4-4eec-9d53-20371e9be607",
        1623440202,
      ),
    ).toBe("a8617f6df2e9b55b65ac7112138c70417766d80614bfe146d0d9bb2bd21fef87");
  });
});
