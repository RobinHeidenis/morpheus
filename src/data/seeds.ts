import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type SeedCount = { seeds: number; leechers: number };

const TRACKERS = [
  "http://tracker.opentrackr.org:1337/scrape",
  "http://open.tracker.cl:1337/scrape",
];
const HASHES_PER_REQUEST = 50;
const DETAIL_CONCURRENCY = 10;
const TIMEOUT_MS = 5000;

const hashCache = new Map<string, string | null>();

export const extractInfoHash = (magnet?: string) =>
  magnet?.match(/btih:([0-9a-f]{40})/i)?.[1].toLowerCase() ?? null;

async function fetchInfoHash(mediaId: string, torrentId: string) {
  const cached = hashCache.get(torrentId);
  if (cached !== undefined) return cached;
  try {
    const response = await fetch(
      `https://watchsomuch.to/Movies/ajTorrentDetails.aspx?movie=${mediaId}&key=${torrentId}`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    const hash = extractInfoHash(await response.text());
    hashCache.set(torrentId, hash);
    return hash;
  } catch {
    return null;
  }
}

async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index]);
      }
    },
  );
  await Promise.all(workers);
  return results;
}

const bytesToString = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => String.fromCharCode(b)).join("");

type Bencoded = number | Uint8Array | Bencoded[] | Map<string, Bencoded>;

function bdecode(data: Uint8Array): Bencoded {
  let position = 0;
  const readUntil = (char: string) => {
    const end = data.indexOf(char.charCodeAt(0), position);
    const value = bytesToString(data.subarray(position, end));
    position = end + 1;
    return value;
  };
  const decode = (): Bencoded => {
    const char = String.fromCharCode(data[position]);
    if (char === "i") {
      position++;
      return Number(readUntil("e"));
    }
    if (char === "l" || char === "d") {
      position++;
      const items: Bencoded[] = [];
      while (data[position] !== "e".charCodeAt(0)) items.push(decode());
      position++;
      if (char === "l") return items;
      const dict = new Map<string, Bencoded>();
      for (let i = 0; i < items.length; i += 2) {
        dict.set(bytesToString(items[i] as Uint8Array), items[i + 1]);
      }
      return dict;
    }
    const length = Number(readUntil(":"));
    const bytes = data.subarray(position, position + length);
    position += length;
    return bytes;
  };
  return decode();
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

const encodeHash = (hash: string) => hash.replace(/../g, (byte) => `%${byte}`);

async function scrape(
  tracker: string,
  hashes: string[],
): Promise<Map<string, SeedCount>> {
  const counts = new Map<string, SeedCount>();
  const query = hashes.map((hash) => `info_hash=${encodeHash(hash)}`).join("&");
  const response = await fetch(`${tracker}?${query}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const decoded = bdecode(new Uint8Array(await response.arrayBuffer()));
  const files = decoded instanceof Map ? decoded.get("files") : undefined;
  if (!(files instanceof Map)) return counts;
  for (const [key, value] of files) {
    if (!(value instanceof Map)) continue;
    const keyBytes = Uint8Array.from(key, (c) => c.charCodeAt(0));
    counts.set(toHex(keyBytes), {
      seeds: Number(value.get("complete") ?? 0),
      leechers: Number(value.get("incomplete") ?? 0),
    });
  }
  return counts;
}

export async function fetchSeedCountsForHashes(
  hashes: string[],
): Promise<Map<string, SeedCount>> {
  const unique = [...new Set(hashes)];
  const batches: string[][] = [];
  for (let i = 0; i < unique.length; i += HASHES_PER_REQUEST) {
    batches.push(unique.slice(i, i + HASHES_PER_REQUEST));
  }
  const results = await Promise.allSettled(
    TRACKERS.flatMap((tracker) =>
      batches.map((batch) => scrape(tracker, batch)),
    ),
  );
  const best = new Map<string, SeedCount>();
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    for (const [hash, count] of result.value) {
      const current = best.get(hash);
      best.set(hash, {
        seeds: Math.max(current?.seeds ?? 0, count.seeds),
        leechers: Math.max(current?.leechers ?? 0, count.leechers),
      });
    }
  }
  return best;
}

export async function fetchSeedCounts(
  mediaId: string,
  torrentIds: string[],
): Promise<Record<string, SeedCount | null>> {
  const hashes = await mapWithLimit(torrentIds, DETAIL_CONCURRENCY, (id) =>
    fetchInfoHash(mediaId, id),
  );
  const counts = await fetchSeedCountsForHashes(
    hashes.filter((hash) => hash !== null),
  );
  return Object.fromEntries(
    torrentIds.map((id, i) => {
      const hash = hashes[i];
      return [id, hash ? (counts.get(hash) ?? null) : null];
    }),
  );
}

export const getSeedCounts = createServerFn({ method: "POST" })
  .validator(
    z.object({
      mediaId: z.string().regex(/^\d+$/),
      torrentIds: z.array(z.string().regex(/^\d+$/)).max(300),
    }),
  )
  .handler(({ data }) => fetchSeedCounts(data.mediaId, data.torrentIds));
