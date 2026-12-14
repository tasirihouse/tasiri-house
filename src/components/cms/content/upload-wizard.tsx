"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  createEpisodeFromUploadAction,
  createMovieFromUploadAction,
  createSeriesFromUploadAction,
  type UploadFormState,
} from "@/app/(cms)/cms/content/upload-actions";
import {
  ImageUploader,
  type UploadedImage,
} from "@/components/cms/content/image-uploader";
import { PosterPreview } from "@/components/cms/content/poster-preview";
import {
  VideoUploader,
  type UploadedVideo,
} from "@/components/cms/content/video-uploader";
import {
  discardUnusedBunnyImage,
  discardUnusedBunnyVideo,
} from "@/lib/cms/discard-upload";
import {
  MovieAccessFields,
  SeriesAccessFields,
} from "@/components/cms/content/access-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Mode = "series" | "movie" | "episode";

type CategoryOption = { value: string; label: string };

type SeriesOption = {
  id: string;
  name: string;
  brandName: string;
  episodeCount: number;
  orientation: "PORTRAIT" | "LANDSCAPE";
};

type EpisodeDraft = {
  key: string;
  name: string;
  video: UploadedVideo | null;
  poster: UploadedImage | null;
};

const MODE_OPTIONS = [
  {
    id: "series" as const,
    label: "Series — new show shell, poster, copy, optional trailer",
  },
  {
    id: "movie" as const,
    label: "Movie — one feature with video and catalogue page",
  },
  {
    id: "episode" as const,
    label: "Episode — add a numbered cut to an existing series",
  },
] as const;

function TitleFields({
  name,
  setName,
  brands,
  defaultBrandId,
  orientation,
  setOrientation,
  categories,
  titleLabel = "Title",
}: {
  name: string;
  setName: (value: string) => void;
  brands: { id: string; name: string }[];
  defaultBrandId?: string;
  orientation: "LANDSCAPE" | "PORTRAIT";
  setOrientation: (value: "LANDSCAPE" | "PORTRAIT") => void;
  categories: CategoryOption[];
  titleLabel?: string;
}) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor="name">{titleLabel}</FieldLabel>
        <Input
          id="name"
          name="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="House of Dust"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="brandId">Station</FieldLabel>
        <Select
          id="brandId"
          name="brandId"
          defaultValue={defaultBrandId ?? brands[0]?.id}
          required
        >
          {brands.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="category">Category</FieldLabel>
        <Select
          id="category"
          name="category"
          defaultValue={categories[0]?.value ?? "DRAMA"}
        >
          {categories.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="orientation">Frame</FieldLabel>
        <Select
          id="orientation"
          name="orientation"
          value={orientation}
          onChange={(event) =>
            setOrientation(
              event.target.value === "PORTRAIT" ? "PORTRAIT" : "LANDSCAPE",
            )
          }
        >
          <option value="LANDSCAPE">Landscape · 16:9</option>
          <option value="PORTRAIT">Portrait · 9:16</option>
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="year">Year</FieldLabel>
          <Input
            id="year"
            name="year"
            type="number"
            min={1900}
            max={2100}
            required
            defaultValue={new Date().getFullYear()}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="ageLabel">Age</FieldLabel>
          <Input
            id="ageLabel"
            name="ageLabel"
            placeholder="16+"
            defaultValue="All Ages"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="tagline">Tagline</FieldLabel>
        <Input
          id="tagline"
          name="tagline"
          required
          placeholder="One line that hooks the shelf"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="synopsis">Synopsis</FieldLabel>
        <textarea
          id="synopsis"
          name="synopsis"
          required
          rows={4}
          className="border-input bg-background w-full rounded-lg border px-2.5 py-2 text-sm"
          placeholder="What the title page shows under the player"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="badge">Badge</FieldLabel>
          <Input id="badge" name="badge" placeholder="ORIGINAL" />
        </Field>
        <Field>
          <FieldLabel htmlFor="tags">Tags</FieldLabel>
          <Input id="tags" name="tags" placeholder="Lagos, Family" />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="slug">Address</FieldLabel>
        <Input
          id="slug"
          name="slug"
          placeholder="Filled from the title if blank"
        />
      </Field>
    </>
  );
}

