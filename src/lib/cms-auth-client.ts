"use client";

import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

export const cmsAuthClient = createAuthClient({
  basePath: "/api/cms-auth",
  plugins: [
    twoFactorClient({
      onTwoFactorRedirect() {
        // Full navigation required so the 2FA cookie challenge is picked up.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Better Auth plugin callback has no Next router
        window.location.assign("/cms/two-factor");
      },
    }),
  ],
});
