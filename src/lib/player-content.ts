import type { BrandSlug } from "@/lib/landing-content";

export type VideoOrientation = "portrait" | "landscape";
export type TitleKind = "series" | "single";
export type ContentCategory =
  | "Drama"
  | "Thriller"
  | "Comedy"
  | "Documentary"
  | "Action"
  | "Mystery"
  | "Music"
  | "Romance";

export type WatchEpisode = {
  id: string;
  number: number;
  title: string;
  plot: string;
  durationLabel: string;
  locked: boolean;
  /** Direct MP4 for fast progressive playback */
  src: string;
  poster: string;
  /** Bunny Stream video guid. The watch page signs an embed URL for it. */
  bunnyVideoId?: string;
  /** Request-time signed player URL. Never stored in the catalogue. */
  embedUrl?: string;
};

export type WatchTitle = {
  id: string;
  slug: string;
  brand: BrandSlug;
  kind: TitleKind;
  orientation: VideoOrientation;
  category: ContentCategory;
  title: string;
  tagline: string;
  synopsis: string;
  tags: string[];
  viewsLabel: string;
  likesLabel: string;
  savesLabel: string;
  badge?: string;
  ageLabel?: string;
  year: string;
  poster: string;
  freeThrough: number;
  episodeCount: number;
  episodes: WatchEpisode[];
};

/** Local progressive shorts for instant demo playback (swap for CDN/HLS later) */
const SAMPLE = {
  a: "/media/samples/short-1.mp4",
  b: "/media/samples/short-2.mp4",
  c: "/media/samples/short-3.mp4",
  d: "/media/samples/short-4.mp4",
  e: "/media/samples/short-5.mp4",
  f: "/media/samples/short-6.mp4",
  g: "/media/samples/landscape-a.mp4",
  h: "/media/samples/landscape-b.mp4",
  i: "/media/samples/landscape-c.mp4",
} as const;

const SAMPLE_POOL = Object.values(SAMPLE);

function episodeSrc(index: number) {
  return SAMPLE_POOL[index % SAMPLE_POOL.length]!;
}

function buildEpisodes(options: {
  count: number;
  freeThrough: number;
  poster: string;
  title: string;
  plots: string[];
}): WatchEpisode[] {
  const { count, freeThrough, poster, title, plots } = options;
  return Array.from({ length: count }, (_, i) => {
    const number = i + 1;
    const plot =
      plots[i % plots.length] ??
      `${title} continues as alliances shift and secrets surface.`;
    return {
      id: `ep-${number}`,
      number,
      title: plot.split(/[.!?]/)[0]?.slice(0, 42) || `Episode ${number}`,
      plot,
      durationLabel:
        number % 3 === 0 ? "03:12" : number % 2 === 0 ? "02:48" : "02:19",
      locked: number > freeThrough,
      src: episodeSrc(i),
      poster,
    };
  });
}

function featureEpisode(options: {
  plot: string;
  durationLabel: string;
  poster: string;
  src: string;
  bunnyVideoId?: string;
}): WatchEpisode[] {
  return [
    {
      id: "ep-1",
      number: 1,
      title: "Feature",
      plot: options.plot,
      durationLabel: options.durationLabel,
      locked: false,
      src: options.src,
      poster: options.poster,
      bunnyVideoId: options.bunnyVideoId,
    },
  ];
}

export const contentCategories: ContentCategory[] = [
  "Drama",
  "Thriller",
  "Comedy",
  "Documentary",
  "Action",
  "Mystery",
  "Music",
  "Romance",
];

