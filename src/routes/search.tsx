import { MediaLink } from "@/components/media-link";
import { formatYears } from "@/data/imdb";
import { useDebounce } from "@/hooks/use-debounce";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { createServerFn, useServerFn } from "@tanstack/react-start";
import { z } from "zod";

const KINDS = ["all", "movie", "show"] as const;
type Kind = (typeof KINDS)[number];
const KIND_LABELS: Record<Kind, string> = {
  all: "All",
  movie: "Movies",
  show: "Shows",
};

const TYPE_INFO: Record<string, { kind: Exclude<Kind, "all">; label: string }> =
  {
    movie: { kind: "movie", label: "Movie" },
    tvMovie: { kind: "movie", label: "TV movie" },
    tvSpecial: { kind: "movie", label: "TV special" },
    video: { kind: "movie", label: "Video" },
    tvSeries: { kind: "show", label: "TV series" },
    tvMiniSeries: { kind: "show", label: "Mini-series" },
  };

const searchRouteSearchSchema = z.object({
  query: z.string().catch(""),
  kind: z.enum(KINDS).optional().catch(undefined),
});

export const Route = createFileRoute("/search")({
  component: RouteComponent,
  validateSearch: searchRouteSearchSchema,
});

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

const resizeImage = (url?: string) =>
  url?.replace(/\._V1_.*\.jpg$/, "._V1_QL75_UY375_.jpg");

export const searchIMDB = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string() }))
  .handler(async ({ data }) => {
    const query = data.query.trim().toLowerCase();
    if (!query) return [];
    try {
      const response = await fetch(
        `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query)}.json?includeVideos=0`,
      );
      const json = (await response.json()) as SuggestionResponse;
      return (json.d ?? []).flatMap((result) => {
        const info = result.qid ? TYPE_INFO[result.qid] : undefined;
        if (!info || !result.id.startsWith("tt")) return [];
        const years = formatYears(result.yr, result.y);
        return {
          id: result.id.slice(2),
          title: result.l,
          subtitle: [years, result.s].filter(Boolean).join(" · "),
          badge: info.label,
          kind: info.kind,
          image: resizeImage(result.i?.imageUrl),
        };
      });
    } catch (e) {
      console.error("ERROR: Could not fetch IMDb suggestions", e);
      return [];
    }
  });

function RouteComponent() {
  const navigate = useNavigate({ from: Route.fullPath });
  const { query, kind = "all" } = Route.useSearch();
  const debouncedQuery = useDebounce(query.trim(), 250);

  const getSearchResults = useServerFn(searchIMDB);
  const { data, isSuccess, isFetching } = useQuery({
    enabled: !!debouncedQuery,
    queryKey: ["searchResults", debouncedQuery],
    queryFn: () => getSearchResults({ data: { query: debouncedQuery } }),
    placeholderData: (previous) => previous,
    staleTime: 5 * 60 * 1000,
  });

  const results =
    kind === "all" ? data : data?.filter((item) => item.kind === kind);

  return (
    <main className="mx-auto md:w-3/4 p-4 text-center">
      <h1 className="text-6xl text-peach">Search</h1>
      <h2 className={"mt-5 text-2xl text-peach"}>Search movies and shows</h2>
      <div className={"mx-5 flex flex-col items-center"}>
        <form
          className="mt-5 flex w-full items-center justify-center xl:w-1/2"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="search"
            name="search"
            aria-label="Search"
            autoComplete="off"
            className="w-full rounded-lg border border-ctp-peach bg-transparent p-2 text-ctp-peach focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ctp-peach"
            onChange={(e) => {
              navigate({
                search: (prev) => ({ ...prev, query: e.target.value }),
                replace: true,
              });
            }}
            defaultValue={query}
            placeholder="Search for a movie or show..."
          />
        </form>
        <div className="mt-4 flex gap-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() =>
                navigate({
                  search: (prev) => ({ ...prev, kind: k }),
                  replace: true,
                })
              }
              className={`cursor-pointer rounded-full border px-3 py-0.5 text-sm ${
                kind === k
                  ? "border-ctp-peach bg-ctp-peach text-ctp-base"
                  : "border-ctp-surface1 text-ctp-subtext0"
              }`}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
        <div
          className={`mt-5 flex flex-row flex-wrap justify-center transition-opacity ${isFetching ? "opacity-60" : ""}`}
        >
          {isSuccess && debouncedQuery && !results?.length ? (
            <h3>No media found :(</h3>
          ) : undefined}
          {debouncedQuery &&
            results?.map((item) => (
              <MediaLink
                title={item.title}
                subtitle={item.subtitle}
                badge={item.badge}
                image={item.image}
                link={`/details/${item.id}`}
                key={item.id}
              />
            ))}
        </div>
      </div>
    </main>
  );
}
