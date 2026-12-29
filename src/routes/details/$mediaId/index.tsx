import { Season } from "@/components/season";
import {
  TorrentFilterBar,
  useTorrentFilters,
} from "@/components/torrent-filters";
import { TorrentList } from "@/components/torrent-list";
import { getMediaDetails } from "@/data/media-details";
import { getFilterOptions, narrowFilters } from "@/lib/torrents";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/details/$mediaId/")({
  component: RouteComponent,
  loader: ({ params }) => getMediaDetails({ data: { id: params.mediaId } }),
});

function RouteComponent() {
  const details = Route.useLoaderData();
  const { mediaId } = Route.useParams();
  const [savedFilters, setFilters] = useTorrentFilters();
  const allTorrents =
    details.type === "movie"
      ? details.downloads
      : details.seasons.flatMap((season) =>
          season.episodes.flatMap((episode) => episode.torrents),
        );
  const filterOptions = getFilterOptions(allTorrents);
  const filters = narrowFilters(savedFilters, filterOptions);
  const title = details.imdbData?.title ?? "Details";
  const years = details.imdbData?.yearRange;

  return (
    <main className="mx-auto p-4 text-ctp-peach lg:w-3/4 xl:w-2/3">
      <h1 className="text-center text-5xl text-ctp-peach md:text-6xl">
        {title}
        {years && (
          <span className="ml-3 text-2xl text-ctp-subtext0 md:text-3xl">
            ({years})
          </span>
        )}
      </h1>
      <p className="mb-8 mt-4 text-center text-2xl">Downloads for {title}</p>
      <TorrentFilterBar
        filters={savedFilters}
        options={filterOptions}
        onChange={setFilters}
      />
      {details.type === "movie" ? (
        <div className="flex w-full flex-col items-start rounded-lg border border-ctp-mauve p-3">
          <TorrentList
            torrents={details.downloads}
            filters={filters}
            mediaId={mediaId}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-y-5">
          {details.seasons.map((season) => (
            <Season
              season={season}
              filters={filters}
              key={season.title}
              titleId={mediaId}
            />
          ))}
        </div>
      )}
    </main>
  );
}