export const watchTitles: WatchTitle[] = [
  {
    id: "aje",
    slug: "aje",
    brand: "eko",
    kind: "series",
    orientation: "portrait",
    category: "Drama",
    title: "AJÉ",
    tagline: "Power. Tradition. Betrayal.",
    synopsis:
      "A riveting drama of ambition, family and a secret that could destroy a kingdom. Each episode tightens the succession ledger as rival guild houses compete for the crown.",
    tags: ["Drama", "Royalty", "Betrayal", "Lagos", "All Ages"],
    viewsLabel: "12.4M",
    likesLabel: "12.4k",
    savesLabel: "48.2k",
    badge: "ORIGINAL",
    ageLabel: "All Ages",
    year: "2026",
    poster: "/media/landing/hero-aje.jpg",
    freeThrough: 12,
    episodeCount: 48,
    episodes: buildEpisodes({
      count: 48,
      freeThrough: 12,
      poster: "/media/landing/hero-aje.jpg",
      title: "AJÉ",
      plots: [
        "A coronation rehearsal is interrupted when the king's ledger goes missing.",
        "The queen mother brokers a fragile truce between rival guild houses.",
        "A courier delivers a sealed decree that rewrites the succession line.",
        "Whispers in the courtyard force three siblings to choose sides.",
      ],
    }),
  },
  {
    id: "the-other-side",
    slug: "the-other-side",
    brand: "eko",
    kind: "series",
    orientation: "portrait",
    category: "Drama",
    title: "The Other Side",
    tagline: "Every palace keeps its ledger.",
    synopsis:
      "When an ancient succession ritual collides with modern politics, three siblings must choose between loyalty and survival inside a palace that never forgets.",
    tags: ["Period", "Family", "Politics", "Ritual"],
    viewsLabel: "8.1M",
    likesLabel: "9.1k",
    savesLabel: "31.6k",
    badge: "DRAMA",
    ageLabel: "16+",
    year: "2025",
    poster: "/media/landing/continue-1.jpg",
    freeThrough: 8,
    episodeCount: 36,
    episodes: buildEpisodes({
      count: 36,
      freeThrough: 8,
      poster: "/media/landing/continue-1.jpg",
      title: "The Other Side",
      plots: [
        "Whispers in the palace courtyard expose a forged bloodline claim.",
        "A midnight council votes to reopen the ancestral vault.",
        "An exile returns with proof the ritual was rewritten decades ago.",
      ],
    }),
  },
  {
    id: "crown-of-dust",
    slug: "crown-of-dust",
    brand: "eko",
    kind: "series",
    orientation: "landscape",
    category: "Documentary",
    title: "Crown of Dust",
    tagline: "Guilds. Archives. Living memory.",
    synopsis:
      "A documentary series restoring oral histories and century-old royal guilds across West Africa — filmed like an exhibition, told like a ledger.",
    tags: ["Documentary", "History", "Guilds", "Archive"],
    viewsLabel: "3.2M",
    likesLabel: "6.8k",
    savesLabel: "22.4k",
    badge: "ORIGINAL",
    ageLabel: "All Ages",
    year: "2025",
    poster: "/media/landing/hero-eyo-festival.jpg",
    freeThrough: 4,
    episodeCount: 8,
    episodes: buildEpisodes({
      count: 8,
      freeThrough: 4,
      poster: "/media/landing/hero-eyo-festival.jpg",
      title: "Crown of Dust",
      plots: [
        "Archivists reopen a sealed guild chest last inventoried in 1921.",
        "An oral historian reconstructs a lost coronation chant.",
        "Craftsmen restore bronze weights that once governed market trust.",
      ],
    }),
  },
  {
    id: "bigger-dreams",
    slug: "bigger-dreams",
    brand: "eko",
    kind: "series",
    orientation: "portrait",
    category: "Drama",
    title: "Bigger Dreams",
    tagline: "Three creatives. One fashion house.",
    synopsis:
      "Three young creatives risk everything to launch an independent fashion house in Surulere — and learn how quickly friendship frays under rent, rivalry, and runway deadlines.",
    tags: ["Drama", "Fashion", "Friendship", "Surulere"],
    viewsLabel: "5.6M",
    likesLabel: "4.9k",
    savesLabel: "18.7k",
    badge: "FREE",
    ageLabel: "13+",
    year: "2024",
    poster: "/media/landing/trend-1.jpg",
    freeThrough: 6,
    episodeCount: 24,
    episodes: buildEpisodes({
      count: 24,
      freeThrough: 6,
      poster: "/media/landing/trend-1.jpg",
      title: "Bigger Dreams",
      plots: [
        "A runway sample disappears the night before investor fittings.",
        "Rent doubles and the atelier has forty-eight hours to decide.",
        "A rival label offers one designer a deal that would break the trio.",
      ],
    }),
  },
  {
    id: "campus-road",
    slug: "campus-road",
    brand: "eko",
    kind: "series",
    orientation: "portrait",
    category: "Drama",
    title: "Campus Road",
    tagline: "Auditions, ambition, and one last chance.",
    synopsis:
      "A campus drama following performers racing toward a final audition that could rewrite their futures — and end friendships that got them this far.",
    tags: ["Campus", "Drama", "Music", "Youth"],
    viewsLabel: "4.4M",
    likesLabel: "7.2k",
    savesLabel: "26.1k",
    badge: "SERIES",
    ageLabel: "13+",
    year: "2025",
    poster: "/media/landing/continue-3.jpg",
    freeThrough: 10,
    episodeCount: 20,
    episodes: buildEpisodes({
      count: 20,
      freeThrough: 10,
      poster: "/media/landing/continue-3.jpg",
      title: "Campus Road",
      plots: [
        "The final audition list leaks before the board has voted.",
        "A scholarship sponsor demands a performance rewrite overnight.",
        "Two leads rehearse a duet that might cost them both the lead role.",
      ],
    }),
  },
  {
    id: "area-boys",
    slug: "area-boys",
    brand: "eko",
    kind: "series",
    orientation: "portrait",
    category: "Action",
    title: "Area Boys",
    tagline: "Loyalty has a toll on the Third Mainland.",
    synopsis:
      "Childhood friends on opposite sides of the Third Mainland Bridge navigate loyalty, debt, and a city that only pays those who collect.",
    tags: ["Action", "Crime", "Lagos", "Street"],
    viewsLabel: "6.9M",
    likesLabel: "11.2k",
    savesLabel: "33.8k",
    badge: "ORIGINAL",
    ageLabel: "18+",
    year: "2025",
    poster: "/media/landing/trend-4.jpg",
    freeThrough: 5,
    episodeCount: 28,
    episodes: buildEpisodes({
      count: 28,
      freeThrough: 5,
      poster: "/media/landing/trend-4.jpg",
      title: "Area Boys",
      plots: [
        "A bridge checkpoint goes dark and both crews claim the same debt.",
        "An old mentor returns with a list that could end the feud — or start a war.",
        "Someone sells the week's collection route to the wrong side.",
      ],
    }),
  },
  {
    id: "the-return",
    slug: "the-return",
    brand: "eko",
    kind: "single",
    orientation: "landscape",
    category: "Mystery",
    title: "The Return",
    tagline: "Badagry never forgot her name.",
    synopsis:
      "After twenty years abroad, a historian returns to Badagry and wakes an old coastal legend that was never meant to be catalogued.",
    tags: ["Mystery", "Supernatural", "Feature", "Coast"],
    viewsLabel: "2.8M",
    likesLabel: "5.4k",
    savesLabel: "14.1k",
    badge: "FREE",
    ageLabel: "16+",
    year: "2025",
    poster: "/media/landing/trend-5.jpg",
    freeThrough: 1,
    episodeCount: 1,
    episodes: featureEpisode({
      plot: "A coastal archive opens a sealed crate and the town remembers what it buried.",
      durationLabel: "2:05:00",
      poster: "/media/landing/trend-5.jpg",
      src: SAMPLE.e,
      bunnyVideoId: "aaae2f5a-d289-4ea5-b3e8-a10b18bef2ac",
    }),
  },
  {
    id: "saare",
    slug: "saare",
    brand: "eko",
    kind: "series",
    orientation: "portrait",
    category: "Drama",
    title: "Sàáré",
    tagline: "Keep the drums alive.",
    synopsis:
      "A travelling percussion troupe fights to keep their ancestral drum ensemble alive as venues close and younger players chase brighter stages.",
    tags: ["Drama", "Music", "Stage", "Heritage"],
    viewsLabel: "1.9M",
    likesLabel: "3.7k",
    savesLabel: "12.5k",
    badge: "FREE",
    ageLabel: "All Ages",
    year: "2025",
    poster: "/media/landing/continue-3.jpg",
    freeThrough: 7,
    episodeCount: 14,
    episodes: buildEpisodes({
      count: 14,
      freeThrough: 7,
      poster: "/media/landing/continue-3.jpg",
      title: "Sàáré",
      plots: [
        "The lead drummer vanishes before a festival that funds the troupe for a year.",
        "A corporate sponsor wants the ensemble to drop the ancestral opening.",
        "Two apprentices compete for a seat that only opens once a decade.",
      ],
    }),
  },
  {
    id: "lagos-life",
    slug: "lagos-life",
    brand: "city",
    kind: "series",
    orientation: "landscape",
    category: "Thriller",
    title: "Lagos Life",
    tagline: "Ikoyi Nights. Waterfront Deals.",
    synopsis:
      "Inside the fast-paced world of Victoria Island dealmakers, studio founders, and late-night ambition — where every handshake hides a second ledger.",
    tags: ["Thriller", "Business", "Ikoyi", "Nightlife"],
    viewsLabel: "18.6M",
    likesLabel: "15.3k",
    savesLabel: "52.9k",
    badge: "ORIGINAL",
    ageLabel: "16+",
    year: "2026",
    poster: "/media/landing/continue-2.jpg",
    freeThrough: 5,
    episodeCount: 32,
    episodes: buildEpisodes({
      count: 32,
      freeThrough: 5,
      poster: "/media/landing/continue-2.jpg",
      title: "Lagos Life",
      plots: [
        "A waterfront closing collapses when a silent partner resurfaces.",
        "Studio founders discover their seed round was never cleared.",
        "An Ikoyi dinner becomes a negotiation for the city's skyline.",
      ],
    }),
  },
  {
    id: "neon-mainland",
    slug: "neon-mainland",
    brand: "city",
    kind: "series",
    orientation: "portrait",
    category: "Documentary",
    title: "Neon Mainland",
    tagline: "After midnight, the city rewrites itself.",
    synopsis:
      "From Yaba tech hubs to Ikeja jazz lounges — a documentary portrait of the voices redefining Lagos nightlife after the licenses expire.",
    tags: ["Docuseries", "Nightlife", "Music", "Mainland"],
    viewsLabel: "7.1M",
    likesLabel: "8.4k",
    savesLabel: "29.5k",
    badge: "CITY EXCLUSIVE",
    ageLabel: "16+",
    year: "2024",
    poster: "/media/landing/trend-5.jpg",
    freeThrough: 2,
    episodeCount: 12,
    episodes: buildEpisodes({
      count: 12,
      freeThrough: 2,
      poster: "/media/landing/trend-5.jpg",
      title: "Neon Mainland",
      plots: [
        "A Yaba collective opens an after-hours lab for unfinished tracks.",
        "Ikeja jazz players rebuild a club that lost its license at dawn.",
        "A courier maps the city's secret stages in a single night.",
      ],
    }),
  },
  {
    id: "sound-of-the-island",
    slug: "sound-of-the-island",
    brand: "city",
    kind: "single",
    orientation: "landscape",
    category: "Music",
    title: "Sound of the Island",
    tagline: "One stage. Lagos to the world.",
    synopsis:
      "An intimate studio documentary capturing the producers, brass sections, and midnight sessions shaping contemporary West African sound.",
    tags: ["Music", "Documentary", "Feature", "Lagos"],
    viewsLabel: "9.4M",
    likesLabel: "11.0k",
    savesLabel: "40.2k",
    badge: "FEATURE",
    ageLabel: "All Ages",
    year: "2026",
    poster: "/media/landing/live-1.jpg",
    freeThrough: 1,
    episodeCount: 1,
    episodes: featureEpisode({
      plot: "Producers, brass sections, and midnight sessions shape a sound that leaves the island.",
      durationLabel: "1:54:00",
      poster: "/media/landing/live-1.jpg",
      src: SAMPLE.f,
    }),
  },
  {
    id: "the-deal",
    slug: "the-deal",
    brand: "city",
    kind: "single",
    orientation: "landscape",
    category: "Thriller",
    title: "The Deal",
    tagline: "Corporate espionage on Victoria Island.",
    synopsis:
      "A feature thriller about a deal that was never meant to close — and the analysts who uncover why a silent merger clause rewrites the city overnight.",
    tags: ["Thriller", "Feature", "Corporate", "VI"],
    viewsLabel: "4.2M",
    likesLabel: "5.6k",
    savesLabel: "19.8k",
    badge: "FEATURE",
    ageLabel: "16+",
    year: "2025",
    poster: "/media/landing/continue-4.jpg",
    freeThrough: 1,
    episodeCount: 1,
    episodes: featureEpisode({
      plot: "A silent merger clause turns an ordinary closing into a city-wide manhunt for a missing brief.",
      durationLabel: "1:48:00",
      poster: "/media/landing/continue-4.jpg",
      src: SAMPLE.d,
    }),
  },
  {
    id: "mama-goes-online",
    slug: "mama-goes-online",
    brand: "city",
    kind: "series",
    orientation: "portrait",
    category: "Comedy",
    title: "Mama Goes Online",
    tagline: "Jollof reviews. Accidental fame.",
    synopsis:
      "A retired school principal accidentally goes viral reviewing Lagos jollof spots from her kitchen — then learns what a brand deal actually costs a family.",
    tags: ["Comedy", "Family", "Food", "Viral"],
    viewsLabel: "22.8M",
    likesLabel: "21.7k",
    savesLabel: "67.3k",
    badge: "CITY EXCLUSIVE",
    ageLabel: "All Ages",
    year: "2025",
    poster: "/media/landing/trend-3.jpg",
    freeThrough: 6,
    episodeCount: 18,
    episodes: buildEpisodes({
      count: 18,
      freeThrough: 6,
      poster: "/media/landing/trend-3.jpg",
      title: "Mama Goes Online",
      plots: [
        "Mama's first livestream rates three jollof spots and breaks the kitchen Wi-Fi.",
        "A brand deal arrives with a contract she refuses to sign without her children.",
        "A rival food auntie challenges her to a mainland tasting duel.",
      ],
    }),
  },
  {
    id: "the-port",
    slug: "the-port",
    brand: "city",
    kind: "single",
    orientation: "landscape",
    category: "Thriller",
    title: "The Port",
    tagline: "Apapa never sleeps. Neither do its ledgers.",
    synopsis:
      "A customs auditor uncovers a shipping manifest that ties dockside syndicates to city hall — and learns how expensive one honest inventory can become.",
    tags: ["Thriller", "Noir", "Feature", "Apapa"],
    viewsLabel: "3.7M",
    likesLabel: "6.1k",
    savesLabel: "17.4k",
    badge: "₦2,500",
    ageLabel: "16+",
    year: "2025",
    poster: "/media/landing/trend-2.jpg",
    freeThrough: 1,
    episodeCount: 1,
    episodes: featureEpisode({
      plot: "A midnight container check reveals a manifest that should never have left the harbour office.",
      durationLabel: "1:48:00",
      poster: "/media/landing/trend-2.jpg",
      src: SAMPLE.c,
    }),
  },
];

