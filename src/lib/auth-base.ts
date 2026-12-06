import { env } from "@/lib/env";

/** Hosts that may serve this app. The apex domain redirects to www. */
export const authBaseURL = {
  allowedHosts: [
    "www.tasirihouse.com",
    "tasirihouse.com",
    "localhost:*",
    "127.0.0.1:*",
  ],
  fallback: env.BETTER_AUTH_URL,
};