function SeriesEpisodeDraftCard({
  draft,
  index,
  orientation,
  seriesName,
  onChange,
  onRemove,
}: {
  draft: EpisodeDraft;
  index: number;
  orientation: "LANDSCAPE" | "PORTRAIT";
  seriesName: string;
  onChange: (next: EpisodeDraft) => void;
  onRemove: () => void;
}) {
  return (
    <div className="border-hairline bg-canvas space-y-4 rounded-2xl border p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-ink text-sm font-medium">Episode {index + 1}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="size-3.5" />
          Remove
        </Button>
      </div>
      <Field>
        <FieldLabel htmlFor={`episode-name-${draft.key}`}>Name</FieldLabel>
        <Input
          id={`episode-name-${draft.key}`}
          value={draft.name}
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
          placeholder={`Episode ${index + 1}`}
          required
        />
      </Field>
      <VideoUploader
        label="Episode video"
        required
        kind="main"
        orientation={orientation}
        titleHint={
          draft.name ||
          (seriesName ? `${seriesName} E${index + 1}` : `Episode ${index + 1}`)
        }
        value={draft.video}
        onChange={(video) => onChange({ ...draft, video })}
      />
      <ImageUploader
        label="Episode still"
        hint="Optional. Series poster is used if you skip this."
        folder="posters"
        orientation={orientation}
        value={draft.poster}
        onChange={(poster) => onChange({ ...draft, poster })}
      />
    </div>
  );
}

