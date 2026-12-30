import type { CheerioAPI } from "cheerio";

type TorrentNode = NonNullable<Parameters<CheerioAPI>[0]>;

export const QUALITIES = ["sd", "720p", "1080p", "4k"] as const;
export const CODECS = ["x264", "x265"] as const;
export const RANGES = ["sdr", "hdr", "dv"] as const;
export const SORTS = ["size-desc", "size-asc", "seeds", "newest"] as const;

export type Quality = (typeof QUALITIES)[number];
export type Codec = (typeof CODECS)[number];
export type Range = (typeof RANGES)[number];
export type SortKey = (typeof SORTS)[number];

export const QUALITY_LABELS: Record<Quality, string> = {
  sd: "SD",
  "720p": "720p",
  "1080p": "1080p",
  "4k": "4K",
};

export const RANGE_LABELS: Record<Range, string> = {
  sdr: "SDR",
  hdr: "HDR",
  dv: "Dolby Vision",
};

export const SORT_LABELS: Record<SortKey, string> = {
  "size-desc": "Size ↓",
  "size-asc": "Size ↑",
  seeds: "Seeds",
  newest: "Newest",
};

export type Torrent = {
  id: string;
  title: string;
  size: string;
  sizeBytes: number;
  age: string;
  ageHours: number;
  seeds: number | null;
  leechers: number | null;
  quality: Quality | null;
  codec: Codec | null;
  hdr: boolean;
  dolbyVision: boolean;
};

export type TorrentFilters = {
  qualities: Quality[];
  codecs: Codec[];
  ranges: Range[];
  sort: SortKey;
  hideDead: boolean;
};

export const DEFAULT_FILTERS: TorrentFilters = {
  qualities: [],
  codecs: [],
  ranges: [],
  sort: "size-desc",
  hideDead: false,
};

const QUALITY_CLASSES: Record<string, Quality> = {
  sd: "sd",
  hd: "720p",
  fullhd: "1080p",
  uhd: "4k",
};

const HDR_PATTERN = /\bHDR(10)?\+?\b/i;
const DOLBY_VISION_PATTERN = /\b(DV|DoVi|Dolby[ .]?Vision)\b/i;

const SIZE_UNITS: Record<string, number> = {
  B: 1,
  KB: 1024,
  MB: 1024 ** 2,
  GB: 1024 ** 3,
  TB: 1024 ** 4,
};

const AGE_UNITS: Record<string, number> = {
  minute: 1 / 60,
  hour: 1,
  day: 24,
  week: 24 * 7,
  month: 24 * 30,
  year: 24 * 365,
};

export function parseSize(size: string): number {
  const match = size.match(/([\d.,]+)\s*(B|KB|MB|GB|TB)/i);
  if (!match) return 0;
  const value = Number.parseFloat(match[1].replace(",", ""));
  return value * (SIZE_UNITS[match[2].toUpperCase()] ?? 0);
}

export function parseAge(age: string): number {
  const match = age
    .toLowerCase()
    .match(/(\d+)\s*(minute|hour|day|week|month|year)/);
  if (!match)
    return age.toLowerCase().includes("today") ? 0 : Number.POSITIVE_INFINITY;
  return Number(match[1]) * AGE_UNITS[match[2]];
}

export function parseTorrent($: CheerioAPI, node: TorrentNode): Torrent | null {
  const element = $(node);
  const title = element.children(".title").first().text().trim();
  const id = element.attr("data-torrent");
  if (!id || !title || title.includes("VIP  Direct Download")) return null;

  const classes = (element.attr("class") ?? "").split(/\s+/);
  const quality = classes.map((c) => QUALITY_CLASSES[c]).find(Boolean) ?? null;
  const codec = classes.includes("x265")
    ? "x265"
    : classes.includes("x264")
      ? "x264"
      : null;
  const dolbyVision = DOLBY_VISION_PATTERN.test(title);
  const hdr = classes.includes("hdr") || HDR_PATTERN.test(title) || dolbyVision;

  const sizeElement = element.find(".size").first().clone();
  sizeElement.children().remove();
  const size = sizeElement.text().trim() || "Unknown";
  const age = element.find(".date").first().text().trim();

  return {
    id,
    title,
    size,
    sizeBytes: parseSize(size),
    age,
    ageHours: parseAge(age),
    seeds: null,
    leechers: null,
    quality,
    codec,
    hdr,
    dolbyVision,
  };
}

const matchesRange: Record<Range, (t: Torrent) => boolean> = {
  sdr: (t) => !t.hdr,
  hdr: (t) => t.hdr,
  dv: (t) => t.dolbyVision,
};

const comparators: Record<SortKey, (a: Torrent, b: Torrent) => number> = {
  "size-desc": (a, b) => b.sizeBytes - a.sizeBytes,
  "size-asc": (a, b) => a.sizeBytes - b.sizeBytes,
  seeds: (a, b) => (b.seeds ?? -1) - (a.seeds ?? -1),
  newest: (a, b) => a.ageHours - b.ageHours,
};

export function applyTorrentFilters(
  torrents: Torrent[],
  filters: TorrentFilters,
): Torrent[] {
  return torrents
    .filter(
      (t) =>
        (filters.qualities.length === 0 ||
          (t.quality !== null && filters.qualities.includes(t.quality))) &&
        (filters.codecs.length === 0 ||
          (t.codec !== null && filters.codecs.includes(t.codec))) &&
        (filters.ranges.length === 0 ||
          filters.ranges.some((range) => matchesRange[range](t))) &&
        (!filters.hideDead || t.seeds !== 0),
    )
    .toSorted(comparators[filters.sort]);
}

export type FilterOptions = {
  qualities: Quality[];
  codecs: Codec[];
  ranges: Range[];
};

export function getFilterOptions(torrents: Torrent[]): FilterOptions {
  return {
    qualities: QUALITIES.filter((q) => torrents.some((t) => t.quality === q)),
    codecs: CODECS.filter((c) => torrents.some((t) => t.codec === c)),
    ranges: RANGES.filter((r) => torrents.some(matchesRange[r])),
  };
}

export function narrowFilters(
  filters: TorrentFilters,
  options: FilterOptions,
): TorrentFilters {
  return {
    ...filters,
    qualities: filters.qualities.filter((q) => options.qualities.includes(q)),
    codecs: filters.codecs.filter((c) => options.codecs.includes(c)),
    ranges: filters.ranges.filter((r) => options.ranges.includes(r)),
  };
}

export function withSeedCounts(
  torrents: Torrent[],
  counts: Record<string, { seeds: number; leechers: number } | null> = {},
): Torrent[] {
  return torrents.map((torrent) => {
    const count = counts[torrent.id];
    return count
      ? { ...torrent, seeds: count.seeds, leechers: count.leechers }
      : torrent;
  });
}
