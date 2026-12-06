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

export const heroSlides: HeroSlide[] = [
  {
    id: "hero-aje",
    brand: "EKO TV ORIGINAL",
    brandSlug: "eko",
    title: "AJÉ",
    tagline: "Power. Tradition. Betrayal.",
    description:
      "A riveting drama of ambition, family and a secret that could destroy a kingdom.",
    meta: "2026 · Drama · 8 Episodes · 4K HDR",
    cast: "Bimbo Ademoye, Femi Branch, Kehinde Bankole",
    image: "/media/landing/hero-aje.jpg",
    imageAlt: "AJÉ — EKO TV Original featuring regal West African ceremony",
    href: "/eko/title/aje",
  },
  {
    id: "hero-lagos-life",
    brand: "CITY TV ORIGINAL",
    brandSlug: "city",
    title: "LAGOS LIFE",
    tagline: "Ikoyi Nights. Waterfront Deals.",
    description:
      "Inside the fast-paced world of Victoria Island dealmakers, studio founders, and late-night ambition.",
    meta: "2026 · Thriller · Season 2 · 4K UHD",
    cast: "Tobi Bakre, Toni Tones, Deyemi Okanlawon",
    image: "/media/landing/continue-2.jpg",
    imageAlt: "Lagos Life — City TV Original series",
    href: "/city/title/lagos-life",
  },
  {
    id: "hero-festival-rivers",
    brand: "EKO DOCUMENTARY",
    brandSlug: "eko",
    title: "CROWN OF DUST",
    tagline: "Guilds. Archives. Living memory.",
    description:
      "A documentary series restoring oral histories and century-old royal guilds across West Africa — filmed like an exhibition, told like a ledger.",
    meta: "2025 · Documentary · 8 Episodes · 4K HDR",
    cast: "Archival restoration · Oral history ensemble",
    image: "/media/landing/hero-eyo-festival.jpg",
    imageAlt: "Crown of Dust — EKO TV cultural documentary",
    href: "/eko/title/crown-of-dust",
  },
  {
    id: "hero-sound-island",
    brand: "CITY DOCUMENTARY",
    brandSlug: "city",
    title: "SOUND OF THE ISLAND",
    tagline: "One stage. Lagos to the world.",
    description:
      "An intimate studio documentary capturing the producers, brass sections, and midnight sessions shaping contemporary West African sound.",
    meta: "2026 · Music Documentary · 1h 54m · 4K HDR",
    cast: "Live from Lagos Mainland & Victoria Island",
    image: "/media/landing/live-1.jpg",
    imageAlt: "Sound of the Island — City TV music documentary",
    href: "/city/title/sound-of-the-island",
  },
  {
    id: "hero-other-side",
    brand: "EKO TV DRAMA",
    brandSlug: "eko",
    title: "THE OTHER SIDE",
    tagline: "Every palace keeps its ledger.",
    description:
      "When an ancient succession ritual collides with modern politics, three siblings must choose between loyalty and survival.",
    meta: "2025 · Period Drama · 10 Episodes · 4K HDR",
    cast: "Shaffy Bello, Lateef Adedimeji, Sola Sobowale",
    image: "/media/landing/continue-3.jpg",
    imageAlt: "The Other Side — EKO TV historical drama",
    href: "/eko/title/the-other-side",
  },
  {
    id: "hero-neon-mainland",
    brand: "CITY TV DOCSERIES",
    brandSlug: "city",
    title: "NEON MAINLAND",
    tagline: "After midnight, the city rewrites itself.",
    description:
      "From Yaba tech hubs to Ikeja jazz lounges — a documentary portrait of the voices redefining Lagos nightlife.",
    meta: "2024 · Docuseries · 4 Episodes · 1080p",
    cast: "Mainland collectives · Late-night crews",
    image: "/media/landing/trend-5.jpg",
    imageAlt: "Neon Mainland — City TV nightlife documentary",
    href: "/city/title/neon-mainland",
  },
];

export const hero = heroSlides[0];

export const continueWatching: ContinueItem[] = [
  {
    id: "cw-1",
    title: "The Other Side",
    episode: "Episode 4: Whispers in the Palace Courtyard",
    remaining: "28m left",
    progress: 65,
    statusLabel: "Terracotta Cut",
    brand: "eko",
    seasonEpisode: "S1 E4",
    image: "/media/landing/continue-1.jpg",
  },
  {
    id: "cw-2",
    title: "Lagos Life",
    episode: "Season 2: Ikoyi Nights & Waterfront Deals",
    remaining: "42m left",
    progress: 45,
    statusLabel: "Metropolitan Stream",
    brand: "city",
    seasonEpisode: "S2 E2",
    image: "/media/landing/continue-2.jpg",
  },
  {
    id: "cw-3",
    title: "Campus Road",
    episode: "Episode 8: The Final Audition",
    remaining: "12m left",
    progress: 80,
    statusLabel: "Almost Finished",
    brand: "eko",
    seasonEpisode: "S1 E8",
    image: "/media/landing/continue-3.jpg",
  },
  {
    id: "cw-4",
    title: "The Deal",
    episode: "Corporate Espionage Thriller",
    remaining: "55m left",
    progress: 30,
    statusLabel: "Starting Up",
    brand: "city",
    seasonEpisode: "FEATURE",
    image: "/media/landing/continue-4.jpg",
  },
];

