import { Film, Tv } from "lucide-react";
import { useState } from "react";

export const MediaLink = ({
  title,
  image,
  link,
  subtitle,
  badge,
  kind = "movie",
}: {
  title: string;
  image?: string;
  link: string;
  subtitle?: string;
  badge?: string;
  kind?: "movie" | "show";
}) => {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const showImage = image && failedImage !== image;
  const PlaceholderIcon = kind === "show" ? Tv : Film;

  return (
    <a
      href={link}
      className="my-2 flex w-full gap-x-5 rounded-lg border border-ctp-peach p-2 text-ctp-peach md:my-5 md:w-60 md:flex-col md:items-center md:border-0 md:text-ctp-mauve"
    >
      <div className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-md bg-ctp-surface0 md:w-[175px]">
        {showImage ? (
          <img
            src={image}
            alt=""
            width={175}
            height={263}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setFailedImage(image)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ctp-surface0 to-ctp-mantle text-ctp-overlay0">
            <PlaceholderIcon
              className="h-6 w-6 md:h-12 md:w-12"
              strokeWidth={1.5}
            />
          </div>
        )}
        {badge && (
          <span className="absolute bottom-1 left-1 hidden rounded bg-ctp-mantle px-1.5 text-[10px] text-ctp-teal md:block">
            {badge}
          </span>
        )}
      </div>
      <div className="flex flex-col text-start md:mt-3 md:w-[175px]">
        <span className="md:text-md text-sm">{title}</span>
        {subtitle && (
          <span className="text-xs text-ctp-subtext0">
            {badge && <span className="md:hidden">{badge} · </span>}
            {subtitle}
          </span>
        )}
      </div>
    </a>
  );
};
