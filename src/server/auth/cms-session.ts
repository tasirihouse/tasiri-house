import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cmsAuth } from "@/lib/cms-auth";
import {
  loadPrincipal,
  principalHasAnyStaffRole,
  type Principal,
} from "@/server/auth/rbac";

export const getCmsSession = cache(async () => {
  // Session validation compares expiry against wall-clock time — request-only.
  await connection();
  return cmsAuth.api.getSession({ headers: await headers() });
});

export async function requireCmsSession() {
  const session = await getCmsSession();
  if (!session) {
    redirect("/cms/sign-in");
  }
  return session;
}

export async function requireCmsPrincipal(): Promise<{
  session: NonNullable<Awaited<ReturnType<typeof getCmsSession>>>;
  principal: Principal;
}> {
  const session = await requireCmsSession();
  const principal = await loadPrincipal(session.user.id);
  return { session, principal };
}

/**
 * Staff must enrol 2FA before using the CMS.
 * The enrol page uses requireCmsPrincipal() so the first account can finish setup.
 */
export const requireCmsTwoFactor = cache(async function requireCmsTwoFactor() {
  const { session, principal } = await requireCmsPrincipal();

  if (principalHasAnyStaffRole(principal) && !session.user.twoFactorEnabled) {
    redirect("/cms/two-factor/enroll");
  }

  if (!principalHasAnyStaffRole(principal)) {
    redirect("/cms/not-allowed");
  }

  return { session, principal };
});
