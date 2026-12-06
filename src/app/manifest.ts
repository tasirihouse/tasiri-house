import type { MetadataRoute } from "next";

/**
 * Installable app manifest only. There is no service worker, so the
 * installed app still needs a network connection.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tasiri House",
    short_name: "Tasiri",
    description:
      "Tasiri House — Nigerian stories, documentaries and live channels across EKO TV and The City TV.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f7f6f3",
    theme_color: "#9a4a2e",
    lang: "en",
    categories: ["entertainment"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
