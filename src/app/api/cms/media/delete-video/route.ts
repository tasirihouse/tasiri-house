import { NextResponse } from "next/server";
import { getCmsSession } from "@/server/auth/cms-session";
import {
  canAnywhere,
  loadPrincipal,
  principalHasAnyStaffRole,
} from "@/server/auth/rbac";
import { discardUnusedBunnyVideo } from "@/server/bunny/cleanup";
import { BunnyStreamError, isBunnyVideoId } from "@/server/bunny/stream";

export const instant = false;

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
        { error: "Complete CMS two-factor before deleting media." },
        { status: 403 },
      );
    }
    if (!canAnywhere(principal, "media.upload")) {
      return NextResponse.json(
        { error: "You cannot delete media." },
        { status: 403 },
      );
    }

    const body = (await request.json().catch(() => null)) as {
      videoId?: string;
    } | null;
    const videoId = String(body?.videoId ?? "")
      .trim()
      .slice(0, 80);
    if (!isBunnyVideoId(videoId)) {
      return NextResponse.json(
        { error: "That video id is not valid." },
        { status: 400 },
      );
    }

    const result = await discardUnusedBunnyVideo(videoId);
    if (!result.deleted) {
      return NextResponse.json(
        { error: "That video is still used in the catalogue." },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof BunnyStreamError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
