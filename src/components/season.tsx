import type { Season as SeasonData } from "@/data/media-details";
import type { TorrentFilters } from "@/lib/torrents";
import { useState } from "react";
import { Episode } from "./episode";

export const Season = ({
  season,
  filters,
  titleId,
}: {
  season: SeasonData;
  filters: TorrentFilters;
  titleId: string;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="flex flex-col justify-start rounded-lg border border-ctp-peach p-3">
      <button
        type="button"
        className="w-full cursor-pointer text-left text-2xl text-ctp-peach"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {season.title}
      </button>
      {isExpanded &&
        season.episodes.map((episode) => (
          <Episode
            episode={episode}
            season={season.title}
            filters={filters}
            key={episode.title}
            titleId={titleId}
          />
        ))}
    </div>
  );
};
