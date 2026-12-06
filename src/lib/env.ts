import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const skipValidation =
  process.env.SKIP_ENV_VALIDATION === "1" ||
  process.env.SKIP_ENV_VALIDATION === "true";

export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    DIRECT_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    /** Better Auth Infrastructure API key. Enables the dash() plugin. */
    BETTER_AUTH_API_KEY: z.string().min(1).optional(),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().min(1),
    /**
     * console — always print links to the server terminal (local default)
     * resend — always send via Resend (requires RESEND_API_KEY)
     * auto — Resend when RESEND_API_KEY is set, otherwise console
     */
    EMAIL_DELIVERY: z.enum(["console", "resend", "auto"]).default("auto"),
    SEED_SUPER_ADMIN_EMAIL: z.email().optional(),
    /** Bunny Stream library. Playback signing needs the library id and token key. */
    BUNNY_LIBRARY_ID: z.string().min(1).optional(),
    BUNNY_API_KEY: z.string().min(1).optional(),
    BUNNY_TOKEN_KEY: z.string().min(1).optional(),
    BUNNY_CDN_HOSTNAME: z.string().min(1).optional(),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.url(),
  },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    BETTER_AUTH_API_KEY: process.env.BETTER_AUTH_API_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_DELIVERY: process.env.EMAIL_DELIVERY,
    SEED_SUPER_ADMIN_EMAIL: process.env.SEED_SUPER_ADMIN_EMAIL,
    BUNNY_LIBRARY_ID: process.env.BUNNY_LIBRARY_ID,
    BUNNY_API_KEY: process.env.BUNNY_API_KEY,
    BUNNY_TOKEN_KEY: process.env.BUNNY_TOKEN_KEY,
    BUNNY_CDN_HOSTNAME: process.env.BUNNY_CDN_HOSTNAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },

  emptyStringAsUndefined: true,
  skipValidation,
});