export const trending: TrendingItem[] = [
  {
    id: "t-1",
    rank: "01",
    categoryTag: "LAGOS HIGH DRAMA",
    title: "BIGGER DREAMS",
    genre: "Drama",
    meta: "2024",
    year: "2024",
    resolution: "4K UHD",
    badge: { label: "FREE", tone: "eko" },
    brand: "eko",
    image: "/media/landing/trend-1.jpg",
    synopsis:
      "Three young creatives risk everything to launch an independent fashion house in Surulere.",
  },
  {
    id: "t-2",
    rank: "02",
    categoryTag: "APAPA NOIR",
    title: "THE PORT",
    genre: "Thriller",
    meta: "1h 48m",
    year: "2025",
    resolution: "4K HDR",
    badge: { label: "₦2,500", tone: "neutral" },
    brand: "both",
    image: "/media/landing/trend-2.jpg",
    synopsis:
      "A customs auditor uncovers a shipping manifest that ties dockside syndicates to city hall.",
  },
  {
    id: "t-3",
    categoryTag: "FAMILY COMEDY",
    rank: "03",
    title: "MAMA GOES ONLINE",
    genre: "Comedy",
    meta: "6 Eps",
    year: "2025",
    resolution: "1080p",
    badge: { label: "CITY EXCLUSIVE", tone: "city" },
    brand: "city",
    image: "/media/landing/trend-3.jpg",
    synopsis:
      "A retired school principal accidentally goes viral reviewing Lagos jollof spots from her kitchen.",
  },
  {
    id: "t-4",
    rank: "04",
    categoryTag: "STREET CRIME",
    title: "AREA BOYS",
    genre: "Action • Crime",
    meta: "2025",
    year: "2025",
    resolution: "4K HDR",
    badge: { label: "ORIGINAL", tone: "eko" },
    brand: "eko",
    image: "/media/landing/trend-4.jpg",
    synopsis:
      "Childhood friends on opposite sides of the Third Mainland Bridge navigate loyalty and debt.",
  },
  {
    id: "t-5",
    rank: "05",
    categoryTag: "SUPERNATURAL",
    title: "THE RETURN",
    genre: "Mystery",
    meta: "2h 05m",
    year: "2025",
    resolution: "4K UHD",
    badge: { label: "FREE", tone: "eko" },
    brand: "both",
    image: "/media/landing/trend-5.jpg",
    synopsis:
      "After twenty years abroad, a historian returns to Badagry and wakes an old coastal legend.",
  },
  {
    id: "t-6",
    rank: "06",
    categoryTag: "CULTURAL DOC",
    title: "CROWN OF DUST",
    genre: "Documentary",
    meta: "8 Eps",
    year: "2025",
    resolution: "4K UHD",
    badge: { label: "ORIGINAL", tone: "eko" },
    brand: "eko",
    image: "/media/landing/continue-1.jpg",
    synopsis:
      "Archival restoration and oral histories tracing century-old royal guilds across West Africa.",
  },
  {
    id: "t-7",
    rank: "07",
    categoryTag: "CITY NIGHTS",
    title: "NEON MAINLAND",
    genre: "Docuseries",
    meta: "4 Eps",
    year: "2024",
    resolution: "1080p",
    badge: { label: "CITY EXCLUSIVE", tone: "city" },
    brand: "city",
    image: "/media/landing/continue-2.jpg",
    synopsis:
      "From Yaba tech hubs to Ikeja jazz lounges, meet the voices redefining nightlife after midnight.",
  },
  {
    id: "t-8",
    rank: "08",
    categoryTag: "STAGE & SCREEN",
    title: "SÀÁRÈ",
    genre: "Drama",
    meta: "7 Eps",
    year: "2025",
    resolution: "4K HDR",
    badge: { label: "FREE", tone: "eko" },
    brand: "eko",
    image: "/media/landing/continue-3.jpg",
    synopsis:
      "A travelling percussion troupe fights to keep their ancestral drum ensemble alive.",
  },
];

export const liveChannels: LiveChannel[] = [
  {
    id: "live-1",
    name: "EKO One",
    label: "News & Culture",
    program: "Evening Lagos Bulletin",
    brand: "eko",
    image: "/media/landing/live-1.jpg",
  },
  {
    id: "live-2",
    name: "City Pulse",
    label: "Music Live",
    program: "Afrobeats Studio Sessions",
    brand: "city",
    image: "/media/landing/live-2.jpg",
  },
  {
    id: "live-3",
    name: "Harbour 24",
    label: "City Desk",
    program: "Maritime & Market Report",
    brand: "city",
    image: "/media/landing/live-3.jpg",
  },
  {
    id: "live-4",
    name: "Ajé Stage",
    label: "Drama Replay",
    program: "AJÉ — Directors Cut",
    brand: "eko",
    image: "/media/landing/continue-3.jpg",
  },
  {
    id: "live-5",
    name: "Mainland Docs",
    label: "Documentary",
    program: "West African Craft & Guilds",
    brand: "eko",
    image: "/media/landing/continue-1.jpg",
  },
  {
    id: "live-6",
    name: "Island Sport",
    label: "Highlights",
    program: "Lagos Regatta & Athletics",
    brand: "city",
    image: "/media/landing/trend-2.jpg",
  },
  {
    id: "live-7",
    name: "Nightline",
    label: "Talk Late",
    program: "After Hours Roundtable",
    brand: "city",
    image: "/media/landing/trend-5.jpg",
  },
];
