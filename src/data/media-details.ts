import { createServerFn } from "@tanstack/react-start";
import * as cheerio from "cheerio";
import { z } from "zod";
import { parseTorrent, type Torrent } from "@/lib/torrents";
import { fetchImdbTitle, isMovieType } from "./imdb";

const mediaDetailsSchema = z.object({
  id: z.string(),
});

export type Episode = { title: string; torrents: Torrent[] };
export type Season = { title: string; episodes: Episode[] };

export const getMediaDetails = createServerFn()
  .validator(mediaDetailsSchema)
  .handler(async ({ data: { id } }) => {
    const [imdbData, response] = await Promise.all([
      fetchImdbTitle(id),
      fetch(`https://watchsomuch.to/Movies/ajTVTorrents.aspx?mid=${id}`, {
        cache: "no-store",
      }),
    ]);
    const $ = cheerio.load(await response.text());

    const parseTorrents = (scope: ReturnType<typeof $>) =>
      scope
        .find("a.torrent")
        .toArray()
        .map((torrent) => parseTorrent($, torrent))
        .filter((torrent) => torrent !== null);

    const seasonWrappers = $("[data-season]");

    const episodes = seasonWrappers.find(".episode");
    const listedAsMovie =
      seasonWrappers.length === 1 &&
      episodes.length === 1 &&
      episodes
        .find(".episodeHeader .title")
        .first()
        .text()
        .startsWith("NoPart");

    if (isMovieType(imdbData?.type) || listedAsMovie) {
      return {
        type: "movie" as const,
        imdbData,
        downloads: parseTorrents(
          seasonWrappers.first().find(".episode").first(),
        ),
      };
    }

    const seasons: Season[] = seasonWrappers.toArray().map((season) => ({
      title: $(season).children().first().text().trim() || "Unknown Season",
      episodes: $(season)
        .find(".episode")
        .toArray()
        .map((episode) => ({
          title:
            $(episode).find(".episodeHeader .title").first().text().trim() ||
            "Unknown Episode",
          torrents: parseTorrents($(episode)),
        })),
    }));

    return { type: "show" as const, imdbData, seasons };
  });