export function UploadWizard({
  brands,
  series,
  categories,
}: {
  brands: { id: string; name: string }[];
  series: SeriesOption[];
  categories: CategoryOption[];
}) {
  const [mode, setMode] = useState<Mode>("series");
  const [mainVideo, setMainVideo] = useState<UploadedVideo | null>(null);
  const [trailer, setTrailer] = useState<UploadedVideo | null>(null);
  const [poster, setPoster] = useState<UploadedImage | null>(null);
  const [name, setName] = useState("");
  const [orientation, setOrientation] = useState<"LANDSCAPE" | "PORTRAIT">(
    "LANDSCAPE",
  );
  const [seriesId, setSeriesId] = useState(series[0]?.id ?? "");
  const [episodeDrafts, setEpisodeDrafts] = useState<EpisodeDraft[]>([]);

  const action =
    mode === "series"
      ? createSeriesFromUploadAction
      : mode === "movie"
        ? createMovieFromUploadAction
        : createEpisodeFromUploadAction;

  const [state, formAction, pending] = useActionState<
    UploadFormState,
    FormData
  >(action, null);

  const selectedSeries = useMemo(
    () => series.find((item) => item.id === seriesId) ?? series[0] ?? null,
    [series, seriesId],
  );
  const nextEpisodeHint = selectedSeries
    ? selectedSeries.episodeCount + 1
    : null;
  const mediaFrame =
    mode === "episode"
      ? (selectedSeries?.orientation ?? "LANDSCAPE")
      : orientation;

  const seriesEpisodesReady = episodeDrafts.every(
    (draft) => draft.video && draft.name.trim(),
  );

  const canSubmit =
    !pending &&
    (mode === "series"
      ? Boolean(poster) && seriesEpisodesReady
      : mode === "movie"
        ? Boolean(mainVideo)
        : Boolean(mainVideo) && series.length > 0);

  const episodesJson = JSON.stringify(
    episodeDrafts.map((draft) => ({
      name: draft.name.trim() || `Episode`,
      bunnyVideoId: draft.video?.videoId ?? "",
      durationLabel: draft.video?.durationLabel ?? "",
      poster: draft.poster?.url ?? "",
    })),
  );

  function switchMode(next: Mode) {
    discardUnusedBunnyVideo(mainVideo?.videoId);
    discardUnusedBunnyVideo(trailer?.videoId);
    discardUnusedBunnyImage(poster?.url);
    for (const draft of episodeDrafts) {
      discardUnusedBunnyVideo(draft.video?.videoId);
      discardUnusedBunnyImage(draft.poster?.url);
    }
    setMode(next);
    setMainVideo(null);
    setTrailer(null);
    setPoster(null);
    setName("");
    setOrientation("LANDSCAPE");
    setEpisodeDrafts([]);
  }

  function addEpisodeDraft() {
    setEpisodeDrafts((current) => [
      ...current,
      {
        key: `ep-${Date.now()}-${current.length}`,
        name: "",
        video: null,
        poster: null,
      },
    ]);
  }

  return (
    <div className="space-y-6">
      <section className="border-hairline bg-linen rounded-2xl border p-4 sm:p-5">
        <Field>
          <FieldLabel htmlFor="upload-mode">What are you adding?</FieldLabel>
          <Select
            id="upload-mode"
            value={mode}
            onChange={(event) => switchMode(event.target.value as Mode)}
          >
            {MODE_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
          <p className="text-slate mt-2 text-sm">
            {mode === "series"
              ? "Create the show shell, optional trailer, and add first episodes with +."
              : mode === "movie"
                ? "Upload one feature film. A poster is optional — the video thumbnail is used if you skip it."
                : "Attach a numbered episode to an existing series."}
          </p>
        </Field>
      </section>

      <form action={formAction} className="space-y-6">
        <input
          type="hidden"
          name="bunnyVideoId"
          value={mainVideo?.videoId ?? ""}
        />
        <input
          type="hidden"
          name="trailerBunnyVideoId"
          value={trailer?.videoId ?? ""}
        />
        <input
          type="hidden"
          name="durationLabel"
          value={mainVideo?.durationLabel ?? ""}
        />
        <input type="hidden" name="poster" value={poster?.url ?? ""} />
        {mode === "series" ? (
          <input type="hidden" name="episodesJson" value={episodesJson} />
        ) : null}

        <section className="border-hairline bg-linen grid gap-6 rounded-2xl border p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="space-y-5">
            {mode === "series" ? (
              <>
                <ImageUploader
                  label="Series poster"
                  hint="Shown on shelves and the title page."
                  required
                  folder="posters"
                  orientation={mediaFrame}
                  value={poster}
                  onChange={setPoster}
                />
                <VideoUploader
                  label="Trailer"
                  hint="Optional promo cut for the series."
                  kind="trailer"
                  orientation={mediaFrame}
                  titleHint={name ? `${name} trailer` : "Series trailer"}
                  value={trailer}
                  onChange={setTrailer}
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-ink text-sm font-medium">Episodes</p>
                      <p className="text-slate text-xs">
                        Optional now. Numbers are assigned automatically.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addEpisodeDraft}
                    >
                      <Plus className="size-3.5" />
                      Add episode
                    </Button>
                  </div>

                  {episodeDrafts.length === 0 ? (
                    <button
                      type="button"
                      onClick={addEpisodeDraft}
                      className="border-hairline bg-canvas text-slate hover:border-ink/30 hover:text-ink flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-8 text-sm transition"
                    >
                      <Plus className="mb-2 size-5" />
                      Add the first episode
                    </button>
                  ) : (
                    <div className="space-y-4">
                      {episodeDrafts.map((draft, index) => (
                        <SeriesEpisodeDraftCard
                          key={draft.key}
                          draft={draft}
                          index={index}
                          orientation={mediaFrame}
                          seriesName={name}
                          onChange={(next) =>
                            setEpisodeDrafts((current) =>
                              current.map((item) =>
                                item.key === draft.key ? next : item,
                              ),
                            )
                          }
                          onRemove={() => {
                            discardUnusedBunnyVideo(draft.video?.videoId);
                            discardUnusedBunnyImage(draft.poster?.url);
                            setEpisodeDrafts((current) =>
                              current.filter((item) => item.key !== draft.key),
                            );
                          }}
                        />
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={addEpisodeDraft}
                      >
                        <Plus className="size-3.5" />
                        Add another episode
                      </Button>
                    </div>
                  )}
                </div>
              </>
            ) : null}

            {mode === "movie" ? (
              <>
                <VideoUploader
                  label="Feature film"
                  hint="Upload first — preview and scrub it here before saving."
                  required
                  kind="main"
                  orientation={mediaFrame}
                  titleHint={name}
                  value={mainVideo}
                  onChange={setMainVideo}
                />
                <ImageUploader
                  label="Poster"
                  hint="Optional. Uses the video thumbnail on shelves and the title page if you skip this."
                  folder="posters"
                  orientation={mediaFrame}
                  value={poster}
                  onChange={setPoster}
                />
                {!poster && mainVideo?.videoId ? (
                  <div className="space-y-2">
                    <p className="text-slate text-xs">
                      Video thumbnail that will be used as the poster
                    </p>
                    <PosterPreview
                      videoId={mainVideo.videoId}
                      className="border-hairline w-full max-w-sm rounded-2xl border object-cover"
                    />
                  </div>
                ) : null}
              </>
            ) : null}

            {mode === "episode" ? (
              <>
                <VideoUploader
                  label="Episode video"
                  hint="Drag the cut in, preview it, then fill the episode copy."
                  required
                  kind="main"
                  orientation={mediaFrame}
                  titleHint={name}
                  value={mainVideo}
                  onChange={setMainVideo}
                />
                <ImageUploader
                  label="Episode still"
                  hint="Optional. Uses the series poster when empty."
                  folder="posters"
                  orientation={mediaFrame}
                  value={poster}
                  onChange={setPoster}
                />
              </>
            ) : null}
          </div>

          <div className="space-y-4">
            <div>
              <p className="label-caps text-slate">Details</p>
              <h2 className="font-display text-ink mt-1 text-2xl tracking-tight">
                {mode === "series"
                  ? "Series catalogue copy"
                  : mode === "movie"
                    ? "Movie catalogue copy"
                    : "Episode copy"}
              </h2>
              <p className="text-slate mt-1 text-sm leading-relaxed">
                {mode === "episode"
                  ? "Pick the series, name the episode, and write the plot viewers see beside the player."
                  : "Station, category, frame, tagline, and synopsis for the watch page."}
              </p>
            </div>

            {mode === "episode" ? (
              <>
                <Field>
                  <FieldLabel htmlFor="titleId">Series</FieldLabel>
                  {series.length === 0 ? (
                    <p className="text-slate text-sm">
                      No series yet. Choose Series above to create one first.
                    </p>
                  ) : (
                    <Select
                      id="titleId"
                      name="titleId"
                      required
                      value={seriesId || series[0]?.id}
                      onChange={(event) => setSeriesId(event.target.value)}
                    >
                      {series.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} · {item.brandName} · next E
                          {item.episodeCount + 1}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field>
                  <FieldLabel htmlFor="name">Episode name</FieldLabel>
                  <Input
                    id="name"
                    name="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="The Ledger Opens"
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="seasonNumber">Season</FieldLabel>
                    <Input
                      id="seasonNumber"
                      name="seasonNumber"
                      type="number"
                      min={1}
                      max={50}
                      placeholder="Optional"
                    />
                  </Field>
                  <Field>
                    <FieldLabel>Next number</FieldLabel>
                    <p className="text-ink flex h-9 items-center text-sm">
                      Episode {nextEpisodeHint ?? "—"}
                    </p>
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="plot">Plot</FieldLabel>
                  <textarea
                    id="plot"
                    name="plot"
                    required
                    rows={5}
                    className="border-input bg-background w-full rounded-lg border px-2.5 py-2 text-sm"
                    placeholder="What appears beside the player for this episode"
                  />
                </Field>
              </>
            ) : (
              <>
                <TitleFields
                  name={name}
                  setName={setName}
                  brands={brands}
                  defaultBrandId={brands[0]?.id}
                  orientation={orientation}
                  setOrientation={setOrientation}
                  categories={categories}
                  titleLabel={mode === "series" ? "Series name" : "Title"}
                />
                {mode === "series" ? (
                  <SeriesAccessFields freeThrough={0} />
                ) : (
                  <MovieAccessFields freeThrough={1} />
                )}
              </>
            )}

            <div className="border-hairline flex flex-wrap items-center gap-3 border-t pt-4">
              <Button type="submit" disabled={!canSubmit}>
                {pending
                  ? "Saving…"
                  : mode === "series"
                    ? episodeDrafts.length > 0
                      ? `Create series + ${episodeDrafts.length} episode${episodeDrafts.length === 1 ? "" : "s"}`
                      : "Create series"
                    : mode === "movie"
                      ? "Create movie"
                      : "Add episode"}
              </Button>
              {!canSubmit && !pending ? (
                <p className="text-slate text-sm">
                  {mode === "series"
                    ? !poster
                      ? "Upload a poster to continue."
                      : "Finish each added episode’s name and video."
                    : mode === "movie"
                      ? "Upload the film to continue."
                      : series.length === 0
                        ? "Create a series first."
                        : "Upload the episode video to continue."}
                </p>
              ) : null}
              {state?.error ? <FieldError>{state.error}</FieldError> : null}
            </div>
          </div>
        </section>
      </form>

      <p className="text-slate text-sm">
        Need metadata without a file?{" "}
        <Link
          href="/cms/content/new/details"
          className="text-ink underline underline-offset-4"
        >
          Open the classic title form
        </Link>
        .
      </p>
    </div>
  );
}
