import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { formatYears } from "./imdb";

export type SearchKind = "movie" | "show";

export type SearchResult = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  kind: SearchKind;
  image?: string;
};

const IMDB_TYPES: Record<string, { kind: SearchKind; label: string }> = {
  movie: { kind: "movie", label: "Movie" },
  tvMovie: { kind: "movie", label: "TV movie" },
  tvSpecial: { kind: "movie", label: "TV special" },
  video: { kind: "movie", label: "Video" },
  tvSeries: { kind: "show", label: "TV series" },
  tvMiniSeries: { kind: "show", label: "Mini-series" },
};

const TIMEOUT_MS = 4000;

type SuggestionResponse = {
  d?: {
    id: string;
    l: string;
    i?: { imageUrl: string };
    y?: number;
    yr?: string;
    qid?: string;
    s?: string;
  }[];
};

type CinemetaResponse = {
  metas?: {
    id: string;
    name: string;
    releaseInfo?: string;
    poster?: string;
  }[];
};

const resizeImdbImage = (url?: string) =>
  url?.replace(/\._V1_.*\.jpg$/, "._V1_QL75_UY375_.jpg");

async function searchImdb(query: string): Promise<SearchResult[]> {
  const response = await fetch(
    `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query)}.json?includeVideos=0`,
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const json = (await response.json()) as SuggestionResponse;
  return (json.d ?? []).flatMap((result) => {
    const type = result.qid ? IMDB_TYPES[result.qid] : undefined;
    if (!type || !result.id.startsWith("tt")) return [];
    return {
      id: result.id.slice(2),
      title: result.l,
      subtitle: [formatYears(result.yr, result.y), result.s]
        .filter(Boolean)
        .join(" · "),
      badge: type.label,
      kind: type.kind,
      image: resizeImdbImage(result.i?.imageUrl),
    };
  });
}

async function searchCinemeta(
  query: string,
  kind: SearchKind,
): Promise<SearchResult[]> {
  const type = kind === "movie" ? "movie" : "series";
  const response = await fetch(
    `https://v3-cinemeta.strem.io/catalog/${type}/top/search=${encodeURIComponent(query)}.json`,
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const json = (await response.json()) as CinemetaResponse;
  return (json.metas ?? []).flatMap((meta) => {
    if (!meta.id.startsWith("tt")) return [];
    return {
      id: meta.id.slice(2),
      title: meta.name,
      subtitle: formatYears(meta.releaseInfo) ?? "",
      badge: kind === "movie" ? "Movie" : "TV series",
      kind,
      image: meta.poster?.replace("/poster/small/", "/poster/medium/"),
    };
  });
}

const interleave = <T>(a: T[], b: T[]) =>
  Array.from({ length: Math.max(a.length, b.length) }).flatMap((_, i) =>
    [a[i], b[i]].filter((item) => item !== undefined),
  );

export async function searchAllSources(
  rawQuery: string,
): Promise<SearchResult[]> {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const [imdb, movies, shows] = await Promise.allSettled([
    searchImdb(query),
    searchCinemeta(query, "movie"),
    searchCinemeta(query, "show"),
  ]);
  const valueOf = (result: PromiseSettledResult<SearchResult[]>) => {
    if (result.status === "fulfilled") return result.value;
    console.error("Search source failed", result.reason);
    return [];
  };

  const seen = new Set<string>();
  return [
    ...valueOf(imdb),
    ...interleave(valueOf(movies), valueOf(shows)),
  ].filter((result) => {
    if (seen.has(result.id)) return false;
    seen.add(result.id);
    return true;
  });
}

export const searchTitles = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string() }))
  .handler(({ data }) => searchAllSources(data.query));
