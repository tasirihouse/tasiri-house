import "server-only";

import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { env } from "@/lib/env";

export class BunnyStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BunnyStorageError";
  }
}

function requireStorageConfig() {
  const zone = env.BUNNY_STORAGE_ZONE;
  const password = env.BUNNY_STORAGE_PASSWORD;
  const endpoint = env.BUNNY_STORAGE_ENDPOINT;
  const cdnUrl = env.BUNNY_CDN_URL;
  if (!zone || !password || !endpoint || !cdnUrl) {
    throw new BunnyStorageError(
      "Bunny Storage is not configured. Set BUNNY_STORAGE_ZONE, BUNNY_STORAGE_PASSWORD, BUNNY_STORAGE_ENDPOINT, and BUNNY_CDN_URL.",
    );
  }
  return {
    zone,
    password,
    endpoint: endpoint.replace(/\/$/, ""),
    cdnUrl: cdnUrl.replace(/\/$/, ""),
  };
}

const IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const MAX_EDGE_PX = 1600;

export function isAllowedImageType(type: string) {
  return IMAGE_TYPES.has(type.toLowerCase());
}

async function preparePosterBytes(bytes: ArrayBuffer, contentType: string) {
  // Animated GIFs keep their original bytes; everything else becomes WebP.
  if (contentType === "image/gif") {
    return {
      body: Buffer.from(bytes),
      contentType: "image/gif",
      ext: "gif",
    };
  }

  try {
    const body = await sharp(Buffer.from(bytes))
      .rotate()
      .resize({
        width: MAX_EDGE_PX,
        height: MAX_EDGE_PX,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
    return { body, contentType: "image/webp", ext: "webp" };
  } catch {
    const ext = IMAGE_TYPES.get(contentType);
    if (!ext) {
      throw new BunnyStorageError("Use a JPG, PNG, WEBP, or GIF image.");
    }
    return {
      body: Buffer.from(bytes),
      contentType,
      ext,
    };
  }
}

export async function uploadBunnyImage(input: {
  bytes: ArrayBuffer;
  contentType: string;
  folder?: string;
  fileName?: string;
}) {
  const { password, endpoint, cdnUrl } = requireStorageConfig();
  const contentType = input.contentType.toLowerCase();
  if (!IMAGE_TYPES.has(contentType)) {
    throw new BunnyStorageError("Use a JPG, PNG, WEBP, or GIF image.");
  }

  const prepared = await preparePosterBytes(input.bytes, contentType);

  const safeFolder = (input.folder ?? "posters")
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/^\/+|\/+$/g, "")
    .slice(0, 80);
  const baseName = (input.fileName ?? "poster")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  const objectPath = `${safeFolder}/${baseName || "poster"}-${randomUUID().slice(0, 8)}.${prepared.ext}`;
  const uploadUrl = `${endpoint}/${objectPath}`;

  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      AccessKey: password,
      "Content-Type": prepared.contentType,
    },
    body: prepared.body,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new BunnyStorageError(
      `Could not upload image (${response.status}). ${detail.slice(0, 180)}`,
    );
  }

  return {
    path: objectPath,
    url: `${cdnUrl}/${objectPath}`,
  };
}

/** Storage object path for a CDN url, or null if the url is not in this zone. */
export function bunnyStoragePathFromUrl(url: string, cdnUrl: string) {
  if (url.includes("..") || /%2e/i.test(url) || url.includes("\\")) {
    return null;
  }
  let parsed: URL;
  let cdn: URL;
  try {
    parsed = new URL(url);
    cdn = new URL(cdnUrl);
  } catch {
    return null;
  }
  if (parsed.origin !== cdn.origin) return null;

  const prefix = cdn.pathname.replace(/\/+$/, "");
  const path = parsed.pathname;
  if (prefix && path !== prefix && !path.startsWith(`${prefix}/`)) {
    return null;
  }

  let objectPath: string;
  try {
    objectPath = decodeURIComponent(
      (prefix ? path.slice(prefix.length) : path).replace(/^\/+/, ""),
    );
  } catch {
    return null;
  }
  if (
    !objectPath ||
    objectPath.includes("..") ||
    objectPath.includes("\\") ||
    objectPath.includes("\0")
  ) {
    return null;
  }
  return objectPath;
}

/** Delete a Storage object when the url belongs to this zone. */
export async function deleteBunnyImage(url: string) {
  const { password, endpoint, cdnUrl } = requireStorageConfig();
  const objectPath = bunnyStoragePathFromUrl(url, cdnUrl);
  if (!objectPath) return;

  const encodedPath = objectPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const response = await fetch(`${endpoint}/${encodedPath}`, {
    method: "DELETE",
    headers: { AccessKey: password },
  });

  if (response.ok || response.status === 404) return;

  const detail = await response.text().catch(() => "");
  throw new BunnyStorageError(
    `Could not delete image (${response.status}). ${detail.slice(0, 180)}`,
  );
}
