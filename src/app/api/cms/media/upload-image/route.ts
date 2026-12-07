import { NextResponse } from "next/server";
import { getCmsSession } from "@/server/auth/cms-session";
import {
  canAnywhere,
  loadPrincipal,
  principalHasAnyStaffRole,
} from "@/server/auth/rbac";
import {
  BunnyStorageError,
  isAllowedImageType,
  uploadBunnyImage,
} from "@/server/bunny/storage";

export const instant = false;

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const session = await getCmsSession();
    if (!session) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const principal = await loadPrincipal(session.user.id);
    if (
      !principalHasAnyStaffRole(principal) ||
      !session.user.twoFactorEnabled
    ) {
      return NextResponse.json(
        { error: "Complete CMS two-factor before uploading." },
        { status: 403 },
      );
    }
    if (!canAnywhere(principal, "media.upload")) {
      return NextResponse.json(
        { error: "You cannot upload media." },
        { status: 403 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Choose an image file." },
        { status: 400 },
      );
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be under 8 MB." },
        { status: 400 },
      );
    }
    if (!isAllowedImageType(file.type)) {
      return NextResponse.json(
        { error: "Use a JPG, PNG, WEBP, or GIF image." },
        { status: 400 },
      );
    }

    const folder = String(formData.get("folder") ?? "posters")
      .trim()
      .slice(0, 80);
    const uploaded = await uploadBunnyImage({
      bytes: await file.arrayBuffer(),
      contentType: file.type,
      folder: folder || "posters",
      fileName: file.name,
    });

    return NextResponse.json({
      url: uploaded.url,
      path: uploaded.path,
      fileName: file.name,
    });
  } catch (error) {
    if (error instanceof BunnyStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
