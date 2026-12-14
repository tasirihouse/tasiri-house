import { NextResponse } from "next/server";
import { getCmsSession } from "@/server/auth/cms-session";
import {
  canAnywhere,
  loadPrincipal,
  principalHasAnyStaffRole,
} from "@/server/auth/rbac";
import { fetchBunnyThumbnail } from "@/server/bunny/thumbnail";
import { isBunnyVideoId } from "@/server/bunny/stream";

export const instant = false;

export async function GET(request: Request) {
  const session = await getCmsSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const principal = await loadPrincipal(session.user.id);
  if (!principalHasAnyStaffRole(principal) || !session.user.twoFactorEnabled) {
    return NextResponse.json(
      { error: "Complete CMS two-factor before viewing media." },
      { status: 403 },
    );
  }
  if (
    !canAnywhere(principal, "media.upload") &&
    !canAnywhere(principal, "content.read")
  ) {
    return NextResponse.json(
      { error: "You cannot view this thumbnail." },
      { status: 403 },
    );
  }

  const videoId =
    new URL(request.url).searchParams.get("videoId")?.trim() ?? "";
  if (!isBunnyVideoId(videoId)) {
    return NextResponse.json({ error: "Missing video id." }, { status: 400 });
  }

  const thumbnail = await fetchBunnyThumbnail(videoId);
  if (!thumbnail) {
    return NextResponse.json(
      { error: "Bunny thumbnail is not configured." },
      { status: 503 },
    );
  }
  if (!thumbnail.ok) {
    return NextResponse.json(
      { error: "Thumbnail is not ready yet." },
      { status: thumbnail.status === 404 ? 404 : 502 },
    );
  }

  return new NextResponse(thumbnail.bytes, {
    headers: {
      "Content-Type": thumbnail.contentType,
      "Cache-Control": "private, max-age=30",
    },
  });
}
