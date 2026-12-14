import { NextResponse } from "next/server";
import { getCmsSession } from "@/server/auth/cms-session";
import {
  canAnywhere,
  loadPrincipal,
  principalHasAnyStaffRole,
} from "@/server/auth/rbac";
import { discardUnusedBunnyImage } from "@/server/bunny/cleanup";
import { BunnyStorageError } from "@/server/bunny/storage";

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
      url?: string;
    } | null;
    const url = String(body?.url ?? "")
      .trim()
      .slice(0, 500);
    if (!url) {
      return NextResponse.json(
        { error: "Missing image url." },
        { status: 400 },
      );
    }

    const result = await discardUnusedBunnyImage(url);
    if (!result.deleted) {
      return NextResponse.json(
        { error: "That image is still used in the catalogue." },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof BunnyStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
