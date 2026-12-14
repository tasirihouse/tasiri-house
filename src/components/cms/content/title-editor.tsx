"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import {
  deleteEpisodeByIdAction,
  deleteTitleAction,
  saveEpisodeMediaAction,
  saveTitleMediaAction,
  type CatalogueFormState,
} from "@/app/(cms)/cms/content/actions";
import { BunnyVideoPreview } from "@/components/cms/content/bunny-video-preview";
import { PosterPreview } from "@/components/cms/content/poster-preview";
import { DeleteConfirmDialog } from "@/components/cms/content/delete-confirm-dialog";
import {
  ImageUploader,
  type UploadedImage,
} from "@/components/cms/content/image-uploader";
import {
  VideoUploader,
  type UploadedVideo,
} from "@/components/cms/content/video-uploader";
import {
  TitleForm,
  type TitleFormValues,
} from "@/components/cms/content/title-form";
import { CmsStatus } from "@/components/cms/cms-page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { streamThumbnailVideoId } from "@/lib/bunny-thumbnail";
import { frameAspectClass, frameMaxWidthClass } from "@/lib/cms/frame";
import { cn } from "cn";

export type TitleEditorEpisode = {
  id: string;
  number: number;
  seasonNumber: number | null;
  name: string;
  plot: string;
  durationLabel: string;
  poster: string;
  bunnyVideoId: string | null;
  embedUrl: string | null;
};

type EditorTitle = TitleFormValues & {
  trailerBunnyVideoId: string | null;
  trailerEmbedUrl: string | null;
  featureBunnyVideoId: string | null;
  featureEmbedUrl: string | null;
  featureDurationLabel: string | null;
};

