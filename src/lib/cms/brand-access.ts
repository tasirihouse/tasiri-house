export type CmsBrandRecord = {
  id: string;
  slug: string;
  name: string;
};

export type CmsBrandOption = {
  slug: string;
  label: string;
};

export type CmsBrandAccess = {
  locked: boolean;
  defaultScope: string;
  options: CmsBrandOption[];
};

/**
 * Global grants (brandId null) may switch every station, including All.
 * One station locks the switcher. Several stations can switch among those
 * stations only — All stays reserved for a platform-wide grant.
 */
export function brandAccess(
  grants: readonly { brandId: string | null }[],
  brands: readonly CmsBrandRecord[],
): CmsBrandAccess {
  const global = grants.some((grant) => grant.brandId === null);
  const stationOptions = brands.map((brand) => ({
    slug: brand.slug,
    label: brand.name,
  }));

  if (global || grants.length === 0) {
    return {
      locked: false,
      defaultScope: "all",
      options: [{ slug: "all", label: "All brands" }, ...stationOptions],
    };
  }

  const brandIds = new Set(
    grants
      .map((grant) => grant.brandId)
      .filter((brandId): brandId is string => brandId !== null),
  );
  const allowed = brands.filter((brand) => brandIds.has(brand.id));

  if (allowed.length === 0) {
    return {
      locked: true,
      defaultScope: "all",
      options: [{ slug: "all", label: "All brands" }],
    };
  }

  if (allowed.length === 1) {
    const only = allowed[0];
    return {
      locked: true,
      defaultScope: only.slug,
      options: [{ slug: only.slug, label: only.name }],
    };
  }

  return {
    locked: false,
    defaultScope: allowed[0].slug,
    options: allowed.map((brand) => ({ slug: brand.slug, label: brand.name })),
  };
}

export function scopeBrandId(
  scope: string,
  brands: readonly CmsBrandRecord[],
): string | null {
  if (scope === "all") return null;
  return brands.find((brand) => brand.slug === scope)?.id ?? null;
}
