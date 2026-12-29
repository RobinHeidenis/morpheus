import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type ImdbTitle = {
  id: string;
  title: string;
  year?: number;
  yearRange?: string;
  type?: string;
};

const MOVIE_TYPES = new Set(["movie", "tvMovie", "tvSpecial", "video"]);

export const isMovieType = (type?: string) =>
  type !== undefined && MOVIE_TYPES.has(type);

export function formatYears(yearRange?: string, year?: number) {
  const value = yearRange ?? year?.toString();
  if (!value) return undefined;
  const [start, end] = value.split(/[-–]/);
  return end === undefined || start === end ? start : `${start}–${end}`;
}

export async function fetchImdbTitle(id: string): Promise<ImdbTitle | null> {
  const response = await fetch(
    `https://v3.sg.media-imdb.com/suggestion/x/tt${id}.json`,
  );
  if (!response.ok) return null;
  const json = (await response.json()) as {
    d?: { id: string; l: string; y?: number; yr?: string; qid?: string }[];
  };
  const match = json.d?.find((item) => item.id === `tt${id}`);
  if (!match) return null;
  return {
    id: match.id,
    title: match.l,
    year: match.y,
    yearRange: formatYears(match.yr, match.y),
    type: match.qid,
  };
}

export const getImdbTitle = createServerFn()
  .validator(z.object({ id: z.string() }))
  .handler(({ data }) => fetchImdbTitle(data.id));
