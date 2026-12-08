export type BrandSlug = "eko" | "city";

export type HeroSlide = {
  id: string;
  brand: string;
  brandSlug: BrandSlug;
  title: string;
  tagline: string;
  description: string;
  meta: string;
  cast: string;
  image: string;
  imageAlt: string;
  href: string;
};

export type ContinueItem = {
  id: string;
  title: string;
  episode: string;
  remaining: string;
  progress: number;
  statusLabel: string;
  brand: BrandSlug;
  seasonEpisode: string;
  image: string;
};

export type TrendingItem = {
  id: string;
  rank: string;
  categoryTag: string;
  title: string;
  genre: string;
  meta: string;
  year: string;
  resolution: string;
  badge: { label: string; tone: "eko" | "city" | "neutral" };
  brand: BrandSlug | "both";
  image: string;
  synopsis: string;
  /** Set when the card comes from the catalogue, so the rail does not look the title up again. */
  href?: string;
  slug?: string;
  homeBrand?: BrandSlug;
  likesLabel?: string;
  viewsLabel?: string;
};

export type LiveChannel = {
  id: string;
  name: string;
  label: string;
  program: string;
  brand: BrandSlug;
  image: string;
};

export const mobileCategories = [
  { label: "All", href: "/" },
  { label: "EKO TV", href: "/eko" },
  { label: "City TV", href: "/city" },
  { label: "Originals", href: "/#trending" },
  { label: "Series", href: "/#continue-watching" },
  { label: "My Library", href: "/library" },
] as const;

/** Filled from CMS homepage placements — keep empty until real titles ship. */
export const heroSlides: HeroSlide[] = [];

/** Filled from viewer progress later — keep empty until real watch history ships. */
export const continueWatching: ContinueItem[] = [];

/** Filled from CMS trending placements — keep empty until real titles ship. */
export const trending: TrendingItem[] = [];

/** Real station shells (logos only). Programs come from CMS / ops later. */
export const liveChannels: LiveChannel[] = [
  {
    id: "live-eko",
    name: "EKO",
    label: "EKO TV",
    program: "On air",
    brand: "eko",
    image: "/media/brands/eko-logo.png",
  },
  {
    id: "live-city",
    name: "The City",
    label: "City TV",
    program: "On air",
    brand: "city",
    image: "/media/brands/city-logo.png",
  },
];
