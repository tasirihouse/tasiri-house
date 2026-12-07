"use client";

import { useActionState, useState } from "react";
import {
  createTitleAction,
  updateTitleAction,
  type CatalogueFormState,
} from "@/app/(cms)/cms/content/actions";
import {
  MovieAccessFields,
  SeriesAccessFields,
} from "@/components/cms/content/access-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, selectClassName } from "@/components/ui/select";
import { formatLagosInput } from "@/lib/cms/lagos-time";
import {
  statusLabel,
  TITLE_STATUS_VALUES,
  type TitleStatusValue,
} from "@/lib/cms/title-status";
import { cn } from "cn";

const controlClass = cn(selectClassName, "h-8 px-2 pr-9");

const FALLBACK_CATEGORIES = [
  { value: "DRAMA", label: "Drama" },
  { value: "THRILLER", label: "Thriller" },
  { value: "COMEDY", label: "Comedy" },
  { value: "DOCUMENTARY", label: "Documentary" },
  { value: "ACTION", label: "Action" },
  { value: "MYSTERY", label: "Mystery" },
  { value: "MUSIC", label: "Music" },
  { value: "ROMANCE", label: "Romance" },
] as const;

export type TitleFormValues = {
  id: string;
  brandId: string;
  name: string;
  slug: string;
  kind: "SERIES" | "SINGLE";
  orientation: "PORTRAIT" | "LANDSCAPE";
  category: string;
  tagline: string;
  synopsis: string;
  badge: string;
  ageLabel: string;
  year: number;
  poster: string;
  freeThrough: number;
  viewsLabel: string;
  likesLabel: string;
  savesLabel: string;
  tags: string;
  status: TitleStatusValue;
  publishedAt: Date | null;
};

function statusOptions(
  permissions: { update: boolean; publish: boolean; archive: boolean },
  current?: TitleStatusValue,
) {
  const allowed = new Set<TitleStatusValue>();
  if (!current || permissions.update) allowed.add("DRAFT");
  if (permissions.update) allowed.add("IN_REVIEW");
  if (permissions.publish) {
    allowed.add("SCHEDULED");
    allowed.add("PUBLISHED");
  }
  if (permissions.archive) allowed.add("ARCHIVED");
  if (current) allowed.add(current);
  if (!current) allowed.add("DRAFT");
  return TITLE_STATUS_VALUES.filter((status) => allowed.has(status));
}

