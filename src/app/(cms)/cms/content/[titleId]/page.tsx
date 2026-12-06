import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  addEpisodeAction,
  deleteEpisodeAction,
  saveEpisodeAction,
} from "@/app/(cms)/cms/content/actions";
import { CmsPageHeader, CmsStatus } from "@/components/cms/cms-page-header";
import { TitleForm } from "@/components/cms/content/title-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import { can } from "@/server/auth/rbac";
import { getCmsRequestContext } from "@/server/cms/context";

export const instant = false;

type Params = Promise<{ titleId: string }>;
type SearchParams = Promise<{ error?: string | string[] }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { titleId } = await params;
  const title = await prisma.title.findUnique({
    where: { id: titleId },
    select: { name: true },
  });
  return { title: title?.name ?? "Title" };
}

export default async function EditTitlePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ titleId }, query, ctx] = await Promise.all([
    params,
    searchParams,
    getCmsRequestContext(),
  ]);
  const title = await prisma.title.findUnique({
    where: { id: titleId },
    include: {
      brand: { select: { id: true, name: true } },
      tags: { orderBy: { tag: "asc" } },
      episodes: { orderBy: { number: "asc" } },
    },
  });
  if (!title) notFound();
  if (ctx.brandId && title.brandId !== ctx.brandId) notFound();

  const mayRead = can(ctx.principal, "content.read", title.brandId);
  const mayUpdate = can(ctx.principal, "content.update", title.brandId);
  const mayPublish = can(ctx.principal, "content.publish", title.brandId);
  const mayArchive = can(ctx.principal, "content.archive", title.brandId);
  if (!mayRead && !mayUpdate && !mayPublish && !mayArchive) redirect("/cms");

  const error = Array.isArray(query.error) ? query.error[0] : query.error;

  return (
    <div>
      <CmsPageHeader
        eyebrow={title.brand.name}
        title={title.name}
        description="Episodes stay in one numbered list. The first N are free. Playback files stay as links until upload is ready."
      >
        <div className="flex items-center gap-3">
          <CmsStatus status={title.status} />
          <Link
            href="/cms/content"
            className="text-slate text-sm hover:underline"
          >
            Back to content
          </Link>
        </div>
      </CmsPageHeader>

      <section className="border-hairline bg-linen rounded-2xl border p-4 sm:p-6">
        <TitleForm
          mode="edit"
          brands={[{ id: title.brand.id, name: title.brand.name }]}
          permissions={{
            update: mayUpdate,
            publish: mayPublish,
            archive: mayArchive,
          }}
          title={{
            id: title.id,
            brandId: title.brandId,
            name: title.name,
            slug: title.slug,
            kind: title.kind,
            orientation: title.orientation,
            category: title.category,
            tagline: title.tagline,
            synopsis: title.synopsis,
            badge: title.badge ?? "",
            ageLabel: title.ageLabel ?? "",
            year: title.year,
            poster: title.poster,
            freeThrough: title.freeThrough,
            viewsLabel: title.viewsLabel,
            likesLabel: title.likesLabel,
            savesLabel: title.savesLabel,
            tags: title.tags.map((tag) => tag.tag).join(", "),
            status: title.status,
            publishedAt: title.publishedAt,
          }}
        />
      </section>

      <section id="episodes" className="mt-8 scroll-mt-6">
        <h2 className="font-display text-ink text-2xl tracking-tight">
          Episodes
        </h2>
        <p className="text-slate mt-1 mb-4 text-sm">
          {title.episodes.length} in this list. Episode{" "}
          {title.freeThrough === 0
            ? "1 is locked."
            : `${title.freeThrough} is the last free one.`}
        </p>
        {error ? (
          <p className="text-destructive mb-4 text-sm">{error}</p>
        ) : null}

        {mayUpdate ? (
          <form
            action={addEpisodeAction}
            className="border-hairline bg-linen mb-4 grid gap-2 rounded-2xl border p-4 md:grid-cols-6"
          >
            <p className="text-ink text-sm font-medium md:col-span-6">
              Add episode{" "}
              {title.episodes.at(-1) ? title.episodes.at(-1)!.number + 1 : 1}
            </p>
            <input type="hidden" name="titleId" value={title.id} />
            <Input
              name="name"
              required
              placeholder="Name"
              className="md:col-span-2"
            />
            <Input name="durationLabel" required placeholder="02:19" />
            <Input
              name="seasonNumber"
              type="number"
              min={1}
              max={50}
              placeholder="Season"
            />
            <Input
              name="bunnyVideoId"
              placeholder="Bunny video id"
              className="md:col-span-2"
            />
            <Input
              name="poster"
              required
              placeholder="Poster URL"
              className="md:col-span-3"
            />
            <Input
              name="src"
              required
              placeholder="Video file URL"
              className="md:col-span-3"
            />
            <textarea
              name="plot"
              required
              rows={2}
              placeholder="Plot"
              className="border-input bg-background rounded-lg border px-2.5 py-2 text-sm md:col-span-6"
            />
            <Button type="submit" className="md:col-span-2">
              Add episode
            </Button>
          </form>
        ) : null}

        <ul className="space-y-3">
          {title.episodes.map((episode) => (
            <li
              key={episode.id}
              className="border-hairline bg-linen rounded-2xl border p-4"
            >
              <form
                action={saveEpisodeAction}
                className="grid gap-2 md:grid-cols-6"
              >
                <p className="text-ink text-sm font-medium md:col-span-6">
                  {episode.seasonNumber
                    ? `S${episode.seasonNumber} E${episode.number}`
                    : `Episode ${episode.number}`}
                </p>
                <input type="hidden" name="titleId" value={title.id} />
                <input type="hidden" name="episodeId" value={episode.id} />
                <Input
                  name="name"
                  required
                  disabled={!mayUpdate}
                  defaultValue={episode.name}
                  className="md:col-span-2"
                />
                <Input
                  name="durationLabel"
                  required
                  disabled={!mayUpdate}
                  defaultValue={episode.durationLabel}
                />
                <Input
                  name="seasonNumber"
                  type="number"
                  min={1}
                  max={50}
                  disabled={!mayUpdate}
                  defaultValue={episode.seasonNumber ?? ""}
                  placeholder="Season"
                />
                <Input
                  name="bunnyVideoId"
                  disabled={!mayUpdate}
                  defaultValue={episode.bunnyVideoId ?? ""}
                  placeholder="Bunny video id"
                  className="md:col-span-2"
                />
                <Input
                  name="poster"
                  required
                  disabled={!mayUpdate}
                  defaultValue={episode.poster}
                  className="md:col-span-3"
                />
                <Input
                  name="src"
                  required
                  disabled={!mayUpdate}
                  defaultValue={episode.src}
                  className="md:col-span-3"
                />
                <textarea
                  name="plot"
                  required
                  rows={2}
                  disabled={!mayUpdate}
                  defaultValue={episode.plot}
                  className="border-input bg-background rounded-lg border px-2.5 py-2 text-sm md:col-span-6"
                />
                {mayUpdate ? (
                  <div className="flex gap-2 md:col-span-6">
                    <Button type="submit" size="sm">
                      Save episode
                    </Button>
                  </div>
                ) : null}
              </form>
              {mayUpdate ? (
                <form action={deleteEpisodeAction} className="mt-2">
                  <input type="hidden" name="titleId" value={title.id} />
                  <input type="hidden" name="episodeId" value={episode.id} />
                  <Button type="submit" variant="destructive" size="sm">
                    Delete episode {episode.number}
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
