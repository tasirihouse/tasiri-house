import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/admin", destination: "/cms", permanent: false },
      { source: "/admin/users", destination: "/cms/staff", permanent: false },
      { source: "/admin/:path*", destination: "/cms", permanent: false },
    ];
  },
  images: {
    localPatterns: [
      { pathname: "/**", search: "" },
      { pathname: "/api/media/thumbnail" },
      { pathname: "/api/cms/media/thumbnail" },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.b-cdn.net",
        pathname: "/**",
      },
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Keep native / heavy server packages out of the RSC bundler graph.
  serverExternalPackages: [
    "@prisma/adapter-neon",
    "@prisma/adapter-pg",
    "pg",
    "qrcode",
    "sharp",
  ],
  experimental: {
    // Faster cold `next dev` / lower idle memory; pages compile on first visit.
    preloadEntriesOnStart: false,
    // Drop superseded Server Component HMR work when edits arrive quickly.
    serverComponentsHmrCancellation: true,
    // Barrel-file packages beyond Next's built-in list (lucide-react is already covered).
    optimizePackageImports: ["@base-ui/react", "@react-email/components"],
  },
  logging:
    process.env.NEXT_DEV_FETCH_LOGS === "1"
      ? {
          fetches: {
            fullUrl: true,
          },
        }
      : undefined,
  turbopack: {
    // Explicit project root keeps file watching scoped (important with workspaces).
    root: rootDir,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
