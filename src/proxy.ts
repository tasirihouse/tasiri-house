import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  createGuestId,
  GUEST_COOKIE,
  GUEST_ID_HEADER,
  guestCookieOptions,
  isGuestId,
} from "@/lib/guest";

/**
 * Mint a durable guest id on first visit so anonymous viewers can be tracked
 * like users (continue watching, views, etc.) before they sign in.
 */
export function proxy(request: NextRequest) {
  const existing = request.cookies.get(GUEST_COOKIE)?.value;
  const guestId = isGuestId(existing) ? existing : createGuestId();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(GUEST_ID_HEADER, guestId);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  if (!isGuestId(existing)) {
    response.cookies.set(GUEST_COOKIE, guestId, guestCookieOptions());
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * All app routes except Next internals and static public assets.
     * Guest tracking is for viewers; CMS/auth still get an id harmlessly.
     */
    "/((?!_next/static|_next/image|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