export function TitleEditor({
  title,
  episodes,
  brandName,
  brandSlug,
  permissions,
  watchHref,
  categories,
}: {
  title: EditorTitle;
  episodes: TitleEditorEpisode[];
  brandName: string;
  brandSlug: string;
  permissions: {
    update: boolean;
    publish: boolean;
    archive: boolean;
    delete: boolean;
  };
  watchHref: string | null;
  categories: { value: string; label: string }[];
}) {
  const router = useRouter();
  const isSeries = title.kind === "SERIES";
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [, startDelete] = useTransition();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-caps text-slate">
            {isSeries ? "Series" : "Movie"} · {brandName}
          </p>
          <h1 className="font-display text-ink mt-1 text-3xl tracking-tight sm:text-4xl">
            {title.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CmsStatus status={title.status} />
            <span className="text-slate text-sm">
              /{brandSlug}/watch/{title.slug}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {watchHref ? (
            <Link
              href={watchHref}
              target="_blank"
              className={buttonVariants({ variant: "outline" })}
            >
              <ExternalLink className="size-3.5" />
              Open watch page
            </Link>
          ) : null}
          <Link
            href="/cms/content"
            className={buttonVariants({ variant: "ghost" })}
          >
            Back
          </Link>
          {permissions.delete ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      <MediaSection
        title={title}
        isSeries={isSeries}
        canEdit={permissions.update}
      />

      <section className="border-hairline bg-linen rounded-2xl border p-4 sm:p-6">
        <div className="mb-4">
          <p className="label-caps text-slate">Details</p>
          <h2 className="font-display text-ink mt-1 text-2xl tracking-tight">
            Catalogue copy
          </h2>
        </div>
        <TitleForm
          mode="edit"
          brands={[{ id: title.brandId, name: brandName }]}
          permissions={permissions}
          title={title}
          hidePosterField
          categories={categories}
        />
      </section>

      {isSeries ? (
        <EpisodesSection
          titleId={title.id}
          freeThrough={title.freeThrough}
          orientation={title.orientation}
          episodes={episodes}
          canEdit={permissions.update}
        />
      ) : null}

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete “${title.name}”?`}
        description={
          isSeries
            ? "This removes the series, all episodes, homepage placements, and the matching Bunny videos and posters."
            : "This removes the movie from the catalogue and deletes its Bunny video and poster."
        }
        confirmLabel="Delete title"
        onConfirm={() =>
          new Promise<void>((resolve, reject) => {
            startDelete(async () => {
              try {
                const result = await deleteTitleAction(title.id);
                if (result?.error) throw new Error(result.error);
                router.push("/cms/content");
                router.refresh();
                resolve();
              } catch (error) {
                reject(error);
              }
            });
          })
        }
      />
    </div>
  );
}

function MediaSection({
  title,
  isSeries,
  canEdit,
}: {
  title: EditorTitle;
  isSeries: boolean;
  canEdit: boolean;
}) {
  const [poster, setPoster] = useState<UploadedImage | null>({
    url: title.poster,
    fileName: "poster",
  });
  const [replacingPoster, setReplacingPoster] = useState(false);
  const [mainVideo, setMainVideo] = useState<UploadedVideo | null>(null);
  const [trailer, setTrailer] = useState<UploadedVideo | null>(null);
  const [replacingMain, setReplacingMain] = useState(false);
  const [replacingTrailer, setReplacingTrailer] = useState(false);
  const [clearMain, setClearMain] = useState(false);
  const [clearTrailer, setClearTrailer] = useState(false);
  const [state, formAction, pending] = useActionState<
    CatalogueFormState,
    FormData
  >(saveTitleMediaAction, null);

  const showMainPreview =
    !isSeries &&
    !clearMain &&
    !replacingMain &&
    !mainVideo &&
    Boolean(title.featureBunnyVideoId);
  const showTrailerPreview =
    isSeries &&
    !clearTrailer &&
    !replacingTrailer &&
    !trailer &&
    Boolean(title.trailerBunnyVideoId);

  const frame = title.orientation;
  const isPortrait = frame === "PORTRAIT";

  if (!canEdit) {
    return (
      <section
        className={cn(
          "border-hairline bg-linen grid gap-6 rounded-2xl border p-4 sm:p-6",
          isPortrait ? "justify-items-center sm:grid-cols-2" : "lg:grid-cols-2",
        )}
      >
        <div className={cn(isPortrait && "w-full max-w-[280px]")}>
          <p className="text-ink mb-3 text-sm font-medium">
            Poster · {isPortrait ? "9:16" : "16:9"}
          </p>
          <PosterPreview
            src={title.poster}
            videoId={title.featureBunnyVideoId}
            className={cn(
              "border-hairline w-full rounded-2xl border object-cover",
              frameAspectClass(frame),
              frameMaxWidthClass(frame),
            )}
          />
        </div>
        <div className={cn(isPortrait && "w-full max-w-[280px]")}>
          <p className="text-ink mb-3 text-sm font-medium">
            {isSeries ? "Trailer" : "Feature film"} ·{" "}
            {isPortrait ? "9:16" : "16:9"}
          </p>
          <BunnyVideoPreview
            videoId={
              isSeries ? title.trailerBunnyVideoId : title.featureBunnyVideoId
            }
            embedUrl={isSeries ? title.trailerEmbedUrl : title.featureEmbedUrl}
            title={title.name}
            orientation={frame}
          />
        </div>
      </section>
    );
  }

  return (
    <section className="border-hairline bg-linen rounded-2xl border p-4 sm:p-6">
      <div className="mb-5">
        <p className="label-caps text-slate">Media</p>
        <h2 className="font-display text-ink mt-1 text-2xl tracking-tight">
          Poster and video
        </h2>
        <p className="text-slate mt-1 text-sm">
          Frame is {isPortrait ? "9:16 portrait" : "16:9 landscape"} — poster
          and video match that structure.
        </p>
      </div>

      <form action={formAction} className="space-y-6">
        <input type="hidden" name="titleId" value={title.id} />
        <input type="hidden" name="poster" value={poster?.url ?? ""} />
        <input
          type="hidden"
          name="bunnyVideoId"
          value={mainVideo?.videoId ?? title.featureBunnyVideoId ?? ""}
        />
        <input
          type="hidden"
          name="durationLabel"
          value={mainVideo?.durationLabel ?? title.featureDurationLabel ?? ""}
        />
        <input
          type="hidden"
          name="trailerBunnyVideoId"
          value={trailer?.videoId ?? title.trailerBunnyVideoId ?? ""}
        />
        <input
          type="hidden"
          name="clearMainVideo"
          value={clearMain ? "1" : "0"}
        />
        <input
          type="hidden"
          name="clearTrailer"
          value={clearTrailer ? "1" : "0"}
        />

        <div
          className={cn(
            "grid gap-6",
            isPortrait
              ? "justify-items-center sm:grid-cols-2"
              : "lg:grid-cols-2",
          )}
        >
          <div className={cn("w-full", isPortrait && "max-w-[280px]")}>
            {poster && !replacingPoster ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-ink text-sm font-medium">
                    Poster · {isPortrait ? "9:16" : "16:9"}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPoster(null);
                      setReplacingPoster(true);
                    }}
                  >
                    Replace
                  </Button>
                </div>
                <PosterPreview
                  src={poster.url}
                  videoId={
                    isSeries || !streamThumbnailVideoId(poster.url)
                      ? null
                      : (mainVideo?.videoId ?? title.featureBunnyVideoId)
                  }
                  className={cn(
                    "border-hairline w-full rounded-2xl border object-cover",
                    frameAspectClass(frame),
                  )}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <ImageUploader
                  label="Poster"
                  hint={
                    isSeries
                      ? undefined
                      : "Optional. Uses the video thumbnail if you skip this."
                  }
                  required={isSeries}
                  folder="posters"
                  orientation={frame}
                  value={poster}
                  onChange={(value) => {
                    setPoster(value);
                    if (value) setReplacingPoster(false);
                  }}
                />
                {!isSeries &&
                !poster &&
                (mainVideo?.videoId || title.featureBunnyVideoId) ? (
                  <PosterPreview
                    videoId={mainVideo?.videoId ?? title.featureBunnyVideoId}
                    className={cn(
                      "border-hairline w-full rounded-2xl border object-cover",
                      frameAspectClass(frame),
                    )}
                  />
                ) : null}
              </div>
            )}
          </div>

          <div className={cn("w-full", isPortrait && "max-w-[280px]")}>
            {!isSeries ? (
              showMainPreview ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-ink text-sm font-medium">
                      Feature film · {isPortrait ? "9:16" : "16:9"}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setReplacingMain(true)}
                      >
                        Replace
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setClearMain(true);
                          setMainVideo(null);
                          setReplacingMain(false);
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  <BunnyVideoPreview
                    videoId={title.featureBunnyVideoId}
                    embedUrl={title.featureEmbedUrl}
                    title={title.name}
                    orientation={frame}
                  />
                </div>
              ) : (
                <VideoUploader
                  label="Feature film"
                  required
                  kind="main"
                  orientation={frame}
                  titleHint={title.name}
                  value={mainVideo}
                  onChange={(value) => {
                    setMainVideo(value);
                    setClearMain(false);
                    if (value) setReplacingMain(false);
                  }}
                />
              )
            ) : showTrailerPreview ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-ink text-sm font-medium">
                    Trailer · {isPortrait ? "9:16" : "16:9"}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setReplacingTrailer(true)}
                    >
                      Replace
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setClearTrailer(true);
                        setTrailer(null);
                        setReplacingTrailer(false);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <BunnyVideoPreview
                  videoId={title.trailerBunnyVideoId}
                  embedUrl={title.trailerEmbedUrl}
                  title={`${title.name} trailer`}
                  orientation={frame}
                />
              </div>
            ) : (
              <VideoUploader
                label="Trailer"
                hint="Optional promo for the series."
                kind="trailer"
                orientation={frame}
                titleHint={`${title.name} trailer`}
                value={trailer}
                onChange={(value) => {
                  setTrailer(value);
                  setClearTrailer(false);
                  if (value) setReplacingTrailer(false);
                }}
              />
            )}
            {clearMain || clearTrailer ? (
              <p className="text-slate mt-2 text-xs">
                Video will be removed from Bunny when you save media.
              </p>
            ) : null}
          </div>
        </div>

        <div className="border-hairline flex flex-wrap items-center gap-3 border-t pt-4">
          <Button
            type="submit"
            disabled={
              pending ||
              (isSeries
                ? !poster
                : !poster &&
                  (clearMain ||
                    !(mainVideo?.videoId || title.featureBunnyVideoId)))
            }
          >
            {pending ? "Saving media…" : "Save media"}
          </Button>
          {state?.error ? <FieldError>{state.error}</FieldError> : null}
        </div>
      </form>
    </section>
  );
}

function EpisodesSection({
  titleId,
  freeThrough,
  orientation,
  episodes,
  canEdit,
}: {
  titleId: string;
  freeThrough: number;
  orientation: "PORTRAIT" | "LANDSCAPE";
  episodes: TitleEditorEpisode[];
  canEdit: boolean;
}) {
  return (
    <section id="episodes" className="scroll-mt-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-caps text-slate">Episodes</p>
          <h2 className="font-display text-ink mt-1 text-2xl tracking-tight">
            {episodes.length} in this series
          </h2>
          <p className="text-slate mt-1 text-sm">
            {freeThrough <= 0
              ? "All episodes are locked for free viewers."
              : freeThrough >= 500
                ? "Entire series is free to watch."
                : `Free through episode ${freeThrough}; later episodes stay locked.`}
          </p>
        </div>
        {canEdit ? (
          <Link
            href="/cms/content/new"
            className={buttonVariants({ variant: "outline" })}
          >
            <Plus className="size-3.5" />
            Add episode
          </Link>
        ) : null}
      </div>

      {episodes.length === 0 ? (
        <p className="text-slate text-sm">
          No episodes yet. Upload the first cut from Add video → Episode.
        </p>
      ) : (
        <ul className="space-y-4">
          {episodes.map((episode) => (
            <EpisodeCard
              key={episode.id}
              titleId={titleId}
              episode={episode}
              orientation={orientation}
              canEdit={canEdit}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function EpisodeCard({
  titleId,
  episode,
  orientation,
  canEdit,
}: {
  titleId: string;
  episode: TitleEditorEpisode;
  orientation: "PORTRAIT" | "LANDSCAPE";
  canEdit: boolean;
}) {
  const [poster, setPoster] = useState<UploadedImage | null>({
    url: episode.poster,
    fileName: "episode-poster",
  });
  const [replacingPoster, setReplacingPoster] = useState(false);
  const [video, setVideo] = useState<UploadedVideo | null>(null);
  const [replacingVideo, setReplacingVideo] = useState(false);
  const [clearVideo, setClearVideo] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [, startDelete] = useTransition();
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    CatalogueFormState,
    FormData
  >(saveEpisodeMediaAction, null);

  const label = episode.seasonNumber
    ? `S${episode.seasonNumber} E${episode.number}`
    : `Episode ${episode.number}`;
  const showPreview =
    !clearVideo && !replacingVideo && !video && Boolean(episode.bunnyVideoId);

  return (
    <li className="border-hairline bg-linen rounded-2xl border p-4 sm:p-5">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="titleId" value={titleId} />
        <input type="hidden" name="episodeId" value={episode.id} />
        <input type="hidden" name="poster" value={poster?.url ?? ""} />
        <input
          type="hidden"
          name="bunnyVideoId"
          value={video?.videoId ?? episode.bunnyVideoId ?? ""}
        />
        <input
          type="hidden"
          name="durationLabel"
          value={video?.durationLabel ?? episode.durationLabel}
        />
        <input type="hidden" name="clearVideo" value={clearVideo ? "1" : "0"} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink font-medium">{label}</p>
          {canEdit ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          ) : null}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="space-y-4">
            {showPreview ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-ink text-sm font-medium">Episode video</p>
                  {canEdit ? (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setReplacingVideo(true)}
                      >
                        Replace
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setClearVideo(true);
                          setVideo(null);
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  ) : null}
                </div>
                <BunnyVideoPreview
                  videoId={episode.bunnyVideoId}
                  embedUrl={episode.embedUrl}
                  title={episode.name}
                  orientation={orientation}
                />
              </div>
            ) : canEdit ? (
              <VideoUploader
                label="Episode video"
                required
                kind="main"
                orientation={orientation}
                titleHint={episode.name}
                value={video}
                onChange={(value) => {
                  setVideo(value);
                  setClearVideo(false);
                  if (value) setReplacingVideo(false);
                }}
              />
            ) : (
              <BunnyVideoPreview
                videoId={null}
                title={episode.name}
                orientation={orientation}
              />
            )}

            {poster && !replacingPoster ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-ink text-sm font-medium">Still</p>
                  {canEdit ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPoster(null);
                        setReplacingPoster(true);
                      }}
                    >
                      Replace
                    </Button>
                  ) : null}
                </div>
                <PosterPreview
                  src={poster.url}
                  videoId={
                    streamThumbnailVideoId(poster.url)
                      ? (video?.videoId ?? episode.bunnyVideoId)
                      : null
                  }
                  className={cn(
                    "border-hairline w-full rounded-xl border object-cover",
                    frameAspectClass(orientation),
                    frameMaxWidthClass(orientation),
                  )}
                />
              </div>
            ) : canEdit ? (
              <ImageUploader
                label="Episode still"
                folder="posters"
                orientation={orientation}
                value={poster}
                onChange={(value) => {
                  setPoster(value);
                  if (value) setReplacingPoster(false);
                }}
              />
            ) : null}
          </div>

          <div className="space-y-3">
            <Field>
              <FieldLabel htmlFor={`ep-name-${episode.id}`}>Name</FieldLabel>
              <Input
                id={`ep-name-${episode.id}`}
                name="name"
                required
                disabled={!canEdit}
                defaultValue={episode.name}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`ep-season-${episode.id}`}>
                  Season
                </FieldLabel>
                <Input
                  id={`ep-season-${episode.id}`}
                  name="seasonNumber"
                  type="number"
                  min={1}
                  max={50}
                  disabled={!canEdit}
                  defaultValue={episode.seasonNumber ?? ""}
                  placeholder="Optional"
                />
              </Field>
              <Field>
                <FieldLabel>Number</FieldLabel>
                <p className="text-ink flex h-9 items-center text-sm">
                  {episode.number}
                </p>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor={`ep-plot-${episode.id}`}>Plot</FieldLabel>
              <textarea
                id={`ep-plot-${episode.id}`}
                name="plot"
                required
                rows={4}
                disabled={!canEdit}
                defaultValue={episode.plot}
                className="border-input bg-background w-full rounded-lg border px-2.5 py-2 text-sm"
              />
            </Field>
            {canEdit ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="submit" disabled={pending || !poster}>
                  {pending ? "Saving…" : "Save episode"}
                </Button>
                {state?.error ? <FieldError>{state.error}</FieldError> : null}
              </div>
            ) : null}
          </div>
        </div>
      </form>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${label}?`}
        description={`“${episode.name}” will be removed from this series, and its Bunny video and still will be deleted.`}
        confirmLabel="Delete episode"
        onConfirm={() =>
          new Promise<void>((resolve, reject) => {
            startDelete(async () => {
              try {
                const result = await deleteEpisodeByIdAction({
                  titleId,
                  episodeId: episode.id,
                });
                if (result?.error) throw new Error(result.error);
                router.refresh();
                resolve();
              } catch (error) {
                reject(error);
              }
            });
          })
        }
      />
    </li>
  );
}
