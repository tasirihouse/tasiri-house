"use client";

import { dashClient } from "@better-auth/infra/client";
import { createAuthClient } from "better-auth/react";
import {
  inferAdditionalFields,
  twoFactorClient,
} from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields<typeof auth>(),
    dashClient(),
    twoFactorClient({
      onTwoFactorRedirect() {
        // Full navigation required so the 2FA cookie challenge is picked up.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Better Auth plugin callback has no Next router
        window.location.assign("/two-factor");
      },
    }),
  ],
});
