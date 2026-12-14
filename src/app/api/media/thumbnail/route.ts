import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchBunnyThumbnail } from "@/server/bunny/thumbnail";
import { isBunnyVideoId } from "@/server/bunny/stream";

export const instant = false;

function publishedWhere(now: Date) {
  return {
    OR: [
      { status: "PUBLISHED" as const },
      { status: "SCHEDULED" as const, publishedAt: { lte: now } },
    ],
  };
}

export async function GET(request: Request) {
  const videoId =
    new URL(request.url).searchParams.get("videoId")?.trim() ?? "";
  if (!isBunnyVideoId(videoId)) {
    return NextResponse.json({ error: "Missing video id." }, { status: 400 });
  }

  const now = new Date();
  const used = await prisma.episode.findFirst({
    where: {
      bunnyVideoId: videoId,
      title: publishedWhere(now),
    },
    select: { id: true },
  });
  if (!used) {
    return NextResponse.json(
      { error: "Thumbnail not found." },
      { status: 404 },
    );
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
      "Cache-Control": "public, max-age=300",
    },
  });
}
