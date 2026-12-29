import { applyTorrentFilters, type TorrentFilters } from "@/lib/torrents";
import type { Episode as EpisodeData } from "@/data/media-details";
import { useState } from "react";
import { TorrentList } from "./torrent-list";

export const Episode = ({
  episode,
  season,
  filters,
  titleId,
}: {
  episode: EpisodeData;
  season: string;
  filters: TorrentFilters;
  titleId: string;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const visibleCount = applyTorrentFilters(episode.torrents, filters).length;

  return (
    <div className="mt-3 flex w-full flex-col items-start rounded-lg border border-ctp-mauve p-3">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className={`flex w-full cursor-pointer items-baseline justify-between gap-3 text-left text-xl text-ctp-peach ${isExpanded ? "mb-2 border-b border-ctp-mauve pb-2" : ""}`}
      >
        <span>{episode.title}</span>
        <span className="shrink-0 text-xs text-ctp-subtext0">
          {visibleCount === episode.torrents.length
            ? `${visibleCount} torrents`
            : `${visibleCount} of ${episode.torrents.length}`}
        </span>
      </button>
      {isExpanded && (
        <TorrentList
          torrents={episode.torrents}
          filters={filters}
          mediaId={titleId}
          season={season}
          episode={episode.title}
        />
      )}
    </div>
  );
};
