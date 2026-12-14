"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Clapperboard, Film, Video } from "lucide-react";
import { Upload } from "tus-js-client";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  frameAspectClass,
  frameMaxWidthClass,
  type CmsFrame,
} from "@/lib/cms/frame";
import { discardUnusedBunnyVideo } from "@/lib/cms/discard-upload";
import {
  formatDurationLabel,
  readVideoDuration,
} from "@/lib/cms/upload-format";

export type UploadedVideo = {
  videoId: string;
  fileName: string;
  durationLabel: string;
  thumbnailUrl: string | null;
  previewUrl: string;
};

type UploadAuth = {
  libraryId: string;
  videoId: string;
  expires: number;
  signature: string;
  endpoint: string;
  thumbnailUrl: string | null;
};

type Props = {
  label: string;
  hint?: string;
  required?: boolean;
  titleHint?: string;
  kind?: "main" | "trailer";
  orientation?: CmsFrame;
  value: UploadedVideo | null;
  onChange: (value: UploadedVideo | null) => void;
  className?: string;
};

function kindVisual(kind: "main" | "trailer") {
  if (kind === "trailer") {
    return {
      Icon: Clapperboard,
      dropTitle: "Add trailer video",
      dropDetail: "Drop here or click · short promo cut",
      tone: "bg-city-soft text-city",
    };
  }
  return {
    Icon: Film,
    dropTitle: "Add video file",
    dropDetail: "Drop here or click · MP4, MOV, or MKV",
    tone: "bg-eko-soft text-eko",
  };
}

export function VideoUploader({
  label,
  hint,
  required,
  titleHint,
  kind = "main",
  orientation = "LANDSCAPE",
  value,
  onChange,
  className,
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<Upload | null>(null);
  const pendingVideoIdRef = useRef<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(
    value?.previewUrl ?? null,
  );

  useEffect(() => {
    return () => {
      uploadRef.current?.abort(true);
      if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revoke only the mount-time blob
  }, []);

  function clearLocalPreview() {
    if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    setLocalPreview(null);
  }

  async function startUpload(file: File) {
    setError(null);
    setPending(true);
    setProgress(0);
    uploadRef.current?.abort(true);
    if (pendingVideoIdRef.current) {
      discardUnusedBunnyVideo(pendingVideoIdRef.current);
      pendingVideoIdRef.current = null;
    }
    const previousVideoId = value?.videoId ?? null;

    const previewUrl = URL.createObjectURL(file);
    clearLocalPreview();
    setLocalPreview(previewUrl);

    const durationSeconds = await readVideoDuration(file);
    const durationLabel = formatDurationLabel(durationSeconds ?? 0);

    try {
      const response = await fetch("/api/cms/media/create-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: titleHint || file.name,
          kind,
        }),
      });
      const payload = (await response.json()) as UploadAuth & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Could not start upload.");
      }

      pendingVideoIdRef.current = payload.videoId;

      await new Promise<void>((resolve, reject) => {
        const upload = new Upload(file, {
          endpoint: payload.endpoint,
          retryDelays: [0, 1000, 3000, 5000],
          headers: {
            AuthorizationSignature: payload.signature,
            AuthorizationExpire: String(payload.expires),
            VideoId: payload.videoId,
            LibraryId: payload.libraryId,
          },
          metadata: {
            filename: file.name,
            filetype: file.type || "video/mp4",
            title: titleHint || file.name,
          },
          onError(uploadError) {
            reject(uploadError);
          },
          onProgress(bytesUploaded, bytesTotal) {
            if (!bytesTotal) return;
            setProgress(Math.round((bytesUploaded / bytesTotal) * 100));
          },
          onSuccess() {
            pendingVideoIdRef.current = null;
            onChange({
              videoId: payload.videoId,
              fileName: file.name,
              durationLabel,
              thumbnailUrl: payload.thumbnailUrl,
              previewUrl,
            });
            if (previousVideoId && previousVideoId !== payload.videoId) {
              discardUnusedBunnyVideo(previousVideoId);
            }
            resolve();
          },
        });
        uploadRef.current = upload;
        upload.start();
      });
    } catch (uploadError) {
      discardUnusedBunnyVideo(pendingVideoIdRef.current);
      discardUnusedBunnyVideo(previousVideoId);
      pendingVideoIdRef.current = null;
      onChange(null);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Upload failed. Try again.",
      );
    } finally {
      setPending(false);
      uploadRef.current = null;
    }
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Choose a video file.");
      return;
    }
    void startUpload(file);
  }

  function remove() {
    uploadRef.current?.abort(true);
    discardUnusedBunnyVideo(value?.videoId ?? pendingVideoIdRef.current);
    pendingVideoIdRef.current = null;
    clearLocalPreview();
    onChange(null);
    setProgress(0);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const previewSrc = value?.previewUrl ?? localPreview;
  const visual = kindVisual(kind);
  const Icon = visual.Icon;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
              visual.tone,
            )}
          >
            <Icon className="size-4" aria-hidden />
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
          <video
            key={previewSrc}
            src={previewSrc}
            controls
            playsInline
            className={cn(
              "w-full bg-black object-contain",
              frameAspectClass(orientation),
            )}
          />
          <div className="bg-linen flex items-center justify-between gap-3 px-3 py-2 text-xs">
            <span className="text-ink flex min-w-0 items-center gap-1.5 truncate">
              <Video className="size-3.5 shrink-0 opacity-60" aria-hidden />
              <span className="truncate">
                {value?.fileName ?? "Selected video"}
              </span>
            </span>
            <span className="text-slate shrink-0 tabular-nums">
              {value?.durationLabel ?? (pending ? `${progress}%` : "")}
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
          <span
            className={cn(
              "mb-3 flex size-12 items-center justify-center rounded-2xl",
              visual.tone,
            )}
          >
            <Icon className="size-6" aria-hidden />
          </span>
          <span className="font-display text-ink text-xl tracking-tight">
            {visual.dropTitle}
          </span>
          <span className="text-slate mt-2 text-sm">{visual.dropDetail}</span>
        </label>
      )}

      {pending ? (
        <div className="bg-canvas h-1.5 overflow-hidden rounded-full">
          <div
            className="bg-eko h-full rounded-full transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      ) : null}

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="video/*"
        className="sr-only"
        disabled={pending}
        onChange={(event) => onFiles(event.target.files)}
      />
    </div>
  );
}