export function TitleForm({
  mode,
  brands,
  title,
  permissions,
  hidePosterField = false,
  categories = [...FALLBACK_CATEGORIES],
}: {
  mode: "create" | "edit";
  brands: { id: string; name: string }[];
  title?: TitleFormValues;
  permissions: { update: boolean; publish: boolean; archive: boolean };
  /** When media is edited in a separate panel, keep poster in a hidden input. */
  hidePosterField?: boolean;
  categories?: { value: string; label: string }[];
}) {
  const action = mode === "create" ? createTitleAction : updateTitleAction;
  const [state, formAction, pending] = useActionState<
    CatalogueFormState,
    FormData
  >(action, null);
  const [kind, setKind] = useState<"SERIES" | "SINGLE">(
    title?.kind ?? "SERIES",
  );
  const locked = mode === "edit" || brands.length === 1;
  const canEditFields = mode === "create" || permissions.update;
  const statuses = statusOptions(
    permissions,
    mode === "edit" ? title?.status : undefined,
  );
  const isMovie = kind === "SINGLE";

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      {title ? <input type="hidden" name="titleId" value={title.id} /> : null}
      {locked ? (
        <input
          type="hidden"
          name="brandId"
          value={title?.brandId ?? brands[0]?.id ?? ""}
        />
      ) : null}

      <Field className="sm:col-span-2">
        <FieldLabel htmlFor="name">Name</FieldLabel>
        <Input
          id="name"
          name="name"
          required
          disabled={!canEditFields}
          defaultValue={title?.name}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="slug">Address</FieldLabel>
        <Input
          id="slug"
          name="slug"
          disabled={!canEditFields}
          defaultValue={title?.slug}
          placeholder="Filled from the name if you leave it blank"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="brandId">Station</FieldLabel>
        {locked ? (
          <p className="text-ink flex h-8 items-center text-sm">
            {brands.find(
              (brand) => brand.id === (title?.brandId ?? brands[0]?.id),
            )?.name ?? "Station"}
          </p>
        ) : (
          <select
            id="brandId"
            name="brandId"
            className={controlClass}
            defaultValue={brands[0]?.id}
            required
          >
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field>
        <FieldLabel htmlFor="kind">Kind</FieldLabel>
        {mode === "edit" ? (
          <>
            <input type="hidden" name="kind" value={kind} />
            <p className="text-ink flex h-8 items-center text-sm">
              {isMovie ? "Movie" : "Series"}
            </p>
          </>
        ) : (
          <Select
            id="kind"
            name="kind"
            className={controlClass}
            disabled={!canEditFields}
            value={kind}
            onChange={(event) =>
              setKind(event.target.value === "SINGLE" ? "SINGLE" : "SERIES")
            }
          >
            <option value="SERIES">Series</option>
            <option value="SINGLE">Movie</option>
          </Select>
        )}
      </Field>

      <Field>
        <FieldLabel htmlFor="category">Category</FieldLabel>
        <select
          id="category"
          name="category"
          className={controlClass}
          disabled={!canEditFields}
          defaultValue={title?.category ?? categories[0]?.value ?? "DRAMA"}
        >
          {categories.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </select>
      </Field>

      <Field>
        <FieldLabel htmlFor="orientation">Orientation</FieldLabel>
        <select
          id="orientation"
          name="orientation"
          className={controlClass}
          disabled={!canEditFields}
          defaultValue={title?.orientation ?? "LANDSCAPE"}
        >
          <option value="LANDSCAPE">Landscape · 16:9</option>
          <option value="PORTRAIT">Portrait · 9:16</option>
        </select>
      </Field>

      <Field>
        <FieldLabel htmlFor="year">Year</FieldLabel>
        <Input
          id="year"
          name="year"
          type="number"
          min={1900}
          max={2100}
          required
          disabled={!canEditFields}
          defaultValue={title?.year ?? new Date().getFullYear()}
        />
      </Field>

      <Field className="sm:col-span-2">
        <FieldLabel htmlFor="tagline">Tagline</FieldLabel>
        <Input
          id="tagline"
          name="tagline"
          required
          disabled={!canEditFields}
          defaultValue={title?.tagline}
        />
      </Field>

      <Field className="sm:col-span-2">
        <FieldLabel htmlFor="synopsis">Synopsis</FieldLabel>
        <textarea
          id="synopsis"
          name="synopsis"
          required
          disabled={!canEditFields}
          defaultValue={title?.synopsis}
          rows={4}
          className="border-input bg-background w-full rounded-lg border px-2.5 py-2 text-sm"
        />
      </Field>

      {hidePosterField ? (
        <input type="hidden" name="poster" value={title?.poster ?? ""} />
      ) : (
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="poster">Poster URL</FieldLabel>
          <Input
            id="poster"
            name="poster"
            required
            disabled={!canEditFields}
            defaultValue={title?.poster}
            placeholder="/posters/title.jpg or https://"
          />
        </Field>
      )}

      <Field>
        <FieldLabel htmlFor="badge">Badge</FieldLabel>
        <Input
          id="badge"
          name="badge"
          disabled={!canEditFields}
          defaultValue={title?.badge}
          placeholder="ORIGINAL"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="ageLabel">Age</FieldLabel>
        <Input
          id="ageLabel"
          name="ageLabel"
          disabled={!canEditFields}
          defaultValue={title?.ageLabel}
          placeholder="All Ages"
        />
      </Field>

      <div className="sm:col-span-2">
        {isMovie ? (
          <MovieAccessFields
            freeThrough={title?.freeThrough ?? 1}
            disabled={!canEditFields}
          />
        ) : (
          <SeriesAccessFields
            freeThrough={title?.freeThrough ?? 0}
            disabled={!canEditFields}
          />
        )}
      </div>

      <Field>
        <FieldLabel htmlFor="tags">Tags</FieldLabel>
        <Input
          id="tags"
          name="tags"
          disabled={!canEditFields}
          defaultValue={title?.tags}
          placeholder="Royalty, Family"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="viewsLabel">Views label</FieldLabel>
        <Input
          id="viewsLabel"
          name="viewsLabel"
          disabled={!canEditFields}
          defaultValue={title?.viewsLabel ?? "0"}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="likesLabel">Likes label</FieldLabel>
        <Input
          id="likesLabel"
          name="likesLabel"
          disabled={!canEditFields}
          defaultValue={title?.likesLabel ?? "0"}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="savesLabel">Saves label</FieldLabel>
        <Input
          id="savesLabel"
          name="savesLabel"
          disabled={!canEditFields}
          defaultValue={title?.savesLabel ?? "0"}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="status">Status</FieldLabel>
        <select
          id="status"
          name="status"
          className={controlClass}
          defaultValue={title?.status ?? "DRAFT"}
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>
      </Field>

      <Field>
        <FieldLabel htmlFor="publishedAt">Goes live (Lagos)</FieldLabel>
        <Input
          id="publishedAt"
          name="publishedAt"
          type="datetime-local"
          disabled={!permissions.publish && mode === "edit"}
          defaultValue={formatLagosInput(title?.publishedAt)}
        />
      </Field>

      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create title" : "Save"}
        </Button>
        {state?.error ? <FieldError>{state.error}</FieldError> : null}
      </div>
    </form>
  );
}
