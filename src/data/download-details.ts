import { createServerFn } from "@tanstack/react-start";
import * as cheerio from "cheerio";
import { z } from "zod";
import { fetchImdbTitle } from "./imdb";
import { extractInfoHash, fetchSeedCountsForHashes } from "./seeds";

const downloadDetailsSchema = z.object({
  mediaId: z.string(),
  downloadId: z.string(),
});

export type DownloadLink = { title: string; href: string; copyable?: true };

export const getDownloadDetails = createServerFn()
  .validator(downloadDetailsSchema)
  .handler(async ({ data: { mediaId, downloadId } }) => {
    const [imdbData, response] = await Promise.all([
      fetchImdbTitle(mediaId),
      fetch(
        `https://watchsomuch.to/Movies/ajTorrentDetails.aspx?movie=${mediaId}&key=${downloadId}`,
      ),
    ]);
    const $ = cheerio.load(await response.text());

    const name = $(".title").first().text().trim();

    const info: Record<string, string> = {};
    for (const row of $(".InfoRow").toArray()) {
      const key = $(row).children().first().text().trim().replace(/:$/, "");
      const value = $(row).children().last().text().trim();
      if (key && value) info[key] = value;
    }

    let magnet: string | undefined;
    const downloadLinks: DownloadLink[] = [];
    for (const link of $("#DownloadMenu a").toArray()) {
      const title = $(link).text().trim();
      const href = $(link).attr("href");
      if (!href || title === "Direct Download") continue;

      if (title === "Download Torrent") {
        downloadLinks.push({ title, href: `https://watchsomuch.to${href}` });
      } else if (title === "Download Magnet") {
        magnet = href;
        downloadLinks.push(
          { title: "Open Magnet link", href },
          { title: "Copy Magnet link", href, copyable: true },
        );
      } else {
        downloadLinks.push({ title, href });
      }
    }

    const hash = extractInfoHash(magnet);
    const seedCount = hash
      ? ((await fetchSeedCountsForHashes([hash])).get(hash) ?? null)
      : null;

    return { name, imdbData, info, magnet, seedCount, downloadLinks };
  });
