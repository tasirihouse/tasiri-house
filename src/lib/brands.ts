import type { BrandSlug, HeroSlide } from "@/lib/landing-content";
import {
  continueWatching,
  heroSlides,
  liveChannels,
  trending,
} from "@/lib/landing-content";
import {
  getBrandWatchTitles,
  titleHref,
  watchHref,
} from "@/lib/player-content";

export { getBrandWatchTitles, titleHref, watchHref };

export type BrandScheduleSlot = {
  id: string;
  time: string;
  title: string;
  channel: string;
  genre: string;
  isLive?: boolean;
};

export type BrandTheme = {
  slug: BrandSlug;
  mode: "light" | "dark";
  name: string;
  shortName: string;
  wordmark: string;
  /** Transparent brand mark for headers and chrome. */
  logo: string;
  stationLabel: string;
  editionBadge: string;
  tagline: string;
  description: string;
  primary: string;
  primaryHover: string;
  secondary: string;
  accent: string;
  soft: string;
  canvas: string;
  surface: string;
  card: string;
  cardAlt: string;
  ink: string;
  muted: string;
  border: string;
  ctaBg: string;
  ctaInk: string;
  sister: BrandSlug;
  schedule: readonly BrandScheduleSlot[];
  nav: readonly { label: string; href: string; matchExact?: boolean }[];
};

export const brandThemes: Record<BrandSlug, BrandTheme> = {
  eko: {
    slug: "eko",
    mode: "light",
    name: "EKO TV",
    shortName: "EKO",
    wordmark: "EKO TV",
    logo: "/media/brands/eko-logo.png",
    stationLabel: "CH 01 · LAGOS",
    editionBadge: "Daylight Journal",
    tagline: "Stories rooted in Lagos and beyond.",
    description:
      "Ceremony, family epics, and West African cinema — presented in crisp daylight.",
    primary: "#145343",
    primaryHover: "#0e3f32",
    secondary: "#b57c24",
    accent: "#d9e8e3",
    soft: "#eaf2ef",
    canvas: "#ffffff",
    surface: "#ffffff",
    card: "#ffffff",
    cardAlt: "#f4f1ea",
    ink: "#141413",
    muted: "#65615a",
    border: "#e4e0d8",
    ctaBg: "#145343",
    ctaInk: "#ffffff",
    sister: "city",
    schedule: [
      {
        id: "eko-sched-1",
        time: "ON AIR",
        title: "Evening Lagos Bulletin",
        channel: "EKO",
        genre: "News & Culture",
        isLive: true,
      },
      {
        id: "eko-sched-2",
        time: "19:30",
        title: "AJÉ — Director's Encore",
        channel: "EKO",
        genre: "Royal Drama",
      },
      {
        id: "eko-sched-3",
        time: "21:00",
        title: "West African Craft & Guilds",
        channel: "EKO",
        genre: "Documentary",
      },
    ],
    nav: [
      { label: "Videos", href: "/eko", matchExact: true },
      { label: "Continue Watching", href: "/eko#continue-watching" },
      { label: "My Library", href: "/library" },
    ],
  },
  city: {
    slug: "city",
    mode: "dark",
    name: "The City TV",
    shortName: "CITY",
    wordmark: "THE CITY TV",
    logo: "/media/brands/city-mark.png",
    stationLabel: "CH 02 · METROPOLIS",
    editionBadge: "Cinema Dark",
    tagline: "Urban culture, nightlife and city life.",
    description:
      "Mainland stories, Victoria Island dealmakers, and studio sessions after midnight.",
    primary: "#6e94b8",
    primaryHover: "#597fa3",
    secondary: "#c99c58",
    accent: "#d7e4f2",
    soft: "#1d232a",
    canvas: "#111110",
    surface: "#111110",
    card: "#181816",
    cardAlt: "#1c1c1a",
    ink: "#f2efe9",
    muted: "#9c978e",
    border: "#292825",
    ctaBg: "#f2efe9",
    ctaInk: "#111110",
    sister: "eko",
    schedule: [
      {
        id: "city-sched-1",
        time: "ON AIR",
        title: "Afrobeats Studio Sessions",
        channel: "The City",
        genre: "Music Live",
        isLive: true,
      },
      {
        id: "city-sched-2",
        time: "20:00",
        title: "Maritime & Market Report",
        channel: "The City",
        genre: "City Desk",
      },
      {
        id: "city-sched-3",
        time: "22:30",
        title: "After Hours Roundtable",
        channel: "The City",
        genre: "Talk Late",
      },
    ],
    nav: [
      { label: "Videos", href: "/city", matchExact: true },
      { label: "Continue Watching", href: "/city#continue-watching" },
      { label: "My Library", href: "/library" },
    ],
  },
};

export const brandSlugs = Object.keys(brandThemes) as BrandSlug[];

export function isBrandSlug(value: string): value is BrandSlug {
  return value === "eko" || value === "city";
}

export function getBrandTheme(slug: BrandSlug): BrandTheme {
  return brandThemes[slug];
}

export function getBrandHeroSlides(slug: BrandSlug): HeroSlide[] {
  const slides = heroSlides.filter((slide) => slide.brandSlug === slug);
  return slides.length > 0 ? slides : heroSlides;
}

export function getBrandContinueWatching(slug: BrandSlug) {
  return continueWatching.filter((item) => item.brand === slug);
}

/** Brand station catalogue — only this TV’s titles (no sister / “both”). */
export function getBrandTrending(slug: BrandSlug) {
  return trending.filter((item) => item.brand === slug);
}

export function getBrandLiveChannels(slug: BrandSlug) {
  return liveChannels.filter((channel) => channel.brand === slug);
}

export function brandHref(slug: BrandSlug) {
  return `/${slug}` as const;
}