const titleBySlug = new Map(watchTitles.map((title) => [title.slug, title]));

/** Map existing landing / station catalogue ids → watch slugs */
const catalogueAlias: Record<string, string> = {
  "hero-aje": "aje",
  aje: "aje",
  "hero-lagos-life": "lagos-life",
  "lagos-life": "lagos-life",
  "hero-festival-rivers": "crown-of-dust",
  "crown-of-dust": "crown-of-dust",
  "hero-sound-island": "sound-of-the-island",
  "sound-of-the-island": "sound-of-the-island",
  "hero-other-side": "the-other-side",
  "the-other-side": "the-other-side",
  "hero-neon-mainland": "neon-mainland",
  "neon-mainland": "neon-mainland",
  "cw-1": "the-other-side",
  "cw-2": "lagos-life",
  "cw-3": "campus-road",
  "cw-4": "the-deal",
  "t-1": "bigger-dreams",
  "bigger-dreams": "bigger-dreams",
  "t-2": "the-port",
  "the-port": "the-port",
  "t-3": "mama-goes-online",
  "mama-goes-online": "mama-goes-online",
  "t-4": "area-boys",
  "area-boys": "area-boys",
  "t-5": "the-return",
  "the-return": "the-return",
  "t-6": "crown-of-dust",
  "t-7": "neon-mainland",
  "t-8": "saare",
  saare: "saare",
};

