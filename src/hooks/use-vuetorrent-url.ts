import { useLocalStorage } from "./use-local-storage";

export function useVueTorrentUrl() {
  return useLocalStorage<string>("morpheus:vuetorrent-url", "");
}

export function buildVueTorrentLink(baseUrl: string, magnet: string) {
  const base = baseUrl.trim().replace(/#.*$/, "").replace(/\/+$/, "");
  return `${base}/#/magnet/${encodeURIComponent(magnet)}`;
}

export function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
