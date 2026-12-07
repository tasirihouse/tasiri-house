"use client";

import { useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export const SERIES_ALL_FREE = 500;

type SeriesMode = "locked" | "first" | "free";
type MovieMode = "free" | "locked";

function seriesModeFromValue(freeThrough: number): SeriesMode {
  if (freeThrough <= 0) return "locked";
  if (freeThrough >= SERIES_ALL_FREE) return "free";
  return "first";
}

function movieModeFromValue(freeThrough: number): MovieMode {
  return freeThrough > 0 ? "free" : "locked";
}

export function MovieAccessFields({
  freeThrough = 1,
  disabled = false,
  id = "movie-access",
}: {
  freeThrough?: number;
  disabled?: boolean;
  id?: string;
}) {
  const [mode, setMode] = useState<MovieMode>(() =>
    movieModeFromValue(freeThrough),
  );

  return (
    <Field>
      <FieldLabel htmlFor={id}>Viewer access</FieldLabel>
      <Select
        id={id}
        value={mode}
        disabled={disabled}
        onChange={(event) =>
          setMode(event.target.value === "locked" ? "locked" : "free")
        }
      >
        <option value="free">Free — anyone can watch</option>
        <option value="locked">Locked — needs access to unlock</option>
      </Select>
      <input type="hidden" name="freeThrough" value={mode === "free" ? 1 : 0} />
      <p className="text-slate mt-1.5 text-xs leading-relaxed">
        {mode === "free"
          ? "The feature plays without a paywall."
          : "Viewers see the unlock sheet before playback."}
      </p>
    </Field>
  );
}

export function SeriesAccessFields({
  freeThrough = 0,
  disabled = false,
  id = "series-access",
}: {
  freeThrough?: number;
  disabled?: boolean;
  id?: string;
}) {
  const initial = seriesModeFromValue(freeThrough);
  const [mode, setMode] = useState<SeriesMode>(initial);
  const [firstCount, setFirstCount] = useState(
    initial === "first" ? Math.max(1, freeThrough) : 1,
  );

  const value =
    mode === "locked"
      ? 0
      : mode === "free"
        ? SERIES_ALL_FREE
        : Math.min(SERIES_ALL_FREE - 1, Math.max(1, firstCount));

  return (
    <div className="space-y-3">
      <Field>
        <FieldLabel htmlFor={id}>Viewer access</FieldLabel>
        <Select
          id={id}
          value={mode}
          disabled={disabled}
          onChange={(event) => {
            const next = event.target.value;
            setMode(
              next === "first" ? "first" : next === "free" ? "free" : "locked",
            );
          }}
        >
          <option value="locked">All locked</option>
          <option value="first">First episodes free</option>
          <option value="free">Entire series free</option>
        </Select>
        <input type="hidden" name="freeThrough" value={value} />
        <p className="text-slate mt-1.5 text-xs leading-relaxed">
          {mode === "locked"
            ? "Every episode needs access before it plays."
            : mode === "free"
              ? "All episodes play without a paywall."
              : `Episodes 1–${value} are free; later ones stay locked.`}
        </p>
      </Field>

      {mode === "first" ? (
        <Field>
          <FieldLabel htmlFor={`${id}-count`}>Free through episode</FieldLabel>
          <Input
            id={`${id}-count`}
            type="number"
            min={1}
            max={SERIES_ALL_FREE - 1}
            disabled={disabled}
            value={firstCount}
            onChange={(event) => {
              const next = Number.parseInt(event.target.value, 10);
              setFirstCount(Number.isFinite(next) ? next : 1);
            }}
          />
        </Field>
      ) : null}
    </div>
  );
}