export function resolveWatchSlug(idOrSlug: string): string | null {
  if (titleBySlug.has(idOrSlug)) return idOrSlug;
  return catalogueAlias[idOrSlug] ?? null;
}

export function getWatchTitle(slug: string): WatchTitle | undefined {
  const resolved = resolveWatchSlug(slug);
  return resolved ? titleBySlug.get(resolved) : undefined;
}

export function getBrandWatchTitles(brand: BrandSlug): WatchTitle[] {
  return watchTitles.filter((title) => title.brand === brand);
}

/**
 * Title-page recommendations: same-brand first, then sister-TV picks.
 * Brand station grids stay brand-only; cross-TV discovery lives here.
 */
export function getRelatedWatchTitles(
  brand: BrandSlug,
  current: WatchTitle,
  limit = 8,
): WatchTitle[] {
  const sister: BrandSlug = brand === "eko" ? "city" : "eko";

  const score = (item: WatchTitle) => {
    let value = 0;
    if (item.category === current.category) value += 3;
    value += item.tags.filter((tag) => current.tags.includes(tag)).length;
    if (item.brand === brand) value += 2;
    return value;
  };

  const sameBrand = getBrandWatchTitles(brand)
    .filter((item) => item.slug !== current.slug)
    .sort((a, b) => score(b) - score(a));

  const sisterBrand = getBrandWatchTitles(sister)
    .filter((item) => item.slug !== current.slug)
    .sort((a, b) => score(b) - score(a));

  const mixed: WatchTitle[] = [];
  const seen = new Set<string>();

  for (const item of [...sameBrand, ...sisterBrand]) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    mixed.push(item);
    if (mixed.length >= limit) break;
  }

  return mixed;
}

export function getTitlesByCategory(
  brand: BrandSlug,
  category: ContentCategory,
): WatchTitle[] {
  return getBrandWatchTitles(brand).filter(
    (title) => title.category === category,
  );
}

export function getWatchEpisode(
  title: WatchTitle,
  episodeNumber: number,
): WatchEpisode | undefined {
  return title.episodes.find((episode) => episode.number === episodeNumber);
}

export function titleHref(brand: BrandSlug, titleIdOrSlug: string) {
  const slug = resolveWatchSlug(titleIdOrSlug) ?? titleIdOrSlug;
  return `/${brand}/title/${slug}`;
}

export function watchHref(
  brand: BrandSlug,
  titleIdOrSlug: string,
  episode?: number,
) {
  const slug = resolveWatchSlug(titleIdOrSlug) ?? titleIdOrSlug;
  const base = `/${brand}/watch/${slug}`;
  if (episode && episode > 1) return `${base}?ep=${episode}`;
  return base;
}

export function episodeBatches(total: number, size = 50) {
  const batches: { label: string; start: number; end: number }[] = [];
  for (let start = 1; start <= total; start += size) {
    const end = Math.min(start + size - 1, total);
    batches.push({ label: `${start}-${end}`, start, end });
  }
  return batches;
}
