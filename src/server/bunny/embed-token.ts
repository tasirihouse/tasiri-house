import { createHash } from "node:crypto";

/**
 * Bunny embed-view token.
 * Hex SHA-256 of the token key, video id, and unix expiry, joined with nothing between them.
 * @see https://bunny.net/docs/stream/token-authentication
 */
export function bunnyEmbedToken(key: string, videoId: string, expires: number) {
  return createHash("sha256")
    .update(`${key}${videoId}${expires}`)
    .digest("hex");
}
