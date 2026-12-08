import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { GUEST_COOKIE, GUEST_ID_HEADER, isGuestId } from "@/lib/guest";
import { getSession } from "@/server/auth/session";

/** Stable anonymous id for this browser (set by `proxy.ts`). */
export const getGuestId = cache(async (): Promise<string | null> => {
  const headerStore = await headers();
  const fromHeader = headerStore.get(GUEST_ID_HEADER);
  if (isGuestId(fromHeader)) return fromHeader;

  const jar = await cookies();
  const fromCookie = jar.get(GUEST_COOKIE)?.value;
  if (isGuestId(fromCookie)) return fromCookie;

  return null;
});

export type ViewerIdentity =
  | {
      kind: "user";
      /** Prefer the signed-in user id for tracking. */
      id: string;
      userId: string;
      guestId: string | null;
    }
  | {
      kind: "guest";
      /** Guest id doubles as the tracking user id. */
      id: string;
      userId: null;
      guestId: string;
    };

/**
 * Viewer identity for product tracking: signed-in user when present,
 * otherwise the persistent guest id.
 */
export const getViewer = cache(async (): Promise<ViewerIdentity | null> => {
  const [session, guestId] = await Promise.all([getSession(), getGuestId()]);

  if (session?.user) {
    return {
      kind: "user",
      id: session.user.id,
      userId: session.user.id,
      guestId,
    };
  }

  if (!guestId) return null;

  return {
    kind: "guest",
    id: guestId,
    userId: null,
    guestId,
  };
});
