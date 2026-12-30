import {
  applyTorrentFilters,
  QUALITY_LABELS,
  type Quality,
  type Torrent,
  type TorrentFilters,
} from "@/lib/torrents";
import { useSeedCounts } from "@/hooks/use-seed-counts";
import { Link } from "@tanstack/react-router";

const qualityClass: Record<Quality, string> = {
  sd: "border-ctp-overlay0 text-ctp-overlay1",
  "720p": "border-ctp-blue text-ctp-blue",
  "1080p": "border-ctp-green text-ctp-green",
  "4k": "border-ctp-yellow text-ctp-yellow",
};

export const TorrentList = ({
  torrents,
  filters,
  mediaId,
  season,
  episode,
}: {
  torrents: Torrent[];
  filters: TorrentFilters;
  mediaId: string;
  season?: string;
  episode?: string;
}) => {
  const { torrents: withSeeds, isLoading } = useSeedCounts(mediaId, torrents);
  const visible = applyTorrentFilters(withSeeds, filters);
  const hidden = torrents.length - visible.length;

  return (
    <div className="flex w-full flex-col">
      {visible.map((torrent) => (
        <div
          key={torrent.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-dashed border-ctp-surface0 py-2 last:border-0"
        >
          <Link
            to="/details/$mediaId/download/$downloadId"
            params={{ mediaId, downloadId: torrent.id }}
            search={{ season, episode }}
            className="min-w-0 flex-1 basis-64 break-words text-sm leading-relaxed text-ctp-peach underline decoration-ctp-green underline-offset-[6px] md:text-base"
          >
            {torrent.title}
          </Link>
          <div className="flex items-center gap-2 text-sm">
            {torrent.quality && (
              <span
                className={`rounded border px-1.5 text-xs ${qualityClass[torrent.quality]}`}
              >
                {QUALITY_LABELS[torrent.quality]}
              </span>
            )}
            {torrent.hdr && (
              <span className="rounded border border-ctp-mauve px-1.5 text-xs text-ctp-mauve">
                {torrent.dolbyVision ? "DV" : "HDR"}
              </span>
            )}
            {torrent.codec && (
              <span className="rounded border border-ctp-surface1 px-1.5 text-xs text-ctp-subtext0">
                {torrent.codec}
              </span>
            )}
            <span
              className={`w-12 text-right text-xs tabular-nums ${
                torrent.seeds === 0 ? "text-ctp-red" : "text-ctp-green"
              }`}
              title={
                torrent.seeds === null
                  ? isLoading
                    ? "Checking trackers…"
                    : "Not found on the trackers"
                  : `${torrent.seeds} seeds · ${torrent.leechers} leechers · uploaded ${torrent.age} ago`
              }
            >
              ▲ {torrent.seeds ?? (isLoading ? "…" : "?")}
            </span>
            <span className="w-16 text-right text-ctp-text tabular-nums">
              {torrent.size}
            </span>
          </div>
        </div>
      ))}
      {visible.length === 0 && torrents.length > 0 && (
        <p className="py-2 text-sm text-ctp-subtext0">
          No torrents match your filters.
        </p>
      )}
      {torrents.length === 0 && (
        <p className="py-2 text-sm text-ctp-subtext0">No torrents available.</p>
      )}
      {hidden > 0 && visible.length > 0 && (
        <p className="pt-2 text-center text-xs text-ctp-subtext0">
          {hidden} more hidden by filters
        </p>
      )}
    </div>
  );
};
