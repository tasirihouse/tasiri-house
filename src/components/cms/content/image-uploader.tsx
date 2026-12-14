"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { cn } from "cn";
import { discardUnusedBunnyImage } from "@/lib/cms/discard-upload";
import { Button } from "@/components/ui/button";
import {
  frameAspectClass,
  frameMaxWidthClass,
  type CmsFrame,
} from "@/lib/cms/frame";

export type UploadedImage = {
  url: string;
  fileName: string;
};

type Props = {
  label: string;
  hint?: string;
  required?: boolean;
  folder?: string;
  orientation?: CmsFrame;
  value: UploadedImage | null;
  onChange: (value: UploadedImage | null) => void;
  className?: string;
};

export function ImageUploader({
  label,
  hint,
  required,
  folder = "posters",
  orientation = "PORTRAIT",
  value,
  onChange,
  className,
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(
    value?.url ?? null,
  );

  useEffect(() => {
    return () => {
      if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revoke only mount-time blob
  }, []);

  function clearLocalPreview() {
    if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    setLocalPreview(null);
  }

  async function startUpload(file: File) {
    setError(null);
    setPending(true);
    const previousUrl = value?.url ?? null;

    const previewUrl = URL.createObjectURL(file);
    clearLocalPreview();
    setLocalPreview(previewUrl);

    try {
      const body = new FormData();
      body.set("file", file);
      body.set("folder", folder);
      const response = await fetch("/api/cms/media/upload-image", {
        method: "POST",
        body,
      });
      const payload = (await response.json()) as UploadedImage & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Could not upload image.");
      }
      onChange({ url: payload.url, fileName: payload.fileName || file.name });
      if (previousUrl && previousUrl !== payload.url) {
        discardUnusedBunnyImage(previousUrl);
      }
      clearLocalPreview();
      setLocalPreview(payload.url);
    } catch (uploadError) {
      discardUnusedBunnyImage(previousUrl);
      onChange(null);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Upload failed. Try again.",
      );
    } finally {
      setPending(false);
    }
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    void startUpload(file);
  }

  function remove() {
    discardUnusedBunnyImage(value?.url);
    clearLocalPreview();
    onChange(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const previewSrc = value?.url ?? localPreview;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="bg-eko-soft text-eko mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
            <ImagePlus className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-ink text-sm font-medium">
              {label}
              {required ? <span className="text-eko"> *</span> : null}
            </p>
            {hint ? <p className="text-slate mt-0.5 text-xs">{hint}</p> : null}
          </div>
        </div>
        {value || pending ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={remove}
            disabled={pending}
          >
            Remove
          </Button>
        ) : null}
      </div>

      {previewSrc ? (
        <div
          className={cn(
            "border-hairline bg-hero overflow-hidden rounded-2xl border",
            frameMaxWidthClass(orientation),
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- blob + CDN preview */}
          <img
            src={previewSrc}
            alt={value?.fileName ?? "Poster preview"}
            className={cn("w-full object-cover", frameAspectClass(orientation))}
          />
          <div className="bg-linen flex items-center justify-between gap-3 px-3 py-2 text-xs">
            <span className="text-ink truncate">
              {value?.fileName ?? "Selected image"}
            </span>
            <span className="text-slate shrink-0">
              {pending ? "Uploading…" : "Ready"}
            </span>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            onFiles(event.dataTransfer.files);
          }}
          className={cn(
            "border-hairline bg-canvas hover:border-ink/30 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-10 text-center transition",
            dragging && "border-eko bg-eko-soft/40",
          )}
        >
          <span className="bg-eko-soft text-eko mb-3 flex size-12 items-center justify-center rounded-2xl">
            <ImagePlus className="size-6" aria-hidden />
          </span>
          <span className="font-display text-ink text-xl tracking-tight">
            Add poster image
          </span>
          <span className="text-slate mt-2 text-sm">
            Drop here or click · JPG, PNG, or WEBP
          </span>
        </label>
      )}

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        disabled={pending}
        onChange={(event) => onFiles(event.target.files)}
      />
    </div>
  );
}
