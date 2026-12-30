import { getSeedCounts } from "@/data/seeds";
import { type Torrent, withSeedCounts } from "@/lib/torrents";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

export function useSeedCounts(mediaId: string, torrents: Torrent[]) {
  const fetchCounts = useServerFn(getSeedCounts);
  const torrentIds = torrents.map((torrent) => torrent.id).toSorted();
  const { data, isPending } = useQuery({
    queryKey: ["seedCounts", mediaId, torrentIds],
    queryFn: () => fetchCounts({ data: { mediaId, torrentIds } }),
    enabled: torrentIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });
  return {
    torrents: withSeedCounts(torrents, data),
    isLoading: torrentIds.length > 0 && isPending,
  };
}
