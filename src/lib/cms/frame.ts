export type CmsFrame = "PORTRAIT" | "LANDSCAPE";

/** Tailwind aspect class for catalogue frame (9:16 vs 16:9). */
export function frameAspectClass(orientation: CmsFrame | null | undefined) {
  return orientation === "PORTRAIT" ? "aspect-[9/16]" : "aspect-video";
}

export function frameMaxWidthClass(orientation: CmsFrame | null | undefined) {
  return orientation === "PORTRAIT"
    ? "max-w-[240px] sm:max-w-[280px]"
    : "w-full";
}
