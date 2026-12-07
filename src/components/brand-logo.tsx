import Image from "next/image";
import type { BrandTheme } from "@/lib/brands";
import { cn } from "@/lib/utils";

export function BrandLogo({
  brand,
  className,
  priority = false,
}: {
  brand: Pick<BrandTheme, "slug" | "name" | "logo">;
  className?: string;
  priority?: boolean;
}) {
  const isCity = brand.slug === "city";

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center",
        isCity
          ? "h-9 w-[4.75rem] sm:h-10 sm:w-[5.5rem]"
          : "h-7 w-[5.25rem] sm:h-8 sm:w-24",
        className,
      )}
    >
      <Image
        src={brand.logo}
        alt={brand.name}
        fill
        priority={priority}
        className="object-contain object-left"
        sizes="120px"
      />
    </span>
  );
}
