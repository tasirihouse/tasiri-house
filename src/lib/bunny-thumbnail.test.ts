import { describe, expect, it } from "vitest";
import {
  displayCmsImage,
  displayPublicImage,
  posterPreviewSource,
  streamThumbnailVideoId,
} from "@/lib/bunny-thumbnail";

describe("streamThumbnailVideoId", () => {
  it("reads the video id from a Stream thumbnail url", () => {
    expect(
      streamThumbnailVideoId(
        "https://vz-82f50ed7-ecc.b-cdn.net/057f52a5-958b-453b-adc3-9bbea10ee926/thumbnail.jpg",
      ),
    ).toBe("057f52a5-958b-453b-adc3-9bbea10ee926");
  });

  it("ignores storage posters", () => {
    expect(
      streamThumbnailVideoId(
        "https://tasiri-house.b-cdn.net/posters/aje-ab12cd34.webp",
      ),
    ).toBeNull();
  });
});

describe("display image rewrites", () => {
  const thumb =
    "https://vz-82f50ed7-ecc.b-cdn.net/057f52a5-958b-453b-adc3-9bbea10ee926/thumbnail.jpg";

  it("keeps an uploaded poster even when a video id is present", () => {
    expect(
      posterPreviewSource(
        "https://tasiri-house.b-cdn.net/posters/aje-ab12cd34.webp",
        "057f52a5-958b-453b-adc3-9bbea10ee926",
      ),
    ).toEqual({
      displaySrc: "https://tasiri-house.b-cdn.net/posters/aje-ab12cd34.webp",
      videoId: "",
    });
  });

  it("falls back to the Stream thumbnail when no poster was uploaded", () => {
    expect(
      posterPreviewSource(null, "057f52a5-958b-453b-adc3-9bbea10ee926"),
    ).toEqual({
      displaySrc:
        "/api/cms/media/thumbnail?videoId=057f52a5-958b-453b-adc3-9bbea10ee926",
      videoId: "057f52a5-958b-453b-adc3-9bbea10ee926",
    });
  });

  it("sends Stream thumbnails through the app proxy", () => {
    expect(displayCmsImage(thumb)).toBe(
      "/api/cms/media/thumbnail?videoId=057f52a5-958b-453b-adc3-9bbea10ee926",
    );
    expect(displayPublicImage(thumb)).toBe(
      "/api/media/thumbnail?videoId=057f52a5-958b-453b-adc3-9bbea10ee926",
    );
  });
});
