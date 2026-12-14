import { describe, expect, it } from "vitest";
import { bunnyStoragePathFromUrl } from "@/server/bunny/storage";

const CDN = "https://tasiri-house.b-cdn.net";

describe("bunnyStoragePathFromUrl", () => {
  it("reads a poster path from this zone's CDN url", () => {
    expect(
      bunnyStoragePathFromUrl(
        "https://tasiri-house.b-cdn.net/posters/aje-ab12cd34.webp",
        CDN,
      ),
    ).toBe("posters/aje-ab12cd34.webp");
  });

  it("ignores Stream thumbnails and local files", () => {
    expect(
      bunnyStoragePathFromUrl(
        "https://vz-82f50ed7-ecc.b-cdn.net/aaae2f5a-d289-4ea5-b3e8-a10b18bef2ac/thumbnail.jpg",
        CDN,
      ),
    ).toBeNull();
    expect(
      bunnyStoragePathFromUrl("/media/landing/hero-aje.jpg", CDN),
    ).toBeNull();
  });

  it("rejects path traversal", () => {
    expect(
      bunnyStoragePathFromUrl(
        "https://tasiri-house.b-cdn.net/posters/%2e%2e/secret.webp",
        CDN,
      ),
    ).toBeNull();
  });
});
