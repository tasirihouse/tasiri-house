/** Persistent anonymous viewer id — like a user id before sign-in. */
export const GUEST_COOKIE = "th_gid";

/** Set by `proxy.ts` so the same request can read a freshly minted id. */
export const GUEST_ID_HEADER = "x-tasiri-guest-id";

/** ~400 days — browsers often cap persistent cookies around this. */
export const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

const GUEST_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isGuestId(value: string | null | undefined): value is string {
  return typeof value === "string" && GUEST_ID_RE.test(value);
}

export function createGuestId(): string {
  return crypto.randomUUID();
}

export function guestCookieOptions(
  secure = process.env.NODE_ENV === "production",
) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: GUEST_COOKIE_MAX_AGE,
  };
}
