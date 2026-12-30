import { getDownloadDetails } from "@/data/download-details";
import {
  buildVueTorrentLink,
  isValidHttpUrl,
  useVueTorrentUrl,
} from "@/hooks/use-vuetorrent-url";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Captions,
  Copy,
  Download,
  FileDown,
  Magnet,
  SquarePlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

const titleToIconMap: Record<string, React.ReactNode> = {
  "Open Magnet link": <Magnet />,
  "Copy Magnet link": <Copy />,
  "Download Torrent": <FileDown />,
  "Direct Download": <Download />,
  Subtitles: <Captions />,
};

const buttonBase =
  "flex w-full cursor-pointer flex-row items-center justify-center gap-3 rounded-3xl border border-ctp-green p-2 px-10 text-center md:w-96";
const buttonClass = `${buttonBase} text-ctp-text`;
const primaryButtonClass = `${buttonBase} bg-ctp-green font-semibold text-ctp-base transition-opacity hover:opacity-90`;

const DownloadButton = ({
  title,
  href,
  copyable,
}: {
  title: string;
  href: string;
  copyable?: true;
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  if (!copyable) {
    return (
      <a href={href} className={buttonClass}>
        {titleToIconMap[title]}
        {title}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={buttonClass}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(href);
          setCopied(true);
        } catch (error) {
          console.error(error);
          alert(error instanceof Error ? error.message : String(error));
        }
      }}
    >
      {titleToIconMap[title]}
      {copied ? "Copied!" : title}
    </button>
  );
};

const describeEpisode = (season?: string, episode?: string) => {
  if (!episode) return season;
  if (/^complete$/i.test(episode)) return "Complete series";
  if (/^S\d+$/i.test(episode)) return `${season ?? episode} · full season`;
  return episode.replace(" - ", " · ");
};

const FACT_KEYS = ["Resolution", "Format", "Source", "Audio"];
const DETAIL_KEYS = ["Upload Date", "Downloads", "Hash"];

export const Route = createFileRoute("/details/$mediaId/download/$downloadId")({
  component: RouteComponent,
  validateSearch: z.object({
    season: z.string().optional(),
    episode: z.string().optional(),
  }),
  loader: ({ params }) => getDownloadDetails({ data: params }),
});

function RouteComponent() {
  const data = Route.useLoaderData();
  const { mediaId } = Route.useParams();
  const { season, episode } = Route.useSearch();
  const [vueTorrentUrl] = useVueTorrentUrl();

  const size = data.info.Size?.replace(/\s*\(.*\)$/, "");
  const facts = [
    ...(size ? [["Size", size]] : []),
    ...FACT_KEYS.filter((key) => data.info[key]).map((key) => [
      key,
      data.info[key],
    ]),
    ["Seeds", data.seedCount ? String(data.seedCount.seeds) : "Unknown"],
    ["Leechers", data.seedCount ? String(data.seedCount.leechers) : "Unknown"],
  ];
  const details = DETAIL_KEYS.filter((key) => data.info[key]).map((key) => [
    key,
    data.info[key],
  ]);
  const subtitle = describeEpisode(season, episode);
  const year = data.imdbData?.year;
  const canAddToVueTorrent = data.magnet && isValidHttpUrl(vueTorrentUrl);

  return (
    <main className="mx-auto p-4 xl:w-1/2">
      <h1 className="text-center text-6xl text-ctp-peach">Download</h1>
      <div className="mt-5 flex flex-col items-center rounded-lg border border-ctp-peach px-4 pb-6 text-center">
        <p className="mt-5 text-xs uppercase tracking-widest text-ctp-subtext0">
          You&apos;re downloading
        </p>
        <h2 className="mt-1 text-3xl text-ctp-peach">
          <Link
            to="/details/$mediaId"
            params={{ mediaId }}
            className="hover:underline"
          >
            {data.imdbData?.title ?? "Unknown title"}
          </Link>
          {year && (
            <span className="ml-2 text-xl text-ctp-subtext0">({year})</span>
          )}
        </h2>
        {subtitle && <p className="mt-1 text-ctp-mauve">{subtitle}</p>}
        <p className="mt-4 break-all rounded-md bg-ctp-mantle px-3 py-1.5 font-mono text-xs text-ctp-subtext0">
          {data.name}
        </p>

        {facts.length > 0 && (
          <dl className="mt-5 grid w-full max-w-xl grid-cols-2 gap-2 sm:grid-cols-3">
            {facts.map(([key, value]) => (
              <div key={key} className="rounded-md bg-ctp-mantle p-2">
                <dt className="text-[10px] uppercase tracking-wide text-ctp-subtext0">
                  {key}
                </dt>
                <dd className="text-ctp-text">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-8 flex w-full flex-col items-center gap-y-4">
          {canAddToVueTorrent && data.magnet && (
            <a
              href={buildVueTorrentLink(vueTorrentUrl, data.magnet)}
              target="_blank"
              rel="noreferrer"
              className={primaryButtonClass}
            >
              <SquarePlus />
              Add to VueTorrent
            </a>
          )}
          {data.downloadLinks.map((link) => (
            <DownloadButton
              key={link.title}
              title={link.title}
              href={link.href}
              copyable={link.copyable}
            />
          ))}
          {data.magnet && !canAddToVueTorrent && (
            <p className="text-xs text-ctp-subtext0">
              Add your VueTorrent URL in{" "}
              <Link to="/settings" className="text-ctp-peach underline">
                Settings
              </Link>{" "}
              to send torrents straight to VueTorrent.
            </p>
          )}
        </div>

        {details.length > 0 && (
          <details className="mt-8 w-full max-w-xl text-left text-sm text-ctp-text">
            <summary className="cursor-pointer text-ctp-subtext0">
              Torrent details
            </summary>
            <table className="mt-2 w-full table-auto border-collapse break-all">
              <tbody>
                {details.map(([key, value]) => (
                  <tr key={key}>
                    <td className="border border-ctp-surface1 p-2 text-ctp-subtext0">
                      {key}
                    </td>
                    <td className="border border-ctp-surface1 p-2">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </div>
    </main>
  );
}
