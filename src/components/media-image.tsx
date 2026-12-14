import Image, { type ImageProps } from "next/image";

function isRemoteSrc(src: ImageProps["src"]) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function isProxiedSrc(src: ImageProps["src"]) {
  return typeof src === "string" && src.startsWith("/api/");
}

/**
 * Catalogue / CDN posters already sit on Bunny. Routing them through
 * `/_next/image` often 504s on slow pulls (optimizer aborts at 7s).
 */
export function MediaImage({ unoptimized, alt = "", ...props }: ImageProps) {
  return (
    <Image
      {...props}
      alt={alt}
      unoptimized={
        unoptimized ?? (isRemoteSrc(props.src) || isProxiedSrc(props.src))
      }
    />
  );
}
