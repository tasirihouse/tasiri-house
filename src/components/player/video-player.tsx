"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { VideoOrientation } from "@/lib/player-content";
import { cn } from "@/lib/utils";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VideoPlayer({
  src,
  poster,
  orientation,
  title,
  autoPlay = true,
  startAt = 0,
  onProgress,
  onEnded,
  onNext,
  hasNext,
}: {
  src: string;
  poster: string;
  orientation: VideoOrientation;
  title: string;
  autoPlay?: boolean;
  /** Resume position in seconds (from continue watching). */
  startAt?: number;
  onProgress?: (payload: {
    positionSeconds: number;
    durationSeconds: number;
  }) => void;
  onEnded?: () => void;
  onNext?: () => void;
  hasNext?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const seekingRef = useRef(false);
  const lastProgressAt = useRef(0);
  const startAtRef = useRef(startAt);
  /** False while Activity-hidden / unmounted — blocks late play() from restarting audio. */
  const pageActiveRef = useRef(true);

  useLayoutEffect(() => {
    startAtRef.current = startAt;
  }, [startAt]);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
      }
    }, 2600);
  }, [clearHideTimer]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const syncBuffered = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.buffered.length === 0) return;
    const end = video.buffered.end(video.buffered.length - 1);
    setBuffered(end);
  }, []);

  const emitProgress = useEffectEvent(
    (positionSeconds: number, durationSeconds: number, force = false) => {
      if (!onProgress) return;
      const now = Date.now();
      if (!force && now - lastProgressAt.current < 5000) return;
      lastProgressAt.current = now;
      onProgress({ positionSeconds, durationSeconds });
    },
  );

  const onLoadedMetadata = useEffectEvent(() => {
    const video = videoRef.current;
    if (!video) return;
    const durationSeconds = video.duration || 0;
    setDuration(durationSeconds);
    const resumeAt = startAtRef.current;
    if (
      resumeAt > 0 &&
      durationSeconds > 0 &&
      resumeAt < durationSeconds * 0.92
    ) {
      video.currentTime = resumeAt;
      setCurrent(resumeAt);
    }
    setReady(true);
    syncBuffered();
    if (autoPlay && pageActiveRef.current) {
      void video
        .play()
        .then(() => {
          // Navigate-away can pause before this resolves; stop the late start.
          if (!pageActiveRef.current) video.pause();
        })
        .catch(() => {
          // Autoplay with sound may be blocked — fall back to muted start.
          if (!pageActiveRef.current) return;
          video.muted = true;
          setMuted(true);
          void video
            .play()
            .then(() => {
              if (!pageActiveRef.current) video.pause();
            })
            .catch(() => setPlaying(false));
        });
    }
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setReady(false);
    setError(null);
    setCurrent(0);
    setDuration(0);
    setBuffered(0);
    setPlaying(false);

    video.load();

    const onPlay = () => {
      setPlaying(true);
      scheduleHide();
    };
    const onPause = () => {
      setPlaying(false);
      setControlsVisible(true);
      clearHideTimer();
      emitProgress(video.currentTime, video.duration || 0, true);
    };
    const onTime = () => {
      if (!seekingRef.current) setCurrent(video.currentTime);
      syncBuffered();
      emitProgress(video.currentTime, video.duration || 0);
    };
    const onBuffer = () => syncBuffered();
    const onMeta = () => onLoadedMetadata();
    const onErr = () => setError("Playback failed. Try again.");
    const onEnd = () => {
      setPlaying(false);
      setControlsVisible(true);
      emitProgress(
        video.duration || video.currentTime,
        video.duration || 0,
        true,
      );
      onEnded?.();
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("progress", onBuffer);
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("error", onErr);
    video.addEventListener("ended", onEnd);

    return () => {
      // Stop audio immediately when the source effect tears down (episode change / leave).
      emitProgress(video.currentTime, video.duration || 0, true);
      video.pause();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("progress", onBuffer);
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("error", onErr);
      video.removeEventListener("ended", onEnd);
    };
  }, [src, autoPlay, scheduleHide, clearHideTimer, syncBuffered, onEnded]);

  /**
   * Next.js Cache Components keeps recently visited routes hidden via React
   * Activity (`display: none`) instead of always unmounting. Hidden <video>
   * elements keep playing audio — pause in useLayoutEffect cleanup (empty deps
   * so it runs on every Activity hide, not only src changes).
   * @see https://nextjs.org/docs/app/guides/preserving-ui-state
   */
  useLayoutEffect(() => {
    const video = videoRef.current;
    pageActiveRef.current = true;
    return () => {
      pageActiveRef.current = false;
      video?.pause();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
    };
  }, []);

  // Also stop audio when the browser tab/window is hidden (switch tab / app).
  useEffect(() => {
    function onVisibilityChange() {
      if (document.hidden) {
        pageActiveRef.current = false;
        videoRef.current?.pause();
      } else {
        pageActiveRef.current = true;
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => () => clearHideTimer(), [clearHideTimer]);

  async function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setError("Unable to start playback.");
      }
    } else {
      video.pause();
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  async function toggleFullscreen() {
    const shell = shellRef.current;
    if (!shell) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await shell.requestFullscreen();
    }
  }

  function seekToRatio(clientX: number, target: HTMLElement) {
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = target.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    video.currentTime = ratio * duration;
    setCurrent(video.currentTime);
  }

  function onSeekPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    seekingRef.current = true;
    seekToRatio(event.clientX, target);

    function onMove(e: PointerEvent) {
      seekToRatio(e.clientX, target);
    }
    function onUp() {
      seekingRef.current = false;
      target.releasePointerCapture(event.pointerId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      scheduleHide();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const progress = duration > 0 ? (current / duration) * 100 : 0;
  const bufferProgress = duration > 0 ? (buffered / duration) * 100 : 0;
  const isPortrait = orientation === "portrait";

  return (
    <div
      ref={shellRef}
      className={cn(
        "group relative flex items-center justify-center overflow-hidden bg-black",
        isFullscreen
          ? "h-full w-full"
          : isPortrait
            ? "aspect-[9/16] h-full w-full"
            : "aspect-video h-full w-full",
      )}
      onMouseMove={revealControls}
      onPointerDown={revealControls}
    >
      <video
        ref={videoRef}
        key={src}
        className={cn(
          "h-full w-full bg-black",
          isPortrait ? "object-cover" : "object-contain",
        )}
        src={src}
        poster={poster}
        playsInline
        preload="auto"
        aria-label={title}
      />

      {!ready && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <span className="size-10 animate-spin rounded-full border-2 border-white/25 border-t-[var(--brand-primary)]" />
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 px-6 text-center">
          <p className="text-sm text-white/85">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              videoRef.current?.load();
              void videoRef.current?.play();
            }}
            className="rounded-full px-4 py-2 text-xs font-bold tracking-wider text-white uppercase"
            style={{ backgroundColor: "var(--brand-primary)" }}
          >
            Retry
          </button>
        </div>
      )}

      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => void togglePlay()}
        className={cn(
          "absolute inset-0 z-[1]",
          controlsVisible ? "cursor-pointer" : "cursor-none",
        )}
      />

      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pt-16 pb-3 transition-opacity duration-300 sm:px-4 sm:pb-4",
          controlsVisible ? "opacity-100" : "opacity-0",
        )}
      >
        <div
          className="pointer-events-auto mb-3 h-1.5 cursor-pointer rounded-full bg-white/20"
          onPointerDown={onSeekPointerDown}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={Math.floor(current)}
        >
          <div className="relative h-full overflow-hidden rounded-full">
            <div
              className="absolute inset-y-0 left-0 bg-white/30"
              style={{ width: `${bufferProgress}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full"
              style={{
                width: `${progress}%`,
                backgroundColor: "var(--brand-primary)",
              }}
            />
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 text-white sm:gap-3">
          <button
            type="button"
            onClick={() => void togglePlay()}
            className="flex size-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? (
              <Pause className="size-4 fill-current" />
            ) : (
              <Play className="size-4 fill-current" />
            )}
          </button>

          {hasNext && (
            <button
              type="button"
              onClick={onNext}
              className="flex size-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label="Next episode"
            >
              <SkipForward className="size-4 fill-current" />
            </button>
          )}

          <p className="font-mono text-[11px] tracking-wide text-white/85 tabular-nums sm:text-xs">
            {formatTime(current)} / {formatTime(duration)}
          </p>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="hidden rounded-md bg-white/10 px-2 py-1 font-mono text-[10px] tracking-wider text-white/80 uppercase sm:inline">
              Auto
            </span>
            <button
              type="button"
              onClick={toggleMute}
              className="flex size-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? (
                <VolumeX className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="flex size-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? (
                <Minimize className="size-4" />
              ) : (
                <Maximize className="size-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
