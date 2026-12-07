import { NextResponse } from "next/server";
import { getCmsSession } from "@/server/auth/cms-session";
import {
  canAnywhere,
  loadPrincipal,
  principalHasAnyStaffRole,
} from "@/server/auth/rbac";
import { BunnyStreamError, prepareBunnyUpload } from "@/server/bunny/stream";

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

    const body = (await request.json().catch(() => null)) as {
      title?: string;
      kind?: string;
    } | null;
    const title = String(body?.title ?? "")
      .trim()
      .slice(0, 200);
    const kind = body?.kind === "trailer" ? "trailer" : "main";
    const label = title
      ? `${kind === "trailer" ? "Trailer — " : ""}${title}`
      : kind === "trailer"
        ? "Trailer upload"
        : "CMS upload";

    const upload = await prepareBunnyUpload(label);
    return NextResponse.json(upload);
  } catch (error) {
    if (error instanceof BunnyStreamError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
